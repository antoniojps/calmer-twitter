const { test } = require('node:test');
const assert = require('node:assert/strict');
for (const f of ['settings', 'logos', 'labels', 'bait', 'rules', 'schedule', 'visit', 'card']) require(`../src/${f}.js`);

test('bait: catches trades, prizes and votes', () => {
  for (const text of [
    'Comment “GUIDE” and I’ll DM you the full playbook',
    "I built a system that prints money.\n\nReply SYSTEM and I'll send it over (must be following)",
    'The checklist is ready. Open the pinned post and comment CHECKLIST',
    'Like + RT and I will send you the PDF',
    'RT if you agree',
    'REPOST if you would pick the blue one!',
    'LIKE for tea. Retweet for coffee.',
    'GIVEAWAY! Winning is easy:\n- Follow me\n- Repost this',
    'We are giving away three desk lamps.\n\nWhat to do:\n- Follow us\n- Tell us your desk color',
    'I’m giving away $50 to two readers.',
    'It won’t last long: our lamp giveaway closes on Friday.',
    'Holiday fun is here! Enter for a chance to win! 🔥',
    'Register today for your chance to win a signed shirt',
    'Sign up this week and grab your share of $300!',
    'Trade this week for a slice of the $900 prize pool',
    'Six free fonts. SAVE RN.',
    'Put this in your notes app. Thank me later.',
    'People who hate ironing, thank me later 👇',
    'Try it once, you’ll thank me later',
    'THANK ME LATER',
  ]) assert.equal(Xhale.isBait(text), true, text);
});

test('bait: leaves normal posts alone', () => {
  for (const text of [
    'Finally fixed the squeaky door. It took four years and one drop of oil.',
    'I would like to comment on the new API: the docs are great.',
    'We just shipped 3 tools for your team, changelog below',
    'bookmark this one, great read on type systems',
    'I like and follow a lot of small blogs. RSS is free and it works.',
    'If you reply to my email I will read it tomorrow',
    '',
  ]) assert.equal(Xhale.isBait(text), false, text);
});

test('bait: leaves questions, hooks, sport and news of prizes alone', () => {
  for (const text of [
    'What is one habit that changed your life?',
    '7 websites you have probably never heard about:',
    '10 AI tools that feel illegal to know.\n\nBookmark this.',
    'Nobody is talking about this. Read that again.',
    'In town this week? DM me and come for coffee.',
    'She had one more chance to win it and hit the post',
    'They still have a chance to win the title',
    'We had a chance to win tonight and we let it go',
    'Every founder wants a share of the market',
    'Congrats to the winner of our giveaway!',
    'I never win anything, and today I won a kettle in a giveaway',
    'The barge You’ll Thank Me Later is back in port',
    'No need to thank me, happy to help',
    'How to spot a giveaway scam before you send anything',
    'Pack light, or drop half of it when the hill starts',
    'This is what our old boiler sounds like if you were curious',
  ]) assert.equal(Xhale.isBait(text), false, text);
});

test('words: whole words, any language, symbols and handles', () => {
  const m = Xhale.wordMatcher(['ai', 'hot take', '@chad', 'c++', 'ação']);
  for (const t of ['AI is here', 'my Hot Take:', 'by @chad today', 'I love C++', 'pura ação.']) assert.ok(m.test(t), t);
  for (const t of ['she said hi', '@chadwick', 'hot takes', 'reação']) assert.ok(!m.test(t), t);
  assert.equal(Xhale.wordMatcher([]), null);
});

test('alarms: a siren, or a label with a colon, at the start', () => {
  for (const text of [
    'BREAKING: The kettle is on',
    '🚨 BREAKING: 🇵🇹 The kettle is on',
    'BREAKING 🚨: The kettle is on',
    'Breaking News: The kettle is on',
    'JUST IN: The kettle is on',
    'SITUATION DETECTED: The kettle is on',
    '⚠️ ALERT: The kettle is on',
    '🚨 The kettle is on',
    '🚨🚨🚨 the kettle is on',
    '☕️ 🚨 A chaleira está ligada',
    '\n🚨The kettle is on',
  ]) assert.equal(Xhale.isAlarm(text), true, text);
  for (const text of [
    'Breaking changes: the kettle API now needs a key',
    'BREAKING CHANGE: the kettle API now needs a key',
    'Breaking the kettle was not my plan',
    'Just in time for tea: a new kettle',
    'JUST IN time for tea',
    'Just in: a lovely old book about kettles',
    'URGENT! Tea',
    'HUGE: a kettle for ten people',
    'Alert: the kettle is on',
    'The kettle is on 🚨',
    'The kettle is on\n\n🚨 Mind the steam',
    '@maya 🚨 the kettle is on',
    'NEW EPISODE ALERT: kettles',
    'They wrote “BREAKING: the kettle is on” again',
    '',
  ]) assert.equal(Xhale.isAlarm(text), false, text);
});

