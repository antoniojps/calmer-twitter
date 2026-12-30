// Turns settings into one stylesheet. Selectors use links, data attributes and icon names,
// never translated text or generated class names, so they work in every language.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const GROK_ICON = '[data-icon^="icon-logo-grok"]';
  const nav = (path) => [`nav a[href="${path}"]`, `nav a[href^="${path}?"]`, `[role="menu"] a[href="${path}"]`];

  // Whole rows of the feed. Not every version of X names its rows, content.js covers the rest.
  const ROWS = {
    ads: ['li[data-key*="promoted"]'],
    premium: [
      'li[data-key^="messageprompt"]',
      // An offer between the posts, like "Try Grok Bot for $1": a row that is not a post and links to Premium.
      'main li[data-index]:not(:has(article)):has(a[href^="/i/premium"], a[href^="/i/verified"], img[src*="/onboarding/subscriptions/"])',
    ],
    suggestions: ['li[data-key^="who-to-"]', 'main li[data-index]:has([data-who-to-follow])'],
  };

  const RULES = {
    grok: [
      ...nav('/i/grok'),
      `[data-slot="xds-dock-window"]:has(> button ${GROK_ICON})`,
      `[id$="-counts"] button:has(${GROK_ICON})`,
      `article button:has(${GROK_ICON})`,
    ],
    premium: [
      'nav a[href^="/i/premium"]',
      'nav a[href^="/i/verified"]',
      '[role="menu"] a[href^="/i/premium"]',
      'aside section:has(a[href^="/i/premium"])',
      'aside [role="complementary"]:has(a[href^="/i/premium"])', // the "Grok Bot" card, which sells Premium
      'main a[href^="/i/premium_sign_up"]',
    ],
    views: ['main [href$="/analytics"][href*="/status/"]', '[role="dialog"] [href$="/analytics"][href*="/status/"]'],
    counts: ['[id$="-counts"] [data-engagement-action] button > span > svg ~ span'],
    forYou: ['[data-pinned-timeline="for-you"]'],
    news: ['aside section:has(a[href^="/i/trending/"])'],
    trends: ['aside section:has(> a[href="/explore"])', 'aside section:has(> a[href^="/explore/"])'],
    suggestions: ['aside section:has([data-who-to-follow])'],
    footer: ['aside nav:has(a[href*="/tos"])'],
    chatButton: ['[data-slot="xds-dock-window"]:has(> button [data-icon^="icon-chat"])'],
    badges: ['nav a span > .pointer-events-none.absolute', 'nav a span > .bg-btn-brand.absolute', '[data-slot="xds-dock-launcher"] .pointer-events-none.absolute'],
  };
  for (const item of Xhale.ITEMS) if (item.path) RULES[item.id] = nav(item.path);

  const LOGO = ['a[aria-label="X"][href="/home"] svg', 'a[href="/home"] svg[data-icon="icon-logo-x"]'];

  // X's list only closes the gap when a row still has some height, so rows shrink to 1px
  // instead of using display: none.
  const collapse = (selectors) => `${selectors.join()} { height: 1px !important; min-height: 0 !important; padding: 0 !important; border: 0 !important; overflow: hidden !important; visibility: hidden !important; }
${selectors.map((s) => `${s} > *`).join()} { display: none !important; }`;

  const logoCss = (logo) => {
    if (logo === 'x') return '';
    if (logo === 'none') return `${LOGO.join()}{visibility:hidden!important}`;
    return (
      `${LOGO.map((s) => `${s} > *`).join()}{display:none!important}` +
      `${LOGO.join()}{background:url("${Xhale.logoUrl(logo)}") center/contain no-repeat!important}`
    );
  };

  // Posts hidden by content.js. A post with a note keeps one quiet line that can be clicked open.
  const POSTS_CSS = `
${collapse(['[data-xhale-post]:not([data-xhale-note])'])}
[data-xhale-note] > :not([data-xhale-keep]) { display: none !important; }
[data-xhale-note] { cursor: pointer !important; padding: 0 16px !important; display: flex !important; flex-flow: row wrap !important; column-gap: 14px !important; }
[data-xhale-note]::before {
  content: attr(data-xhale-note) !important;
  position: static !important; display: block !important; inset: auto !important;
  width: auto !important; height: auto !important; opacity: .55 !important;
  padding: 10px 0 !important; background: none !important; transform: none !important;
  font-size: 13px !important; line-height: 18px !important; color: inherit !important;
}
[data-xhale-keep] {
  all: unset; cursor: pointer; opacity: .55; padding: 10px 0;
  font: inherit; font-size: 13px; line-height: 18px; color: inherit; text-decoration: underline; text-underline-offset: .2em;
}
[data-xhale-keep]:focus-visible { outline: 2px solid; outline-offset: -4px; border-radius: 6px; }
[data-xhale-note]:is(:hover, :focus-visible):not(:has([data-xhale-keep]:hover))::before, [data-xhale-keep]:is(:hover, :focus-visible) { opacity: .9 !important; }`;

  Xhale.buildCss = (s) => {
    if (!s.on) return '';
    const hidden = Object.keys(RULES).filter((id) => s.hide[id]).map((id) => `${RULES[id].join(',\n')} { display: none !important; }`);
    const rows = Object.keys(ROWS).filter((id) => s.hide[id]).map((id) => collapse(ROWS[id].map((row) => `${row} > *`)));
    return [...hidden, ...rows, logoCss(s.logo), POSTS_CSS].join('\n');
  };
})();
