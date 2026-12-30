// The whole trailer as one function of time: seek(seconds) draws that exact frame.
const $ = (s) => document.querySelector(s);
const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (v) => 1 - (1 - v) ** 4;
const inOut = (v) => (v < 0.5 ? 8 * v ** 4 : 1 - (-2 * v + 2) ** 4 / 2);
const slow = (v) => v * v * (3 - 2 * v);
const spring = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - 2 ** (-9 * v) * Math.cos(v * 15));
const at = (t, from, length, ease = inOut) => ease(clamp((t - from) / length));
const mix = (a, b, v) => a + (b - a) * v;

const BRAND = 'Xhale';

// Keep these in step with sound.py.
const BEAT = 60 / 131; // of the busy song
const FEED = 3.8; // the video begins here, in the middle of the feed
const SHOUT = 7.7; // X is a lot
const HUSH = 10.2; // the finger goes up
const NAME = 12.0; // introducing
const PAGE = 14.6; // the page comes in, already calm
const UP = 18.33; // time is up, and the light goes down
const BREATHE = 20.35; // the X breathes in
const EXHALE = BREATHE + 1.75; // and out
const LEFT = 24.1; // back to the terminal
const DONE = LEFT + 0.85; // Claude is done
const ASK = LEFT + 1.5; // and gets something else to do
const END = 26.667; // in again, and out on the name
const REST = END + 1.35;
const DURATION = END + 3.75 - FEED;

const SLOW = 60 / 72; // a beat of the calm song, which ends on END
const drop = (n) => END - (13.5 - n / 2) * SLOW; // one goes every half beat

// [when, what the label says, which parts go]
const STEPS = [
  [drop(0), 'Ads', ['ads', 'premium']],
  [drop(1), 'Grok', ['grok']],
  [drop(2), 'Bait and BREAKING posts', ['bait', 'alarm', 'ai']],
  [drop(3), 'News and trends', ['news', 'trends', 'suggestions', 'footer', 'chatButton']],
  [drop(4), 'Menu clutter', ['navFollow', 'navCalls', 'navStudio', 'navArticles']],
  [drop(5), 'Numbers', ['counts', 'views', 'badges']],
];
// [from, to, text, class, font size, top, options]. "word" brings the words in one after another.
const WORDS = [
  [SHOUT, HUSH, 'X is\na lot.', '', 270, 300, { left: 110, cut: true }],
  [HUSH + 0.12, NAME - 0.1, 'Shh.', '', 270, 410, { left: 110 }],
  [NAME + 0.55, PAGE - 0.3, 'Introducing', 'mid', 40, 600, { soft: true }],
  [NAME + 0.65, PAGE - 0.3, BRAND, 'mid', 190, 660, {}],
  [NAME + 1.1, PAGE - 0.3, 'X without the anxiety.', 'mid', 56, 880, { soft: true }],
  [PAGE + 0.2, UP - 0.25, 'Turn it down.', 'mid', 130, 64, {}],
  [UP + 0.4, BREATHE + 0.1, 'Time’s up.', 'mid white', 130, 130, { slow: 1.3 }],
  [BREATHE + 0.5, EXHALE - 0.2, 'Breathe in', 'mid white', 110, 850, {}],
  [EXHALE + 0.05, EXHALE + 0.8, 'Breathe out', 'mid white', 110, 850, {}],
  [EXHALE + 1.0, LEFT, 'You missed nothing.', 'mid white', 110, 850, { cut: true, word: 0.06 }],
  [REST + 0.1, 99, BRAND, 'mid white', 170, 560, {}],
  [REST + 0.5, 99, 'Scroll a little. Not all day.', 'mid dim', 50, 755, { soft: true, white: 3 }],
  [REST + 0.9, 99, 'For Chrome', 'pill', 36, 870, { soft: true }],
];

