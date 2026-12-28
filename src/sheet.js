// A stylesheet of ours on the page. X's own rules about inline styles do not touch it.
globalThis.Xhale = globalThis.Xhale || {};

Xhale.sheet = () => {
  const sheet = new CSSStyleSheet();
  return {
    set: (css) => sheet.replaceSync(css),
    /** X can drop sheets it does not know, so this is called on every change of the page. */
    keep: () => {
      if (!document.adoptedStyleSheets.includes(sheet)) document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    },
  };
};
