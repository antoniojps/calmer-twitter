// Draws one store image: draw(name, { popup }), where popup is a picture of the real one. See render.js.
const box = ([left, top, width, height]) => `left:${left}px;top:${top}px;${width ? `width:${width}px;` : ''}${height ? `height:${height}px;` : ''}`;
const title = (text, at, size) => `<h1 style="${box(at)}font-size:${size}px">${text}</h1>`;
const sub = (text, at) => `<p class="sub" style="${box(at)}">${text}</p>`;
const tag = (text, at, look = '') => `<div class="tag ${look}" style="${box(at)}">${text}</div>`;
const face = (at, quiet = true) => `<svg viewBox="0 0 24 24" style="${box(at)}overflow:visible">${Xhale.face(quiet)}</svg>`;
const logo = (at) => `<svg viewBox="0 0 24 24" style="${box(at)}">${Xhale.LOGOS.xhale()}</svg>`
const picture = (src, at) => `<div class="win" style="${box(at)}"><img src="${src}" style="width:100%"></div>`;
/** A window with the fake X. `size` sets its text, `slim` makes the menu icons only, as X does in a small window, `hide` a preset, `card` what lies over it. */
const win = (at, { size, hide, card, slim, zoom = 1, up = 20 }) =>
  `<div class="win" style="${box(at)}"><div class="mock light${slim ? ' slim' : ''}" data-hide="${hide ?? ''}" data-size="${size}"></div>${card ? `<div class="over" inside data-card="${card}" style="--zoom:${zoom};--up:${up}px"></div>` : ''}</div>`;

/** X's composer the way writing mode shows it: nothing around it. */
const composer = (at) => `<div class="win" style="${box(at)}"><div class="write"><i></i><p>What’s happening?</p><b>Post</b></div></div>`;

// name: [width, height, background, what is on it]. The store shows screenshots at half this size, so text stays big and short.
const IMAGES = {
  'screenshot-1-clean-feed': [1280, 800, 'sky', () =>
    title('X, minus the noise.', [64, 58], 112) +
    tag('Before', [64, 212], '') + tag('With Xhale', [664, 212], 'dark') +
    win([64, 276, 552, 620], { size: 15, slim: true }) + win([664, 276, 552, 620], { size: 15, hide: 'quiet', slim: true })],
  'screenshot-2-time-limit': [1280, 800, 'pink', () =>
    title('Say how\nlong.', [64, 250], 118) + sub('A timer for each visit.', [70, 506]) +
    win([560, 84, 780, 800], { size: 14, hide: 'calm', card: 'ask', zoom: 1.45 })],
  'screenshot-3-time-is-up': [1280, 800, 'sky', () =>
    title('Get out\non time.', [64, 250], 118) + sub('It speaks up when you’re done.', [70, 506]) +
    win([560, 84, 780, 800], { size: 14, hide: 'calm', card: 'up', zoom: 1.45 })],
  'screenshot-4-just-write': [1280, 800, 'ink', () =>
    title('Just\nwrite.', [64, 250], 118) + sub('Post without seeing the feed.', [70, 506]) + composer([560, 84, 780, 800])],
  'screenshot-5-you-choose': [1280, 800, 'pink', (s) =>
    title('You pick\nwhat goes.', [64, 250], 112) + sub('On for work, off after six.', [70, 494]) +
    picture(s.popup, [724, 84, 440])],
  'promo-small': [440, 280, 'ink', () => logo([65, -15, 310, 310])],
  'promo-marquee': [1400, 560, 'ink', () =>
    logo([20, 10, 540, 540]) + win([620, 70, 900, 560], { size: 15.5, hide: 'quiet' }) +
    `<div class="over" inside data-card="pill" style="position:absolute;left:0;top:0;width:1350px;height:520px;--zoom:2.4;--up:14px"></div>`],
  // Shown when someone shares the link to the site.
  og: [1200, 630, 'sky', () => face([40, 70, 480, 480]) + title('X without\nthe anxiety.', [560, 200], 112)],
};

function draw(name, screens) {
  const [, , look, html] = IMAGES[name];
  document.querySelectorAll('body > :not(script)').forEach((el) => el.remove());
  document.body.className = look;
  document.body.insertAdjacentHTML('beforeend', html(screens));
  for (const el of document.querySelectorAll('.mock')) {
    const { hide, size } = el.dataset;
    const preset = Xhale.PRESETS.find((p) => p.id === hide);
    // The mark stands in for X Corp.'s logo, which stays out of the store images.
    Xhale.createMock(el)({ ...Xhale.DEFAULTS, on: true, notes: false, logo: preset ? 'xhale' : 'none', hide: Xhale.hideMap(preset?.hide ?? []) });
    for (const part of el.children) part.style.fontSize = `${size}px`;
  }
  for (const el of document.querySelectorAll('[data-card]')) Xhale.drawCard(el, el.dataset.card, ...({ up: [5, 'offer'], pill: [107] }[el.dataset.card] ?? []));
}