Xhale.createMock($('#mock'))({ ...Xhale.DEFAULTS, on: true, logo: 'x', hide: Xhale.hideMap([]) });
$('#mock .following').classList.remove('active');
for (const n of document.querySelectorAll('#mock [data-note]')) n.style.display = 'none';
$('#mock').insertAdjacentHTML('beforeend', '<div id="over" inside></div>');
$('#face').innerHTML = Xhale.face(null);
$('#face > g').insertAdjacentHTML('beforeend', '<g class="inner"></g>');
$('#breath').insertAdjacentHTML('beforeend', `<svg viewBox="-50 -50 100 100">${[[1, 0.22], [0.66, 0.4], [0.36, 1]].map(([size, o]) => `<g data-size="${size}" opacity="${o}"><path/></g>`).join('')}</svg>`);
$('#words').innerHTML = WORDS.map(([, , text, look, size, top, o]) => {
  let n = 0;
  const words = text.replace(/[^\s]+/g, (w) => `<span${o.white <= n++ ? ' style="color:#fff"' : ''}>${w}</span>`);
  return `<p class="${look}" style="font-size:${size}px;top:${top}px;${o.left ? `left:${o.left}px;` : ''}${o.soft ? 'letter-spacing:-.03em;font-weight:600;' : ''}">${words}</p>`;
}).join('');

// The posts that go around him, twice: once for when they are behind him, once for in front.
const posts = [...document.querySelectorAll('#mock main > .fold:not(.note)')].map((el) => el.outerHTML);
const RINGS = [430, 760]; // how high each ring is, in the middle
const rings = [...document.querySelectorAll('.ring')];
// Every fourth post, so they mix, and "BREAKING" is the first to pass right in front of him.
for (const el of rings) el.innerHTML = RINGS.map((_, r) => posts.map((_, i) => `<div class="mock card">${posts[(i * 4 + r * 2 + 5) % posts.length]}</div>`).join('')).join('');
for (const el of document.querySelectorAll('.ring [data-part]')) el.removeAttribute('data-part');