test('settings from before a switch keep their level: emotional bait and noted posts follow bait', () => {
  const old = (id, ...missing) => {
    const hide = Xhale.hideMap(Xhale.PRESETS.find((p) => p.id === id).hide);
    for (const name of missing) delete hide[name];
    return Xhale.withDefaults({ hide });
  };
  for (const id of ['junk', 'calm', 'quiet', 'writer']) {
    assert.equal(Xhale.presetOf(old(id, 'alarm', 'noted')), id);
    assert.equal(Xhale.presetOf(old(id, 'noted')), id);
  }
  assert.equal(Xhale.presetOf(Xhale.withDefaults()), 'calm');
  assert.equal(Xhale.withDefaults({ hide: { bait: true, alarm: false } }).hide.alarm, false);
});

test('accounts to always show: names, links, no doubles', () => {
  assert.deepEqual(Xhale.parseHandles('@Ana, tom\nhttps://x.com/ana_b  @ana, not-a-name, @waytoolongforahandle'), ['@ana', '@tom', '@ana_b']);
  assert.deepEqual(Xhale.parseHandles(''), []);
  assert.deepEqual(Xhale.withDefaults({}).keep, []);
});

test('presets are recognised, and stored settings gain new defaults', () => {
  for (const p of Xhale.PRESETS) assert.equal(Xhale.presetOf({ hide: Xhale.hideMap(p.hide) }), p.id);
  const s = Xhale.withDefaults({ logo: 'x', hide: { ads: false } });
  for (const old of ['sleepy', 'calm']) assert.equal(Xhale.withDefaults({ logo: old }).logo, 'xhale', 'the logo that was renamed');
  assert.equal(Xhale.withDefaults({ logo: 'bird' }).logo, 'bird');
  assert.equal(s.hide.feed, false, 'nobody loses the feed without asking');
  assert.equal(Xhale.presetOf({ hide: Xhale.hideMap(Xhale.PRESETS[3].hide) }), 'writer');
  assert.equal(s.hide.ads, false);
  assert.equal(s.hide.grok, true);
  assert.deepEqual(Xhale.parseWords('a, b\n b,, '), ['a', 'b']);
});

test('schedule: hours, days and nights', () => {
  const at = (day, time) => new Date(`2027-01-${day}T${time}`).getTime(); // the 4th is a Monday
  const state = (now, schedule, hand) => Xhale.scheduleState(Xhale.withDefaults({ schedule }), hand, now);
  assert.deepEqual(state(at('04', '08:59')), { on: false, until: at('04', '09:00'), byHand: false });
  assert.deepEqual(state(at('04', '09:00')), { on: true, until: at('04', '18:00'), byHand: false });
  assert.deepEqual(state(at('01', '18:00')), { on: false, until: at('04', '09:00'), byHand: false }, 'Friday evening to Monday');
  assert.deepEqual(state(at('03', '12:00'), { on: false }), { on: true, until: null, byHand: false }, 'no schedule means always on');
  assert.deepEqual(state(at('04', '12:00'), { days: [] }), { on: false, until: null, byHand: false });

  const night = { from: '22:00', to: '06:00', days: [1] };
  assert.equal(state(at('05', '05:00'), night).until, at('05', '06:00'), 'Monday night runs into Tuesday');
  assert.equal(state(at('04', '05:00'), night).on, false, 'Sunday night is off');
  assert.equal(state(at('05', '00:30'), { from: '00:00', to: '00:00', days: [2, 3] }).until, at('07', '00:00'), 'days that touch count as one');

  const off = { on: false, until: at('04', '18:00') };
  assert.deepEqual(state(at('04', '12:00'), {}, off), { on: false, until: at('05', '09:00'), byHand: true }, 'off for today');
  assert.equal(state(at('05', '09:00'), {}, off).on, true, 'back the next day');
  const on = { on: true, until: at('05', '00:00') };
  assert.deepEqual(state(at('04', '20:00'), {}, on), { on: true, until: at('05', '00:00'), byHand: true });
});

