// Runs on x.com. Applies the stylesheet and hides posts that need reading first.
(() => {
  let chosen = null; // what was picked in setup
  let hand = null; // switched on or off by hand, against the schedule
  let settings = null; // what counts right now, see schedule.js
  let words = null;
  let kept = new Set(); // accounts to always show
  const sheet = Xhale.sheet();
  const opened = new Set();
  const counted = new Set(); // hidden posts that are in the count, X puts the same one on the page many times

  const NOTES = { bait: 'Hidden: looks like engagement bait', alarm: 'Hidden: looks like emotional bait', ai: 'Hidden: made with AI', noted: 'Hidden: has a Community Note', word: 'Hidden: has a word you muted' };

  /** autoplay.js and title.js run inside the page and cannot read settings, so they look for these. */
  const markPage = () => {
    document.documentElement.toggleAttribute('data-xhale-still', settings.on && settings.hide.autoplay);
    document.documentElement.toggleAttribute('data-xhale-title', settings.on && settings.hide.badges);
  };

  // ---- Posts --------------------------------------------------------------

  const text = (post) => post.querySelector('[id$="-text"]')?.innerText ?? '';
  /** Small bits of text around a post, like "Ad" or "Made with AI", never the post's own words. */
  const labels = (post) =>
    [...post.querySelectorAll('span, div, a')]
      .filter((el) => !el.children.length && el.textContent && !el.closest('[id$="-text"], [id$="-author"]'))
      .map((el) => el.textContent.trim());
  const isAdLabel = (label) =>
    Xhale.AD_LABELS.has(label) ||
    Xhale.AD_FROM.some(([before, after]) => label.startsWith(before) && label.endsWith(after) && /\S\.\S/.test(label));
  const isRepost = (post) =>
    [...post.querySelectorAll('[data-icon="icon-repost-fill"]')].some((icon) => !icon.closest('button, [id$="-counts"]'));
  /** Has a Community Note itself. One inside a post that is quoted does not count: quoting it is often how people correct it. */
  const isNoted = (post) => [...post.querySelectorAll('a[href^="/i/birdwatch/n/"]')].some((link) => !link.closest('[data-slot="embedded-tweet-frame"]'));
  const author = (post) => post.querySelector('[id$="-author"] [dir="ltr"]')?.textContent.trim() ?? '';

  /** Why this post should go, or null to keep it. */
  const reasonFor = (post, page) => {
    const { hide } = settings;
    const small = hide.ads || hide.ai ? labels(post) : [];
    if (hide.ads && (post.closest('li[data-key*="promoted"]') || small.some(isAdLabel))) return 'ad';
    if (page.focus && post.dataset.href?.endsWith(`/status/${page.focus}`)) return null; // the post you opened
    if (hide.reposts && page.feed && isRepost(post)) return 'repost';
    const who = author(post);
    if (words?.test(who)) return 'word'; // muting an account wins over always showing it
    if (kept.has(who.toLowerCase())) return null;
    if (words?.test(text(post))) return 'word';
    if (hide.ai && small.some((label) => Xhale.AI_LABELS.has(label))) return 'ai';
    if (hide.noted && isNoted(post)) return 'noted';
    if (hide.bait && !page.profile && Xhale.isBait(text(post))) return 'bait';
    if (hide.alarm && !page.profile && Xhale.isAlarm(text(post))) return 'alarm';
    return null;
  };

  const readPage = () => {
    const path = location.pathname;
    return {
      feed: path === '/home' || path.startsWith('/i/lists/'),
      focus: path.match(/\/status\/(\d+)/)?.[1],
      profile: /^\/\w+(\/(with_replies|media|articles|highlights))?\/?$/.test(path) && !/^\/(home|explore|search|notifications)\b/.test(path),
    };
  };

  const setAttr = (el, name, value) => {
    if (value == null) el.removeAttribute(name);
    else if (el.getAttribute(name) !== value) el.setAttribute(name, value);
  };

  /** The button that always shows this account, inside a hidden post. */
  const offerKeep = (post, who) => {
    let button = post.querySelector(':scope > [data-xhale-keep]');
    if (!who) return button?.remove();
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      post.append(button);
    }
    setAttr(button, 'data-xhale-keep', who);
    if (button.textContent !== `Always show ${who}`) button.textContent = `Always show ${who}`;
  };

  const scanPosts = () => {
    const page = readPage();
    for (const post of document.querySelectorAll('[role="article"][data-href]')) {
      const reason = settings.on && !opened.has(post.dataset.href) ? reasonFor(post, page) : null;
      setAttr(post, 'data-xhale-post', reason);
      if (reason && !counted.has(post.dataset.href)) {
        counted.add(post.dataset.href);
        Xhale.countHidden(reason);
      }
      const note = reason && settings.notes && NOTES[reason];
      setAttr(post, 'data-xhale-note', note ? `${NOTES[reason]}. Show it` : null);
      const who = note && author(post);
      offerKeep(post, /^@\w+$/.test(who) && !words?.test(who) ? who : null);
    }
  };

  const open = (event) => {
    const post = event.target.closest?.('[data-xhale-note]');
    if (!post || (event.type === 'keydown' && event.key !== 'Enter')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    opened.add(post.dataset.href);
    Xhale.countHidden(post.dataset.xhalePost, -1);
    const who = event.target.closest('[data-xhale-keep]')?.dataset.xhaleKeep;
    if (who) keep(who);
    scanPosts();
  };

  const keep = async (who) => {
    kept.add(who.toLowerCase()); // now, without waiting for the settings to come back
    const saved = await Xhale.load();
    await Xhale.save({ ...saved, keep: Xhale.parseHandles([...saved.keep, who].join()) });
  };

  // ---- Home tab, page title and tab icon -----------------------------------

  let switchedAt = 0;
  let patience = 1000; // a click starts Following over, so a slow one gets more time after each
  const leaveForYou = () => {
    if (!settings.on || !settings.hide.forYou || location.pathname !== '/home') return;
    const forYou = document.querySelector('[data-pinned-timeline="for-you"][aria-selected="true"]');
    const following = document.querySelector('[data-pinned-timeline="following"]');
    if (!forYou) patience = 1000;
    if (!forYou || !following || Date.now() - switchedAt < patience) return;
    if (switchedAt) patience *= 4;
    switchedAt = Date.now();
    following.click();
  };

  let titleAt = 0;
  const fixTitle = () => {
    // title.js keeps the number out. This is for one that was there before, and never fights over it.
    if (!settings.on || !settings.hide.badges || Date.now() - titleAt < 1000) return;
    const clean = document.title.replace(/^\(\d+\+?\)\s*/, '');
    if (clean === document.title) return;
    titleAt = Date.now();
    document.title = clean;
  };

  let iconAt = 0;
  const fixIcon = (force) => {
    // Other extensions swap this icon too, so never fight over it more than once a second.
    if (!force && Date.now() - iconAt < 1000) return;
    iconAt = Date.now();
    const swap = settings.on && settings.tabIcon && Xhale.LOGOS[settings.logo];
    const url = swap ? Xhale.logoUrl(settings.logo) : null;
    for (const link of document.querySelectorAll('link[rel~="icon"]')) {
      if (url && link.href !== url) {
        link.dataset.xhaleIcon = link.href;
        link.href = url;
      } else if (!url && link.dataset.xhaleIcon) {
        link.href = link.dataset.xhaleIcon;
        delete link.dataset.xhaleIcon;
      }
    }
  };

  // ---- Wiring --------------------------------------------------------------

  const refresh = () => {
    if (!settings) return;
    sheet.keep();
    Xhale.checkWriting(settings.on && settings.hide.feed);
    markPage();
    scanPosts();
    leaveForYou();
    fixTitle();
    fixIcon();
  };

  let queued = null;
  const run = () => {
    // Whichever came first cancels the other. Left alone it would run the next one early, and they would pile up.
    cancelAnimationFrame(queued.frame);
    clearTimeout(queued.timer);
    queued = null;
    refresh();
  };
  // A timer as well as a frame, because frames stop in background tabs.
  const queue = () => (queued ??= { frame: requestAnimationFrame(run), timer: setTimeout(run, 250) });

  const apply = (next) => {
    settings = next;
    words = Xhale.wordMatcher(next.words);
    kept = new Set(next.keep.map((who) => who.toLowerCase()));
    sheet.set(Xhale.buildCss(next));
    refresh();
    fixIcon(true);
    Xhale.checkTime?.();
  };

  new MutationObserver(queue).observe(document, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['href', 'aria-selected', 'data-href'],
  });
  addEventListener('click', open, true);
  addEventListener('keydown', open, true);

  let last = '';
  /** Works out whether it is time for Xhale, and redraws when that or a setting changed. */
  const decide = (changed) => {
    if (!chosen) return;
    const state = Xhale.scheduleState(chosen, hand);
    const key = JSON.stringify(state);
    if (!changed && key === last) return;
    last = key;
    apply(Xhale.scheduled(chosen, state));
  };

  Xhale.onChange((s) => {
    chosen = s;
    decide(true);
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.byHand) return;
    hand = changes.byHand.newValue ?? null;
    decide();
  });
  // Looking at the clock every few seconds also works after the computer slept.
  setInterval(() => decide(), 5000);
  document.addEventListener('visibilitychange', () => decide());

  Promise.all([Xhale.load(), Xhale.loadHand()]).then(([s, h]) => {
    chosen = s;
    hand = h;
    decide(true);
    Xhale.startTimer(() => settings);
  });
})();