const parts = [...document.querySelectorAll('#mock [data-part]')].map((el) => {
  const step = STEPS.find((s) => s[2].includes(el.dataset.part));
  return { el, id: el.dataset.part, fold: el.classList.contains('fold'), when: step?.[0] ?? Infinity, width: el.offsetWidth, delay: 0 };
});
// Things that leave together leave one after another.
const seen = {};
for (const p of parts) {
  if (p.fold && ['news', 'trends', 'suggestions', 'footer', 'navFollow', 'navCalls', 'navStudio', 'navArticles'].includes(p.id)) p.delay = (seen[p.when] = (seen[p.when] ?? -1) + 1) * 0.07;
}
const time = (minutes) => `${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;
/** How visible something is, and not there at all when it is not. */
const show = (el, v) => {
  el.style.opacity = v;
  el.style.visibility = v > 0 ? '' : 'hidden';
};

const words = (t) =>
  WORDS.forEach(([from, to, , look, , , o], i) => {
    const el = $('#words').children[i];
    const gone = o.cut ? Number(t >= to) : at(t, to, 0.22);
    show(el, t < from ? 0 : 1 - gone);
    const x = look === 'pill' ? 'translateX(-50%) ' : '';
    el.style.transform = `${x}translateY(${-30 * gone}px)`;
    [...el.children].forEach((w, k) => {
      const v = o.cut && !o.word ? 1 : at(t, from + k * (o.word ?? 0.06), o.slow ?? 0.5, out);
      w.style.opacity = v;
      w.style.transform = `translateY(${(1 - v) * 0.35}em)`;
    });
  });

// The filmed parts, frame by frame. footage.js makes the frames.
const FPS = 25;
const frames = {};
const frame = async (name) => {
  if (!frames[name]) {
    const img = new Image();
    img.src = `footage/${name}`;
    frames[name] = img.decode().then(() => img);
    const names = Object.keys(frames);
    if (names.length > 40) delete frames[names[0]];
  }
  return frames[name];
};
const number = (n) => String(Math.floor(n)).padStart(3, '0');
/** The colour of the light, from early morning to noon. */
const LIGHT = [[0, [226, 196, 176]], [0.45, [255, 226, 186]], [1, [255, 255, 255]]];
const light = (u) => {
  const i = Math.max(1, LIGHT.findIndex(([at]) => at >= u));
  const [[a, from], [b, to]] = [LIGHT[i - 1], LIGHT[i]];
  return from.map((v, k) => mix(v, to[k], clamp((u - a) / (b - a))));
};
/** Draws a picture on a canvas: zoomed, moved sideways and tinted. */
const paint = (canvas, img, { zoom = 1, x = 0, y = 0, tint, how = 'multiply' }) => {
  const c = canvas.getContext('2d');
  c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, 1920, 1080);
  c.drawImage(img, x, y, 1920 * zoom, 1080 * zoom);
  if (!tint) return;
  c.globalCompositeOperation = how;
  c.fillStyle = `rgb(${tint.map(Math.round)})`;
  c.fillRect(x, y, 1920 * zoom, 1080 * zoom);
  if (how !== 'multiply' || !img.src.endsWith('.png')) return;
  c.globalCompositeOperation = 'destination-in'; // the tint goes only where the picture is
  c.drawImage(img, x, y, 1920 * zoom, 1080 * zoom);
};

/** How far the posts have gone around, in turns. */
const turns = (u) => 0.35 * u + 3.6 * u ** 3.4;

const film = async (t) => {
  const race = t >= FEED && t < SHOUT;
  for (const el of [$('#film'), $('#person'), $('#racing'), ...rings]) show(el, race ? 1 : 0);
  if (!race) return;

  // The morning goes by while he looks at his phone.
  const u = clamp((t - FEED) / (SHOUT - FEED));
  const n = number((0.5 + 22.5 * (0.35 * u + 0.65 * u ** 2)) * FPS);
  const day = u ** 1.5;
  const [room, person] = await Promise.all([frame(`back/${n}.jpg`), frame(`back/${n}.png`)]);
  const zoom = 1.02 + 0.05 * u;
  const place = { zoom, x: -960 * (zoom - 1), y: -540 * (zoom - 1) };
  paint($('#film'), room, { ...place, tint: light(day) });
  paint($('#person'), person, { ...place, tint: light(day).map((v) => mix(v, 255, 0.12)) });
  const [h, m] = time(9 * 60 + 2 + 185 * u ** 2.2).split(':');
  $('#racing b').textContent = h;
  $('#racing b:last-child').textContent = m;

  const speed = (turns(u + 0.004) - turns(u)) / 0.004 / (SHOUT - FEED); // turns a second
  $('#speed feGaussianBlur').setAttribute('stdDeviation', `${Math.min(34, Math.max(0, speed - 0.35) * 17)} 0`);
  for (const el of rings) el.style.filter = speed > 0.4 ? 'url(#speed)' : '';
  RINGS.forEach((middle, r) => {
    posts.forEach((_, i) => {
      const angle = 2 * Math.PI * ((i + r * 0.5) / posts.length + turns(u) * (r ? 1 : 0.86));
      const near = Math.cos(angle); // 1 in front of him, -1 behind
      const x = 960 + Math.sin(angle) * 840;
      const y = middle + near * 300;
      const turn = Math.atan(Math.tan(angle)) * 0.86;
      rings.forEach((el, front) => {
        const card = el.children[r * posts.length + i];
        card.style.visibility = near > 0 === Boolean(front) ? '' : 'hidden';
        card.style.transform = `translate(${x}px, ${y}px) perspective(1500px) rotateY(${turn}rad) scale(${1 / (1.12 - near * 0.36)})`;
        card.style.zIndex = Math.round(near * 100) + 100;
      });
    });
  });
};

/** How wide the mouth is: twice a beat. */
const voice = (t) => Math.abs(Math.sin(((t - SHOUT) * Math.PI) / (BEAT / 2))) ** 0.7;

const face = (t) => {
  // A whole screen of sky that shrinks into the icon.
  const small = at(t, NAME, 0.8);
  const leave = at(t, PAGE - 0.35, 0.3);
  const on = t >= SHOUT && t < PAGE;
  const box = { x: mix(0, 810, small), y: mix(0, 250, small), w: mix(1920, 300, small), h: mix(1080, 300, small), r: 69 * small };
  show($('#tile'), on ? 1 - leave : 0);
  show($('#face'), on ? 1 - leave : 0);
  if (!on) return;
  Object.assign($('#tile').style, { left: `${box.x}px`, top: `${box.y - 30 * leave}px`, width: `${box.w}px`, height: `${box.h}px`, borderRadius: `${box.r}px` });

  const loud = t < HUSH;
  const flap = loud ? voice(t) : 0;
  const hit = t >= HUSH && t < HUSH + 1 ? Math.exp(-(t - HUSH) * 7) * Math.sin((t - HUSH) * 34) : 0;
  const shake = loud ? [Math.sin(t * 71) * 9 * flap, Math.sin(t * 57 + 1) * 9 * flap] : [0, 0];
  const grow = loud ? 1 + flap * 0.05 : 1 + hit * 0.05;
  const s = mix(980 * grow, 285, small);
  const cx = mix(1340, 960, small) + shake[0] * (1 - small);
  const cy = mix(540, 400, small) - 30 * leave + shake[1] * (1 - small);
  $('#face').style.transform = `translate(${cx - s / 2}px, ${cy - s / 2}px) scale(${s / 1000})`;

  const set = (name, transform, opacity) => {
    const el = $(`#face .${name}`);
    el.setAttribute('transform', transform);
    el.style.opacity = opacity;
  };
  const around = (x, y, sx, sy) => `translate(${x} ${y}) scale(${sx} ${sy}) translate(${-x} ${-y})`;
  set('wide', around(512, 405, 1, 1 + flap * 0.12), Number(loud));
  set('mouth', around(512, 503, 0.85 + flap * 0.15, 0.35 + flap * 0.65), Number(loud));
  // On the name the character breathes out: what makes it a face goes, and the small X opens in its place.
  const calm = at(t, NAME + 0.5, 0.35);
  set('shut', around(512, 440, 1 - calm, 1 - calm), Number(!loud && calm < 1));
  // The light goes down with it, so it ends up in the colours of the logo.
  const dim = at(t, NAME + 0.5, 0.6);
  const blend = (a, b) => `rgb(${a.map((v, k) => Math.round(mix(v, b[k], dim)))})`;
  const [INK, SKY, DEEP] = [[12, 12, 16], [50, 190, 255], [28, 109, 151]];
  $('#tile').style.background = blend(SKY, INK);
  $('#face > g > path').setAttribute('stroke', blend(INK, DEEP));
  $('#face .inner').innerHTML = calm > 0.5 ? Xhale.innerX(at(t, NAME + 0.72, 0.75, spring)) : '';
  // The hand comes up from below, a little tilted, and taps the lips. Later it taps once more.
  const fly = at(t, HUSH - 0.3, 0.3, (v) => v ** 2);
  const tap = Math.exp(-(((t - HUSH - 1.1) / 0.09) ** 2));
  set('hush', `translate(0 ${(1 - fly) * 730 - hit * 34 + tap * 24}) rotate(${(1 - fly) * 28 + hit * 3} 512 980) ${around(512, 760, 1 - calm, 1 - calm)}`, Number(fly > 0 && calm < 1));
  $('#face .hush circle').style.opacity = Number(fly === 1); // its dark edge only belongs on the X
};

