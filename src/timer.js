// Counts time on X while it is in front: per visit and per day. Covers the page when either is up.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const EXTRA = 5 * 60;
  const SAVE_EVERY = 5; // seconds
  let get = () => null; // the settings that count now
  let usage = null;
  let visit = null;
  let written = '';
  let front = false;
  let hidden = {}; // posts hidden since the last count, by reason
  let ticks = 0;

  // ---- What is remembered. Shared by all X tabs, the one in front does the counting. ----

  const today = (stored) => (stored?.day === Xhale.today() ? stored : { day: Xhale.today(), seconds: 0, extra: 0, dismissed: false });
  const load = async () => {
    const stored = await chrome.storage.local.get(['usage', 'visit']);
    usage = today(stored.usage);
    visit = Xhale.visitNow(stored.visit);
  };
  const save = () => {
    written = JSON.stringify([usage, visit]);
    return chrome.storage.local.set({ usage, visit });
  };

  // ---- What is on screen ----

  const card = document.createElement('xhale-card');
  const pill = document.createElement('xhale-pill');
  let shown = '';
  let breather = null; // "on" while it runs, "done" when it ran to the end
  let breatherTimer;

  const put = (host, on) => {
    if (on && !host.isConnected) document.documentElement.append(host);
    else if (!on && host.isConnected) host.remove();
  };

  const pauseVideos = () => {
    for (const v of document.querySelectorAll('video')) if (!v.paused && !v.srcObject) v.pause(); // srcObject: a call
  };

  /** Which card, and the number on it. */
  const cardNow = (s) => {
    const writing = Xhale.writing();
    if (writing) return writing === 'done' ? ['wrote'] : [];
    if (!s?.on) return [];
    if (s.limit && !usage.dismissed && usage.seconds >= Math.max(s.limit * 60, usage.extra)) return ['limit', s.limit];
    const stage = Xhale.visitStage(visit, s.look);
    return stage === 'ask' ? ['ask'] : stage === 'up' ? ['up', Math.round(visit.used / 60)] : [];
  };

  const breathe = (state) => {
    clearTimeout(breatherTimer);
    breather = state;
    if (state === 'on') breatherTimer = setTimeout(() => (breathe('done'), draw()), Xhale.BREATH.total * 1000);
  };

  /** Puts the breather in place of the card that says time is up, or a link to it on that card. */
  const withBreather = (s, [kind, value]) => {
    if (kind !== 'up' && kind !== 'limit') {
      if (breather) breathe(null);
      return [kind, value];
    }
    // By itself only once per visit, and once a day for the daily limit.
    const once = kind === 'up' ? visit : usage;
    if (s.breathe === 'auto' && !once.breathed && !breather && inFront()) {
      once.breathed = true;
      save();
      breathe('on');
      return ['breathe', Xhale.CARDS[kind](value).title];
    }
    if (breather === 'on') return shown.startsWith('breathe') ? shown.split('|') : ['breathe'];
    return [kind, value, breather ?? (s.breathe === 'off' ? null : 'offer'), Xhale.hiddenLine(once.hidden)];
  };

  const draw = () => {
    if (!usage) return;
    const s = get();
    const [kind, ...values] = withBreather(s, cardNow(s));
    put(card, kind);
    if (kind || Xhale.writing()) pauseVideos();
    const key = kind ? [kind, ...values].join('|') : '';
    if (key && key !== shown) {
      const root = Xhale.drawCard(card, kind, ...values);
      root.querySelector('.main, .calm').focus();
    }
    shown = key;

    const running = s?.on && !kind && !Xhale.writing() && Xhale.visitStage(visit, s.look) === 'running';
    put(pill, running);
    if (running) {
      Xhale.drawCard(pill, 'pill', Xhale.visitLeft(visit, s.look));
      // X keeps its own round buttons in that corner.
      pill.style.setProperty('--up', s.hide.chatButton && s.hide.grok ? '20px' : '150px');
    }
  };

  // ---- Buttons ----

  const actions = {
    leave: () => chrome.runtime.sendMessage('leave').catch(() => (location.href = 'about:blank')),
    stay: () => (visit.plan = 0),
    more: () => (visit.plan = Math.round(visit.used / 60) + Xhale.MORE),
    extra: () => {
      usage.extra = usage.seconds + EXTRA;
      visit = { ...visit, plan: EXTRA / 60, used: 0 }; // you just said how long, so do not ask again
    },
    off: () => (usage.dismissed = true),
    breathe: () => breathe('on'),
    stop: () => breathe(null),
  };
  card.addEventListener('click', async (e) => {
    const action = e.composedPath()[0].closest?.('button')?.dataset.do;
    if (!action) return;
    if (action === 'write') return Xhale.write();
    if (action === 'read') return Xhale.stopWriting(); // this draws what comes next
    if (action.startsWith('look-')) visit = { plan: Number(action.slice(5)), used: 0, seen: Date.now() };
    else if (action !== 'leave') actions[action]();
    visit.seen = Date.now();
    await save();
    if (action === 'leave') actions.leave();
    draw();
  });
  // Keys and scrolling stay on the card. Tab goes round its buttons.
  card.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  for (const type of ['keydown', 'keypress', 'keyup'])
    card.addEventListener(type, (e) => {
      e.stopPropagation();
      if (type === 'keydown' && e.key === 'Escape' && breather === 'on') return breathe(null), draw();
      if (type !== 'keydown' || e.key !== 'Tab') return;
      e.preventDefault();
      const buttons = [...card.shadowRoot.querySelectorAll('button')];
      const at = buttons.indexOf(card.shadowRoot.activeElement) + (e.shiftKey ? -1 : 1);
      buttons.at(at % buttons.length).focus();
    });

  // ---- Counting ----

  const inFront = () => document.visibilityState === 'visible' && document.hasFocus();

  const tick = async (seconds) => {
    const now = inFront();
    if (now !== front) {
      front = now;
      if (!now) return save();
      await load(); // another tab may have counted since
    }
    if (!now) return;
    const s = get();
    if (s?.on && !Xhale.writing()) {
      usage = today(usage);
      visit = Xhale.visitNow(visit);
      if (!cardNow(s)[0]) {
        usage.seconds += seconds;
        visit.used += seconds;
        for (const count of [usage, visit]) count.hidden = Xhale.addHidden(count.hidden, hidden);
        hidden = {};
      }
      visit.seen = Date.now();
      if (seconds && ++ticks % SAVE_EVERY === 0) save();
    }
    draw();
  };

  /** Says that a post was hidden, or with -1 that it was opened after all. */
  Xhale.countHidden = (reason, n = 1) => (hidden[reason] = (hidden[reason] ?? 0) + n);

  /** `read` returns the settings that count now. */
  Xhale.startTimer = async (read) => {
    get = read;
    await load();
    draw();
    const timer = setInterval(() => (chrome.runtime?.id ? tick(1) : stop()), 1000); // no id: the extension was updated or removed
    const now = () => chrome.runtime?.id && tick(0);
    const events = [[window, 'focus'], [window, 'blur'], [document, 'visibilitychange']];
    for (const [target, name] of events) target.addEventListener(name, now);
    const stop = () => {
      clearInterval(timer);
      put(card, false);
      put(pill, false);
    };
    chrome.storage.onChanged.addListener(async (changes, area) => {
      if (area !== 'local' || !(changes.usage || changes.visit)) return;
      const stored = await chrome.storage.local.get(['usage', 'visit']);
      if (JSON.stringify([stored.usage, stored.visit]) === written) return; // our own
      await load();
      draw();
    });
    Xhale.checkTime = draw;
    tick(0);
  };
})();