test('schedule: outside the hours only the junk you picked goes', () => {
  const s = Xhale.withDefaults({ hide: { grok: false, trends: true }, words: ['crypto'], limit: 30, look: 5, logo: 'xhale' });
  assert.equal(Xhale.scheduled(s, { on: true }), s);
  const after = Xhale.scheduled(s, { on: false });
  assert.deepEqual(Object.keys(after.hide).filter((id) => after.hide[id]), ['ads', 'premium']);
  assert.deepEqual([after.words, after.limit, after.look, after.logo, after.on], [[], 0, 0, 'xhale', true]);
  const all = Xhale.scheduled({ ...s, schedule: { ...s.schedule, junk: false } }, { on: false });
  assert.equal(Object.values(all.hide).some(Boolean), false);
  assert.equal(s.hide.trends, true, 'your own choices stay as they were');
});

test('visit: asks, runs, ends, and starts over after a break', () => {
  const now = Date.now();
  const first = Xhale.visitNow(undefined, now);
  assert.equal(Xhale.visitStage(first, 'ask'), 'ask');
  assert.equal(Xhale.visitStage(first, 0), null, 'no timer');
  assert.equal(Xhale.visitStage(first, 5), 'running', 'a fixed time needs no question');
  assert.equal(Xhale.visitLeft(first, 5), 300);

  const two = { plan: 2, used: 119, seen: now };
  assert.equal(Xhale.visitStage(two, 'ask'), 'running');
  assert.equal(Xhale.visitLeft(two, 'ask'), 1);
  assert.equal(Xhale.visitStage({ ...two, used: 120 }, 'ask'), 'up');
  assert.equal(Xhale.visitStage({ ...two, used: 120 }, 0), null, 'switched off half way');
  assert.equal(Xhale.visitStage({ ...two, plan: 0 }, 5), null, 'staying');

  const done = { ...two, used: 120 };
  assert.equal(Xhale.visitNow(done, now + Xhale.AWAY - 1), done, 'back too soon: still up');
  assert.equal(Xhale.visitStage(Xhale.visitNow(done, now + Xhale.AWAY), 'ask'), 'ask');
});

test('what was hidden: adds up, and says it in one line', () => {
  let counts = Xhale.addHidden(undefined, { bait: 2, alarm: 1, ai: 1, other: 4 });
  assert.deepEqual(counts, { bait: 3, ai: 1 });
  assert.equal(Xhale.hiddenLine(counts), 'Xhale hid 3 bait posts and 1 AI post.');
  counts = Xhale.addHidden(counts, { alarm: -1, ai: -1, ad: 1, repost: 2, word: 1 });
  assert.equal(Xhale.hiddenLine(counts), 'Xhale hid 2 bait posts, 1 ad, 2 reposts and 1 muted post.');
  assert.deepEqual(Xhale.addHidden({}, { bait: -1 }), { bait: 0 }, 'never below nothing');
  for (const none of [undefined, {}, { bait: 0 }]) assert.equal(Xhale.hiddenLine(none), '');
});

test('breather: about a minute, out for longer than in', () => {
  const { inn, out, total } = Xhale.BREATH;
  assert.ok(out > inn);
  assert.ok(total >= 55 && total <= 65, `${total} s`);
});

test('every option does something, and off means no css at all', () => {
  const none = Xhale.hideMap([]);
  const byScript = ['autoplay', 'bait', 'alarm', 'ai', 'noted', 'reposts', 'feed'];
  const base = Xhale.buildCss({ ...Xhale.DEFAULTS, hide: none });
  for (const i of Xhale.ITEMS) {
    if (byScript.includes(i.id)) continue;
    assert.notEqual(Xhale.buildCss({ ...Xhale.DEFAULTS, hide: { ...none, [i.id]: true } }), base, i.id);
  }
  assert.equal(Xhale.buildCss({ ...Xhale.DEFAULTS, on: false }), '');
});