/** The X from the breather, all three of it. `open` goes from a dot to an X. At the very end it settles into the logo, which has two. */
const breath = (t) => {
  const last = t >= END;
  show($('#breath'), last ? at(t, END, 0.4, slow) : t < LEFT ? at(t, BREATHE, 0.5, slow) : 0);
  if (t < BREATHE) return;
  const open = last ? at(t, END + 0.1, REST - END - 0.1, slow) : at(t, BREATHE + 0.25, EXHALE - BREATHE - 0.25, slow) * (1 - at(t, EXHALE, 1.5, slow));
  const size = last ? mix(430, 340, at(t, REST, 1.1, slow)) : 600;
  const middle = last ? mix(400, 350, at(t, REST, 1.1, slow)) : 440;
  const svg = $('#breath svg');
  Object.assign(svg.style, { width: `${size}px`, height: `${size}px`, left: `${960 - size / 2}px`, top: `${middle - size / 2}px` });
  const settle = at(t, REST, 0.9, slow);
  for (const [k, g] of [...svg.children].entries()) {
    const own = g.dataset.size * mix(0.8, 1, open);
    const arm = own * 37 * open * Math.SQRT1_2 + 0.001;
    // Where it goes in the logo, with the numbers from src/logos.js. The middle one slips under the small one.
    const [x, y, width] = (k ? [171, 181, 171] : [301, 318, 311]).map((v, i) => mix([arm, arm, own * 26][i], (v * 26) / 311, settle));
    g.firstChild.setAttribute('d', `M${-x} ${-y} ${x} ${y}M${x} ${-y} ${-x} ${y}`);
    g.firstChild.setAttribute('stroke-width', width);
    if (k) continue;
    g.setAttribute('opacity', mix(0.22, 1, settle));
    g.firstChild.style.stroke = `color-mix(in srgb, ${Xhale.DEEP} ${settle * 100}%, ${Xhale.SKY})`;
  }
};

