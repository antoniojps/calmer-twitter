// A visit to X: how long you said, and how much of it is gone. Only sums here, timer.js does the rest.
globalThis.Xhale = globalThis.Xhale || {};

Xhale.LOOKS = [2, 5, 10]; // minutes to pick from
Xhale.MORE = 2;
Xhale.AWAY = 5 * 60_000; // away for this long and the next visit is a new one

/**
 * The visit that counts now. `plan` is in minutes: null until you picked, 0 for no timer.
 * `used` is in seconds with X in front, `seen` is when that was last the case.
 */
Xhale.visitNow = (stored, now = Date.now()) =>
  stored && now - stored.seen < Xhale.AWAY ? stored : { plan: null, used: 0, seen: now };

/** `look` is the setting: "ask", a number of minutes, or 0 for never. */
Xhale.visitPlan = (visit, look) => (look === 0 ? 0 : visit.plan ?? (look === 'ask' ? null : look));

/** "ask", "up", "running", or null when there is nothing to time. */
Xhale.visitStage = (visit, look) => {
  const plan = Xhale.visitPlan(visit, look);
  if (plan === null) return 'ask';
  if (!plan) return null;
  return visit.used >= plan * 60 ? 'up' : 'running';
};

Xhale.visitLeft = (visit, look) => Math.max(0, Xhale.visitPlan(visit, look) * 60 - visit.used);

// ---- What was hidden: only how many, never which posts ----

/** What a hidden post counts as. Both kinds of bait are bait. */
Xhale.COUNTS_AS = { bait: 'bait', alarm: 'bait', ai: 'ai', noted: 'noted', ad: 'ad', repost: 'repost', word: 'word' };
Xhale.HIDDEN_NAMES = [['bait', 'bait post'], ['ai', 'AI post'], ['noted', 'noted post'], ['ad', 'ad'], ['repost', 'repost'], ['word', 'muted post']];

/** Adds what was hidden since to the counts so far. Both look like { bait: 3, ad: 1 }. */
Xhale.addHidden = (before, more) => {
  const sum = { ...before };
  for (const [reason, n] of Object.entries(more)) {
    const id = Xhale.COUNTS_AS[reason];
    if (id) sum[id] = Math.max(0, (sum[id] ?? 0) + n);
  }
  return sum;
};

/** "Xhale hid 3 bait posts and 1 ad.", or nothing when nothing was. */
Xhale.hiddenLine = (counts) => {
  const list = Xhale.HIDDEN_NAMES.filter(([id]) => counts?.[id] > 0).map(([id, name]) => `${counts[id]} ${name}${counts[id] === 1 ? '' : 's'}`);
  const last = list.pop();
  return last ? `Xhale hid ${list.length ? `${list.join(', ')} and ` : ''}${last}.` : '';
};
