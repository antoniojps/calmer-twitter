// Just write: X's own composer on an empty page. No feed behind it, and none when it closes.
// With the feed hidden for good (the Writer level), home is only the box, and every way to write is like this.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const PATH = '/compose/post';
  const MARK = '#just-write'; // in the address, so any tab can be opened like this
  const COMPOSER = '[role="dialog"][data-composer]';
  const BOX = 'main [data-media-upload-dropzone]'; // the small composer at the top of home
  const SENT = 1800; // ms for X to say "Your post was sent"
  Xhale.WRITE_URL = `https://x.com${PATH}${MARK}`;

  // Only the page behind goes. Pickers, menus and messages sit next to it in the body and stay.
  const PAGE = '[data-xhale-write] body > :is(:has(main), :has([data-slot="xds-dock"]), [data-slot="xds-dock"])';
  const CSS = `
${PAGE}, ${PAGE} * { visibility: hidden !important; pointer-events: none !important; }
[data-xhale-write] [data-slot="xds-modal-backdrop"] { background: none !important; backdrop-filter: none !important; }
[data-xhale-write] ${COMPOSER} { margin-top: 18vh !important; box-shadow: none !important; border-color: transparent !important; outline: 0 !important; }
/* No height instead of display: none, so X's list keeps its measurements for when the feed is back. */
[data-xhale-box] main header, [data-xhale-box] ${BOX} ~ * { height: 0 !important; min-height: 0 !important; overflow: hidden !important; visibility: hidden !important; border: 0 !important; }
[data-xhale-box] aside { visibility: hidden !important; }
[data-xhale-box] :is(main, main > div) { border-color: transparent !important; }
[data-xhale-box] ${BOX} { margin-top: 24vh !important; border-color: transparent !important; cursor: text; }`;

  let stage = null; // "writing", "sent" while X says so, "done", or null
  let seen = false; // the composer has been there
  let noFeed = false; // the feed is hidden for good
  let box = false; // this is home, with only the box
  let sheet = null;
  let timer;

  const dress = () => {
    if (!sheet) (sheet = Xhale.sheet()).set(CSS);
    sheet.keep();
  };

  const go = (next) => {
    stage = next;
    clearTimeout(timer);
    if (next) dress();
    document.documentElement.toggleAttribute('data-xhale-write', Boolean(next));
    Xhale.checkTime?.();
  };

  /** The stage, or "box" on a home without a feed. Either way there is nothing to time. */
  Xhale.writing = () => stage ?? (box ? 'box' : null);
  Xhale.write = () => location.assign(Xhale.WRITE_URL);
  Xhale.stopWriting = () => go(null);

  const checkBox = () => {
    const now = noFeed && location.pathname === '/home';
    if (now) dress();
    if (now === box) return;
    box = now;
    document.documentElement.toggleAttribute('data-xhale-box', box);
    Xhale.checkTime?.();
  };

  /** Follows what X does with the composer. Called on every change of the page, `hidden` says if the feed is hidden for good. */
  Xhale.checkWriting = (hidden = noFeed) => {
    noFeed = hidden;
    checkBox();
    if (location.pathname === PATH && (noFeed || location.hash === MARK) && stage !== 'writing') {
      seen = false;
      go('writing');
    }
    if (!stage) return;
    sheet.keep();
    if (document.querySelector(COMPOSER)) {
      seen = true;
      if (stage !== 'writing') go('writing');
    } else if (stage === 'writing' && !location.pathname.startsWith('/compose/')) {
      // Nothing to keep away without a feed. And never seen means X went somewhere else, like the sign-in page.
      if (noFeed || !seen) return go(null);
      go('sent');
      timer = setTimeout(() => go('done'), SENT);
    }
  };

  // A click on the box makes it full screen, through X's own button so nothing reloads.
  const empty = (el) => ![...el.querySelectorAll('textarea')].some((t) => t.value.trim()) && !el.querySelector('[src^="blob:"]');
  addEventListener('click', (e) => {
    const small = box && e.isTrusted && e.target.closest?.(BOX);
    if (!small || !empty(small)) return; // something is in it already: leave that alone
    e.preventDefault();
    e.stopImmediatePropagation();
    const post = document.querySelector(`a[href="${PATH}"]`);
    if (post) post.click();
    else Xhale.write();
  }, true);

  addEventListener('hashchange', () => Xhale.checkWriting());
  Xhale.checkWriting(); // before the first paint, so the feed never flashes by
})();