const page = (t) => {
  const enter = at(t, PAGE, 0.9, out);
  show($('#mock'), t >= PAGE - 0.1 && t < BREATHE + 0.5 ? Math.min(1, enter * 1.5) : 0);
  $('#mock').style.transform = `translateY(${(1 - enter) * 640}px)`; // up from below
  show($('#dusk'), t < BREATHE + 0.5 ? at(t, UP, 0.9, slow) : 0);

  // Parts of the page leaving.
  for (const p of parts) {
    const v = at(t, p.when + p.delay, p.fold ? 0.6 : 0.4);
    p.el.style.opacity = clamp(1 - v * 1.6);
    if (p.fold) p.el.style.gridTemplateRows = `${1 - v}fr`;
    else if (p.id !== 'forYou' && p.id !== 'grok' && p.id !== 'chatButton') p.el.style.maxWidth = v ? `${p.width * (1 - v)}px` : '';
  }

  // Over it: the countdown, and the end of it.
  const left = Math.round(120 * (1 - clamp((t - PAGE) / (UP - 0.1 - PAGE))));
  const [kind, ...values] = t < UP ? ['pill', left] : t < BREATHE + 0.5 ? ['up', 2, 'offer'] : [];
  if (drawn !== `${kind} ${values}`) Xhale.drawCard($('#over'), kind, ...values);
  drawn = `${kind} ${values}`;
  // As in the extension: first the light goes down, then the card is there.
  $('#over').style.opacity = kind === 'up' ? at(t, UP, 0.9, slow) : 1;
  if (kind === 'up') $('#over').shadowRoot.querySelector('.card').style.opacity = at(t, UP + 0.6, 0.6, slow);
};
let drawn = '';

