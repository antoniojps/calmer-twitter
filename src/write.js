// Just write: X's own composer on an empty page. No feed behind it, and none when it closes.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  const PATH = '/compose/post';
  const MARK = '#just-write'; // in the address, so any tab can be opened like this
  const COMPOSER = '[role="dialog"][data-composer]';
  const SENT = 1800; // ms for X to say "Your post was sent"
  Xhale.WRITE_URL = `https://x.com${PATH}${MARK}`;

  // Only the page behind goes. Pickers, menus and messages sit next to it in the body and stay.
  const PAGE = '[data-xhale-write] body > :is(:has(main), :has([data-slot="xds-dock"]), [data-slot="xds-dock"])';
  const CSS = `
${PAGE}, ${PAGE} * { visibility: hidden !important; pointer-events: none !important; }
[data-xhale-write] [data-slot="xds-modal-backdrop"] { background: none !important; backdrop-filter: none !important; }
[data-xhale-write] ${COMPOSER} { margin-top: 18vh !important; box-shadow: none !important; border-color: transparent !important; outline: 0 !important; }`;

  let stage = null; // "writing", "sent" while X says so, "done", or null
  let seen = false; // the composer has been there
  let sheet = null;
  let timer;

  const go = (next) => {
    stage = next;
    clearTimeout(timer);
    if (next && !sheet) (sheet = Xhale.sheet()).set(CSS);
    sheet?.keep();
    document.documentElement.toggleAttribute('data-xhale-write', Boolean(next));
    Xhale.checkTime?.();
  };

  Xhale.writing = () => stage;
  Xhale.write = () => location.assign(Xhale.WRITE_URL);
  Xhale.stopWriting = () => go(null);

  /** Follows what X does with the composer. Called on every change of the page. */
  Xhale.checkWriting = () => {
    if (location.pathname === PATH && location.hash === MARK && stage !== 'writing') {
      seen = false;
      go('writing');
    }
    if (!stage) return;
    sheet.keep();
    if (document.querySelector(COMPOSER)) {
      seen = true;
      if (stage !== 'writing') go('writing');
    } else if (stage === 'writing' && !location.pathname.startsWith('/compose/')) {
      if (!seen) return go(null); // X went somewhere else, like the sign-in page
      go('sent');
      timer = setTimeout(() => go('done'), SENT);
    }
  };

  addEventListener('hashchange', Xhale.checkWriting);
  Xhale.checkWriting(); // before the first paint, so the feed never flashes by
})();
