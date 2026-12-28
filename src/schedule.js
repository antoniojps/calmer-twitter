// When Xhale is on. Worked out from the clock each time, so nothing has to run in the background.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const DAY = 86_400_000;
  const JUNK = Xhale.PRESETS.find((p) => p.id === 'junk').hide;

  /** Every stretch of hours from yesterday to a week from now, as { start, end } timestamps. */
  const spans = ({ from, to, days }, now) => {
    const today = new Date(now);
    const at = (offset, time) => {
      const [h, m] = time.split(':').map(Number);
      return new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, h, m);
    };
    const list = [];
    for (let day = -1; day <= 7; day++) {
      const start = at(day, from);
      if (!days.includes(start.getDay())) continue;
      // Ending at or before the start means it runs past midnight.
      list.push({ start: start.getTime(), end: at(to > from ? day : day + 1, to).getTime() });
    }
    return list;
  };

  const spanAt = (schedule, now) => {
    const list = spans(schedule, now);
    const span = list.find((s) => s.start <= now && now < s.end);
    if (span) for (const s of list) if (s.start <= span.end && s.end > span.end) span.end = s.end;
    return span;
  };

  /**
   * Is it time for Xhale, and until when? `until` is null when there is no end in sight.
   * `hand` is what someone chose in the popup, { on, until }, and wins until it runs out.
   */
  Xhale.scheduleState = ({ schedule }, hand, now = Date.now()) => {
    if (!schedule.on) return { on: true, until: null, byHand: false };
    const span = spanAt(schedule, now);
    const byHand = hand?.until > now && hand.on !== Boolean(span);
    const on = byHand ? hand.on : Boolean(span);
    const next = spans(schedule, byHand ? hand.until - 1 : now).find((s) => s.start > now)?.start ?? null;
    return { on, until: !on ? next : byHand ? hand.until : span.end, byHand };
  };

  /** The settings that count right now. Outside the hours only the junk goes, if that was asked for. */
  Xhale.scheduled = (settings, state) =>
    state.on
      ? settings
      : {
          ...settings,
          hide: Xhale.hideMap(settings.schedule.junk ? JUNK.filter((id) => settings.hide[id]) : []),
          words: [],
          limit: 0,
          look: 0,
        };

  Xhale.isJunk = (id) => JUNK.includes(id);

  Xhale.loadHand = async () => (await chrome.storage.local.get('byHand')).byHand ?? null;
  Xhale.setHand = (byHand) => chrome.storage.local.set({ byHand });

  /** On or off outside the plan: off until these hours end, on until they start or the day is over. */
  Xhale.switchByHand = ({ schedule }, on) => {
    const now = Date.now();
    const span = spanAt(schedule, now);
    if (on === Boolean(span)) return Xhale.setHand(null);
    if (!on) return Xhale.setHand({ on, until: Math.min(span.end, now + DAY) });
    const next = spans(schedule, now).find((s) => s.start > now)?.start ?? Infinity;
    return Xhale.setHand({ on, until: Math.min(new Date(now).setHours(24, 0, 0, 0), next) });
  };

  Xhale.clock = (time) => new Date(time).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
})();