// What the terminal says. The last line is the one that keeps moving.
const LOG = [
  '<b>●</b> The session ends too early. Fixing it now.',
  '<b class="ok">●</b> <strong>Read</strong>(src/login.js)\n  <em>⎿  Read 84 lines</em>',
  '<b class="ok">●</b> <strong>Update</strong>(src/login.js)\n  <em>⎿  Added 3 lines, removed 1 line</em>',
];
$('#term .log').innerHTML = `<p class="you"><em>❯</em> fix the login bug</p>${LOG.map((line) => `<p>${line}</p>`).join('')}<p class="busy"></p>`;
$('#app div').innerHTML = Xhale.logoMark('x');
const NEXT = 'now add the tests';
$('#term .log').insertAdjacentHTML('beforeend', '<p class="done"><b class="ok">●</b> Done. What’s next?</p><p class="busy"><b>✻</b> <em>Worked for 1m 59s</em></p>');
const desk = (t) => {
  const back = t >= LEFT && t < END + 0.5;
  show($('#desk'), back ? 1 : 0);
  if (!back) return;

  // X is done: it turns around into the terminal, which comes closer until there is nothing else.
  const near = at(t, LEFT + 0.25, 0.45);
  const turn = 1 - at(t, LEFT - 0.12, 0.45);
  const high = mix(690, 480, turn);
  const middle = mix(628, 540, near);
  const turned = (side) => `perspective(2200px) rotateZ(${Math.sin(turn * Math.PI) * -7}deg) rotateY(${turn * 180 - side}deg)`;
  // Then even closer, up to what Claude says.
  const push = at(t, DONE - 0.1, 0.65);
  const closer = 1 + 0.9 * push;
  $('#term').style.visibility = turn < 0.5 ? '' : 'hidden';
  $('#term').style.transform = `translate(${960 * (closer - 1)}px, ${middle - 540 + 219 * (1 - push - closer)}px) ${turned(0)} scale(${mix(high / 1080, 1, near) * closer})`;
  $('#term').style.borderRadius = `${50 * (1 - near)}px`;

  const [you, ...lines] = $('#term .log').children;
  const [busy, done, worked] = lines.slice(LOG.length);
  const finished = t >= DONE;
  for (const el of [you, ...lines.slice(0, LOG.length)]) el.style.opacity = 1 - 0.6 * at(t, DONE, 0.4);
  busy.style.display = !finished ? '' : 'none';
  done.style.display = worked.style.display = finished ? '' : 'none';
  const doing = 'Fixing the login bug…';
  const lit = Math.floor(t * 16) % (doing.length + 8);
  const letters = [...doing].map((c, i) => `<s${Math.abs(i - lit) < 2 ? ' class="lit"' : ''}>${c}</s>`).join('');
  busy.innerHTML = `<b>${'·✢✳✶✻✽✻✶✳✢'[Math.floor(t * 9) % 10]}</b> ${letters} <em>(1m 58s · ↓ 6.2k tokens · esc to interrupt)</em>`;
  const next = NEXT.slice(0, Math.floor(clamp((t - ASK) / 0.6) * NEXT.length));
  $('#term .ask span').textContent = next;
  $('#term .ask u').style.opacity = next || t % 1 < 0.5 ? 1 : 0;
  $('#app').style.visibility = turn < 0.5 ? 'hidden' : '';
  $('#app').style.transform = `translateY(${middle - 540}px) ${turned(180)} scale(${high / 400})`;
};

/** The mouse goes to "Breathe" on the card and presses it. */
const cursor = (t) => {
  const press = BREATHE - 0.12;
  const come = at(t, press - 1, 0.8);
  const button = $('#over').shadowRoot?.querySelector('.link')?.getBoundingClientRect();
  show($('#cursor'), button && t < BREATHE + 0.15 ? clamp((t - press + 1) * 5) : 0);
  if (!button) return;
  const down = 1 - Math.min(1, Math.abs(t - press) / 0.12);
  $('#cursor').style.transform = `translate(${mix(1500, button.x + button.width * 0.6, come)}px, ${mix(1080, button.y + button.height * 0.5, come)}px) scale(${1 - down * 0.16})`;
  $('#over').shadowRoot.querySelector('.link').style.transform = `scale(${1 - down * 0.06})`;
};

const dial = (t) => {
  const come = at(t, PAGE + 0.35, 0.5, out);
  show($('#dial'), come * (1 - at(t, UP - 0.25, 0.25)));
  $('#dial').style.transform = `translateY(${(1 - come) * 40}px)`;
  let level = 1;
  for (const [when] of STEPS) level -= at(t, when - 0.12, 0.34) / STEPS.length;
  const last = STEPS.findLast((s) => t > s[0] - 0.1);
  $('#dial .fill').style.width = `${level * 100}%`;
  $('#dial .knob').style.left = `${level * 100}%`;
  $('#dial .now').textContent = last?.[1] ?? '';
  const fresh = last ? at(t, last[0] - 0.1, 0.16, out) : 0;
  $('#dial .now').style.opacity = fresh;
  $('#dial .now').style.transform = `translateY(${(1 - fresh) * 14}px)`;
};

window.seek = async (seconds) => {
  const t = FEED + seconds;
  for (const scene of [words, face, breath, page, cursor, desk, dial]) scene(t);
  await film(t);
};
window.DURATION = DURATION;
seek(Number(new URLSearchParams(location.search).get('t')) || 0);
if (new URLSearchParams(location.search).has('play')) {
  const start = performance.now();
  const loop = () => seek(((performance.now() - start) / 1000) % DURATION).then(() => requestAnimationFrame(loop));
  loop();
}
