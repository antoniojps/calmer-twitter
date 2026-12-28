// Runs inside the page itself. X puts the number of unread notifications in the tab title, and puts it back as soon as
// anything takes it out. Taking it out from content.js alone would never end, so here X's own change is stopped.
// content.js switches this on with <html data-xhale-title>.
(() => {
  const title = Object.getOwnPropertyDescriptor(Document.prototype, 'title');
  Object.defineProperty(Document.prototype, 'title', {
    ...title,
    set(value) {
      if (this.documentElement?.hasAttribute('data-xhale-title')) {
        value = String(value).replace(/^\(\d+\+?\)\s*/, '');
        // Setting the same title again counts as a change too, and X would answer that one as well.
        if (value === title.get.call(this)) return;
      }
      title.set.call(this, value);
    },
  });
})();
