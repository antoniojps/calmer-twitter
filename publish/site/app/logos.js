// Logos that can take the place of the X. All drawn on a 24x24 grid.
globalThis.Xhale = globalThis.Xhale || {};

(() => {
  Xhale.BLUE = '#1d9bf0';
  Xhale.INK = '#0c0c10';
  Xhale.PINK = '#ff3385';
  Xhale.SKY = '#32beff';
  Xhale.DEEP = '#1c6d97';

  Xhale.LOGOS = {
    // The classic Twitter bird. A trademark of X Corp., see README before publishing.
    bird: () =>
      `<path fill="${Xhale.BLUE}" d="M23.95 4.57a10 10 0 0 1-2.82.77 4.96 4.96 0 0 0 2.16-2.72c-.95.56-2 .96-3.13 1.19a4.92 4.92 0 0 0-8.38 4.48C7.69 8.1 4.07 6.13 1.64 3.16a4.82 4.82 0 0 0-.67 2.48c0 1.7.87 3.21 2.19 4.09a4.9 4.9 0 0 1-2.23-.62v.06a4.92 4.92 0 0 0 3.95 4.83 5 5 0 0 1-2.21.09 4.94 4.94 0 0 0 4.6 3.42A9.87 9.87 0 0 1 0 19.54a14 14 0 0 0 7.56 2.21c9.05 0 14-7.5 14-13.99 0-.21 0-.42-.02-.63A9.94 9.94 0 0 0 24 4.59z"/>`,
    // Our own: the X from the breather, on a tile so it works on light and dark pages. `size` is how much of the tile it takes.
    xhale: (size = 0.95) => `<rect width="24" height="24" rx="5.5" fill="${Xhale.INK}"/><g transform="translate(12 12) scale(${size}) translate(-12 -12)">${Xhale.bigX()}</g>`,
  };

  // Both the logo and the character are this X. Traced from a 1024 px sketch, hence the numbers.
  const line = (d, color, width) => `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" d="${d}"/>`;
  const inside = (html) => `<g transform="translate(1.5 1.24) scale(.0205)">${html}</g>`;
  const body = (color) => line('M211 207 813 843M813 207 211 843', color, 311);
  /** The logo without its tile, for dark places. */
  Xhale.bigX = () => inside(body(Xhale.DEEP) + Xhale.innerX());
  /** The small X in the big one. `open` goes from 0, nothing, to 1. */
  Xhale.innerX = (open = 1) => {
    const [x, y] = [171 * open, 181 * open];
    return line(`M${512 - x} ${525 - y} ${512 + x} ${525 + y}M${512 + x} ${525 - y} ${512 - x} ${525 + y}`, Xhale.SKY, 171 * Math.min(1, open * 1.6));
  };

  /**
   * The character: the X that says shh. It has two moods, and `null` draws both so a page can switch between them (see pages/base.css):
   * quiet winks with a finger on its lips, loud is shouting.
   */
  Xhale.face = (quiet = true) => {
    const { INK, PINK } = Xhale;
    const eye = (x) => `<ellipse cx="${x}" cy="405" rx="51" ry="81" fill="#fff"/>`;
    const hand = 'M478 523C479 502 493 489 512 489S545 502 546 523C549 570 546 615 543 661C566 654 598 652 617 664C638 678 642 698 637 719C656 738 658 776 635 800C637 846 618 876 581 874C566 904 535 918 500 918C440 916 400 886 400 829C402 770 425 724 462 701Z';
    const hushed = `<g class="shut">${eye(389)}${line('M682 363 577 412 680 458', '#fff', 40)}${line('M396 543C428 567 465 574 512 574S596 567 628 543', '#fff', 24)}</g>
<g class="hush"><circle cx="508" cy="792" r="149" fill="${INK}"/><path fill="${PINK}" d="${hand}"/>${line('M530 730C556 713 604 707 642 717M546 794C572 781 612 781 640 799', INK, 9)}</g>`;
    const loud = `<g class="wide">${eye(389)}${eye(635)}</g>
<g class="mouth"><ellipse cx="512" cy="625" rx="125" ry="122" fill="#fff"/><path fill="${PINK}" d="M397 673a132 132 0 0 1 230 0A125 122 0 0 1 397 673z"/></g>`;
    return inside(body(INK) + (quiet === null ? loud + hushed : quiet ? hushed : loud));
  };

  Xhale.logoSvg = (id) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${Xhale.LOGOS[id]()}</svg>`;

  Xhale.logoUrl = (id) => `data:image/svg+xml,${encodeURIComponent(Xhale.logoSvg(id))}`;
})();
