// Settings shared by the content script, the setup page and the popup.
globalThis.Xhale = globalThis.Xhale || {};

/** Everything that can be hidden, in the order the setup page shows it. */
Xhale.GROUPS = [
  {
    id: 'feed',
    items: [
      { id: 'ads', name: 'Ads', note: 'Every promoted post.' },
      { id: 'grok', name: 'Grok', note: 'On posts, in the menu and the floating button.' },
      { id: 'premium', name: 'Premium prompts', note: 'Get verified, upgrade, subscribe.' },
      { id: 'autoplay', name: 'Autoplay', note: 'Videos and GIFs wait until you press play.' },
      { id: 'bait', name: 'Engagement bait', note: 'Giveaways and “Comment GUIDE and I’ll DM you”.' },
      { id: 'alarm', name: 'Emotional bait', note: '“BREAKING:”, “JUST IN:” and posts that start with 🚨.' },
      { id: 'ai', name: 'AI-made posts', note: 'Only the ones X labels “Made with AI”.' },
      { id: 'noted', name: 'Posts with a Community Note', note: 'Readers had to add context.' },
      { id: 'reposts', name: 'Reposts', note: 'In your home feed and lists.' },
      { id: 'forYou', name: 'The For you tab', note: 'Home opens on Following.' },
      { id: 'counts', name: 'Likes and repost counts', note: 'The buttons stay, the numbers go.' },
      { id: 'views', name: 'View counts', note: 'On posts and in replies.' },
      { id: 'feed', name: 'The whole feed', note: 'Home is just the box to post in. Click it to write full screen.' },
    ],
  },
  {
    id: 'around',
    items: [
      { id: 'news', name: 'Today’s News' },
      { id: 'trends', name: 'What’s happening' },
      { id: 'suggestions', name: 'Who to follow' },
      { id: 'footer', name: 'Footer links' },
      { id: 'chatButton', name: 'Floating chat button' },
      { id: 'badges', name: 'Unread badges' },
    ],
  },
  {
    id: 'menu',
    items: [
      { id: 'navExplore', name: 'Explore', path: '/explore' },
      { id: 'navFollow', name: 'Follow', path: '/i/connect_people' },
      { id: 'navChat', name: 'Chat', path: '/i/chat' },
      { id: 'navCalls', name: 'Calls', path: '/i/calls' },
      { id: 'navHistory', name: 'History', path: '/i/history' },
      { id: 'navStudio', name: 'Creator Studio', path: '/i/jf/creators/studio' },
      { id: 'navArticles', name: 'Articles', path: '/compose/articles' },
    ],
  },
];

Xhale.ITEMS = Xhale.GROUPS.flatMap((g) => g.items);

const JUNK = ['ads', 'grok', 'premium'];
const CALM = [...JUNK, 'autoplay', 'bait', 'alarm', 'ai', 'noted', 'news', 'trends', 'suggestions', 'footer', 'chatButton', 'navFollow', 'navCalls', 'navStudio', 'navArticles'];
const QUIET = [...CALM, 'reposts', 'forYou', 'counts', 'views', 'badges', 'navExplore'];
const WRITER = [...QUIET, 'feed'];

Xhale.PRESETS = [
  { id: 'junk', name: 'Without the junk', note: 'Ads, Grok and Premium prompts go. The rest is X as you know it.', hide: JUNK },
  { id: 'calm', name: 'Calm', note: 'Also stops autoplay and clears bait, AI-made posts, trends, suggestions and the menu items few people use.', hide: CALM },
  { id: 'quiet', name: 'Very quiet', note: 'Only people you follow. No numbers, no reposts, no badges.', hide: QUIET },
  { id: 'writer', name: 'Writer', note: 'No feed. X opens on just the box to post in, and a click makes it full screen.', hide: WRITER },
];

Xhale.hideMap = (ids) => Object.fromEntries(Xhale.ITEMS.map((i) => [i.id, ids.includes(i.id)]));

Xhale.DEFAULTS = {
  on: true,
  setupDone: false,
  logo: 'x', // x | bird | xhale | none
  tabIcon: true,
  hide: Xhale.hideMap(CALM),
  words: [],
  keep: [], // accounts whose posts are never hidden as bait, AI-made or for a word, like '@name'
  notes: true, // leave a one-line note where a post was hidden by a guess
  look: 'ask', // how long a visit may take: ask each time, minutes, or 0 for no timer
  limit: 0, // minutes a day, 0 = off
  breathe: 'offer', // a minute of slow breathing when time is up: offer | auto | off
  schedule: { on: true, from: '09:00', to: '18:00', days: [1, 2, 3, 4, 5], junk: true }, // when Xhale is on, 0 = Sunday. junk: hide it at any hour
};

const OLD_LOGOS = { sleepy: 'xhale', calm: 'xhale' }; // names our mark had before

Xhale.withDefaults = (stored = {}) => ({
  ...Xhale.DEFAULTS,
  ...stored,
  // Settings from before these two had a switch: they follow engagement bait, so a level stays the same level.
  hide: { ...Xhale.DEFAULTS.hide, ...(stored.hide && { alarm: stored.hide.bait ?? true, noted: stored.hide.bait ?? true }), ...stored.hide },
  schedule: { ...Xhale.DEFAULTS.schedule, ...(stored.schedule || {}) },
  logo: OLD_LOGOS[stored.logo] ?? stored.logo ?? Xhale.DEFAULTS.logo,
});

Xhale.load = async () => Xhale.withDefaults((await chrome.storage.sync.get('settings')).settings);
Xhale.save = (settings) => chrome.storage.sync.set({ settings });

Xhale.onChange = (fn) =>
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.settings) fn(Xhale.withDefaults(changes.settings.newValue));
  });

/** Which preset the current choices match, if any. */
Xhale.presetOf = (settings) =>
  Xhale.PRESETS.find((p) => Xhale.ITEMS.every((i) => settings.hide[i.id] === p.hide.includes(i.id)))?.id ?? null;

/** Turns what someone typed into a clean list of words. */
Xhale.parseWords = (text) => [...new Set(text.split(/[,\n]/).map((w) => w.trim()).filter(Boolean))].slice(0, 200);

/** Turns what someone typed into a clean list of accounts. */
Xhale.parseHandles = (text) => {
  const names = text.split(/[\s,]+/).map((w) => w.replace(/^(https?:\/\/)?(www\.)?(x|twitter)\.com\//i, '').replace(/^@/, '')).filter((w) => /^\w{1,15}$/.test(w));
  return [...new Map(names.map((name) => [name.toLowerCase(), `@${name}`])).values()].slice(-200);
};

/** Local calendar day, used to count time per day. */
Xhale.today = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
