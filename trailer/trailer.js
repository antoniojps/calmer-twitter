// The whole trailer as one function of time: seek(seconds) draws that exact frame.
const $ = (s) => document.querySelector(s);
const clamp = (v) => Math.max(0, Math.min(1, v));
const out = (v) => 1 - (1 - v) ** 4;
const inOut = (v) => (v < 0.5 ? 8 * v ** 4 : 1 - (-2 * v + 2) ** 4 / 2);
const spring = (v) => (v <= 0 ? 0 : v >= 1 ? 1 : 1 - 2 ** (-9 * v) * Math.cos(v * 15));
const at = (t, from, length, ease = inOut) => ease(clamp((t - from) / length));
const mix = (a, b, v) => a + (b - a) * v;

const BRAND = 'Xhale';

// Keep these in step with sound.py.
const START = 0.4; // the video begins here, right before the terminal pulls away. The times below count from 0
const DURATION = 33.8 - START;
const AWAY = 0.95; // back from the terminal
const FLIP = 2.2; // it turns around, and X is on the other side
const PRESS = 3.5; // the click on X
const FEED = 3.8; // the feed takes over
const SHOUT = 7.7; // X is a lot
const HUSH = 10.2; // the finger goes up
const NAME = 12.0; // introducing
const PAGE = 14.6; // the page comes in, asking how long
const PICK = 16.4; // 2 minutes
const UP = 22.2; // time is up
const LEFT = 23.9; // back to the terminal
const DONE = LEFT + 0.85; // Claude is done
const ASK = LEFT + 1.5; // and gets something else to do
const DAY = 26.3; // nine to six
const NIGHT = 28.5; // after six
const END = 30.4;

const BEAT = 60 / 131; // of the busy song
const beat = (n) => 16.45 + n * BEAT;

// [when, what the label says, which parts go]
const STEPS = [
  [beat(3), 'Ads', ['ads', 'premium']],
  [beat(4), 'Grok', ['grok']],
  [beat(5), 'Bait and AI posts', ['bait', 'ai']],
  [beat(6), 'News and trends', ['news', 'trends', 'suggestions', 'footer', 'chatButton']],
  [beat(7), 'Menu clutter', ['navFollow', 'navCalls', 'navStudio', 'navArticles']],
  [beat(8), 'Numbers', ['counts', 'views', 'badges']],
];
// [from, to, text, class, font size, top, options]. "word" brings the words in one after another.
const WORDS = [
  [SHOUT, HUSH, 'X is\na lot.', '', 270, 300, { left: 110, cut: true }],
  [HUSH + 0.12, NAME - 0.1, 'Shh.', '', 270, 410, { left: 110 }],
  [NAME + 0.55, PAGE - 0.3, 'Introducing', 'mid', 40, 600, { soft: true }],
  [NAME + 0.65, PAGE - 0.3, BRAND, 'mid', 190, 660, {}],
  [NAME + 1.1, PAGE - 0.3, 'X, for ADHD brains.', 'mid', 56, 880, { soft: true }],
  [PAGE + 0.2, PICK + 0.3, 'Say how\nlong.', '', 130, 410, { left: 96 }],
  [PICK + 0.55, UP - 0.75, 'Turn it\ndown.', '', 130, 300, { left: 96 }],
  [UP + 0.1, LEFT, 'Time’s\nup.', '', 130, 410, { left: 96, cut: true }],
  [DAY + 0.2, NIGHT - 0.05, 'Quiet from\nnine to six.', '', 118, 330, { left: 96 }],
  [NIGHT + 0.2, END - 0.15, 'After six,\njust no ads.', 'white', 118, 330, { left: 96 }],
  [END + 0.75, 99, BRAND, 'mid white', 170, 560, {}],
  [END + 1.15, 99, 'Scroll a little. Not all day.', 'mid dim', 50, 755, { soft: true, white: 3 }],
  [END + 1.6, 99, 'For Chrome', 'pill', 36, 870, { soft: true }],
];
const ALWAYS = Xhale.PRESETS[0].hide; // the junk

Xhale.createMock($('#mock'))({ ...Xhale.DEFAULTS, on: true, logo: 'x', hide: Xhale.hideMap([]) });
$('#mock .following').classList.remove('active');
for (const n of document.querySelectorAll('#mock [data-note]')) n.style.display = 'none';
$('#mock').insertAdjacentHTML('beforeend', '<div id="over" inside></div>');
$('#face').innerHTML = Xhale.face(null);
$('#words').innerHTML = WORDS.map(([, , text, look, size, top, o]) => {
  let n = 0;
  const words = text.replace(/[^\s]+/g, (w) => `<span${o.white <= n++ ? ' style="color:#fff"' : ''}>${w}</span>`);
  return `<p class="${look}" style="font-size:${size}px;top:${top}px;${o.left ? `left:${o.left}px;` : ''}${o.soft ? 'letter-spacing:-.03em;font-weight:600;' : ''}">${words}</p>`;
}).join('');

// The posts that go around him, twice: once for when they are behind him, once for in front.
const posts = [...document.querySelectorAll('#mock main > .fold:not(.note)')].map((el) => el.outerHTML);
const RINGS = [430, 760]; // how high each ring is, in the middle
const rings = [...document.querySelectorAll('.ring')];
for (const el of rings) el.innerHTML = RINGS.map((_, r) => posts.map((_, i) => `<div class="mock card">${posts[(i * 3 + r * 2) % posts.length]}</div>`).join('')).join('');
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
const badges = [...document.querySelectorAll('#mock sup')].filter((el) => el.textContent.trim());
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
      const v = o.cut && !o.word ? 1 : at(t, from + k * (o.word ?? 0.06), 0.5, out);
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
  $('#racing').style.opacity = at(t, FEED + 0.1, 0.3);

  const come = at(t, FEED, 0.8, out);
  const speed = (turns(u + 0.004) - turns(u)) / 0.004 / (SHOUT - FEED); // turns a second
  $('#speed feGaussianBlur').setAttribute('stdDeviation', `${Math.min(34, Math.max(0, speed - 0.35) * 17)} 0`);
  for (const el of rings) el.style.filter = speed > 0.4 ? 'url(#speed)' : '';
  RINGS.forEach((middle, r) => {
    posts.forEach((_, i) => {
      const angle = 2 * Math.PI * ((i + r * 0.5) / posts.length + turns(u) * (r ? 1 : 0.86));
      const near = Math.cos(angle); // 1 in front of him, -1 behind
      const x = 960 + Math.sin(angle) * mix(2100, 840, come);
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
  // A whole screen of sky that shrinks into the icon, then the icon again at the end.
  const small = at(t, NAME, 0.8);
  const again = t >= END;
  const leave = again ? 0 : at(t, PAGE - 0.35, 0.3);
  const pop = at(t, END + 0.3, 0.9, spring);
  const on = t >= SHOUT && (t < PAGE || t > END + 0.3);
  const size = again ? 280 * pop : mix(0, 300, small);
  const box = again
    ? { x: 960 - size / 2, y: 390 - size / 2, w: size, h: size, r: size * 0.23 }
    : { x: mix(0, 810, small), y: mix(0, 250, small), w: mix(1920, 300, small), h: mix(1080, 300, small), r: 69 * small };
  show($('#tile'), on ? 1 - leave : 0);
  show($('#face'), on ? 1 - leave : 0);
  if (!on) return;
  Object.assign($('#tile').style, { left: `${box.x}px`, top: `${box.y - 30 * leave}px`, width: `${box.w}px`, height: `${box.h}px`, borderRadius: `${box.r}px` });

  const loud = t < HUSH;
  const flap = loud ? voice(t) : 0;
  const hit = t >= HUSH && t < HUSH + 1 ? Math.exp(-(t - HUSH) * 7) * Math.sin((t - HUSH) * 34) : 0;
  const shake = loud ? [Math.sin(t * 71) * 9 * flap, Math.sin(t * 57 + 1) * 9 * flap] : [0, 0];
  const grow = loud ? 1 + flap * 0.05 : 1 + hit * 0.05;
  const s = again ? size * 0.92 : mix(980 * grow, 276, small);
  const cx = again ? 960 : mix(1340, 960, small) + shake[0] * (1 - small);
  const cy = again ? 390 : mix(540, 400, small) - 30 * leave + shake[1] * (1 - small);
  $('#face').style.transform = `translate(${cx - s / 2}px, ${cy - s / 2}px) scale(${s / 1000})`;

  const set = (name, transform, opacity) => {
    const el = $(`#face .${name}`);
    el.setAttribute('transform', transform);
    el.style.opacity = opacity;
  };
  const around = (x, y, sx, sy) => `translate(${x} ${y}) scale(${sx} ${sy}) translate(${-x} ${-y})`;
  set('wide', around(512, 405, 1, 1 + flap * 0.12), Number(loud));
  set('mouth', around(512, 503, 0.85 + flap * 0.15, 0.35 + flap * 0.65), Number(loud));
  set('shut', '', Number(!loud));
  // The hand comes up from below, a little tilted, and taps the lips. Later it taps once more.
  const fly = at(t, HUSH - 0.3, 0.3, (v) => v ** 2);
  const tap = Math.exp(-(((t - (again ? END + 2.3 : HUSH + 1.1)) / 0.09) ** 2));
  set('hush', `translate(0 ${(1 - fly) * 730 - hit * 34 + tap * 24}) rotate(${(1 - fly) * 28 + hit * 3} 512 980)`, Number(fly > 0));
  $('#face .hush circle').style.opacity = Number(fly === 1); // its dark edge only belongs on the X
};

const page = (t) => {
  const again = t >= LEFT;
  const start = again ? DAY + 0.1 : PAGE;
  const enter = at(t, start, 0.8, out);
  const leave = at(t, END - 0.1, 0.5);
  show($('#mock'), (t >= PAGE - 0.1 && t < LEFT) || (t >= DAY && t < END + 0.5) ? enter * (1 - leave) : 0);
  $('#mock').style.transform = `translateY(${(1 - enter) * 300 + leave * 200}px) scale(${1 + 0.02 * clamp((t - start) / 9)})`;

  // Parts of the page leaving, and all but the junk coming back after six.
  for (const p of parts) {
    const back = ALWAYS.includes(p.id) ? 0 : at(t, NIGHT + p.delay, p.fold ? 0.7 : 0.4);
    const v = at(t, p.when + p.delay, p.fold ? 0.6 : 0.4) * (1 - back);
    p.el.style.opacity = clamp(1 - v * 1.6);
    if (p.fold) p.el.style.gridTemplateRows = `${1 - v}fr`;
    else if (p.id !== 'forYou' && p.id !== 'grok' && p.id !== 'chatButton') p.el.style.maxWidth = v ? `${p.width * (1 - v)}px` : '';
  }
  badges.forEach((el, i) => (el.textContent = Math.min(99, Math.floor([9, 3][i] + (t - PAGE) * [6, 3.5][i]))));

  // The feed cannot sit still while it is loud.
  const calm = at(t, STEPS[0][0] - 0.1, 3);
  $('#mock').style.setProperty('--y', `${(-70 - 60 * Math.sin((t - PAGE) * 2.6)) * (1 - calm)}px`);

  // Over it: the question, the countdown, and the end of it.
  const left = Math.round(120 * (1 - clamp((t - PICK) / (UP - 0.1 - PICK))));
  const [kind, value] = t < PICK + 0.12 ? ['ask'] : t < UP ? ['pill', left] : t < LEFT ? ['up', 2] : [];
  if (drawn !== `${kind} ${value}`) Xhale.drawCard($('#over'), kind, value);
  drawn = `${kind} ${value}`;
};
let drawn = '';

/** The mouse goes to the main button of the card and presses it. */
// What the terminal says. The last line is the one that keeps moving.
const LOG = [
  '<b>●</b> The session ends too early. Fixing it now.',
  '<b class="ok">●</b> <strong>Read</strong>(src/login.js)\n  <em>⎿  Read 84 lines</em>',
  '<b class="ok">●</b> <strong>Update</strong>(src/login.js)\n  <em>⎿  Added 3 lines, removed 1 line</em>',
];
$('#term .log').innerHTML = `<p class="you"><em>❯</em> fix the login bug</p>${LOG.map((line) => `<p>${line}</p>`).join('')}<p class="busy"></p>`;
$('#say').innerHTML = 'Just gonna scroll for a sec.'.replace(/[^\s]+/g, (w) => `<span>${w}</span>`);
$('#app div').innerHTML = Xhale.logoMark('x');
const NEXT = 'now add the tests';
$('#term .log').insertAdjacentHTML('beforeend', '<p class="done"><b class="ok">●</b> Done. What’s next?</p><p class="busy"><b>✻</b> <em>Worked for 1m 59s</em></p>');
const desk = (t) => {
  const back = t >= LEFT && t < DAY + 0.5;
  show($('#desk'), t < FEED || back ? 1 : 0);
  $('#desk').style.clipPath = back ? `inset(0 0 ${at(t, DAY - 0.1, 0.55) * 100}% 0)` : '';
  if (t >= FEED && !back) return;
  $('#say').style.display = back ? 'none' : '';

  // Nothing but the terminal, then quickly away from it. It turns around into X, and turns back when X is closed.
  const near = back ? at(t, LEFT + 0.25, 0.45) : 1 - at(t, AWAY, 0.7);
  const turn = back ? 1 - at(t, LEFT - 0.12, 0.45) : at(t, FLIP, 0.75);
  const high = mix(690, 480, turn);
  const middle = mix(628, 540, near);
  const turned = (side) => `perspective(2200px) rotateZ(${Math.sin(turn * Math.PI) * -7}deg) rotateY(${turn * 180 - side}deg)`;
  // At the end it comes even closer, up to what Claude says.
  const push = back ? at(t, DONE - 0.1, 0.65) : 0;
  const closer = 1 + 0.9 * push;
  $('#term').style.visibility = turn < 0.5 ? '' : 'hidden';
  $('#term').style.transform = `translate(${960 * (closer - 1)}px, ${middle - 540 + 219 * (1 - push - closer)}px) ${turned(0)} scale(${mix(high / 1080, 1, near) * closer})`;
  $('#term').style.borderRadius = `${50 * (1 - near)}px`;

  const [you, ...lines] = $('#term .log').children;
  const [busy, done, worked] = lines.slice(LOG.length);
  const finished = back && t >= DONE;
  for (const el of [you, ...lines.slice(0, LOG.length)]) el.style.opacity = back ? 1 - 0.6 * at(t, DONE, 0.4) : 1;
  busy.style.display = !finished ? '' : 'none';
  done.style.display = worked.style.display = finished ? '' : 'none';
  const doing = 'Fixing the login bug…';
  const lit = Math.floor(t * 16) % (doing.length + 8);
  const letters = [...doing].map((c, i) => `<s${Math.abs(i - lit) < 2 ? ' class="lit"' : ''}>${c}</s>`).join('');
  const status = back ? '1m 58s · ↓ 6.2k' : `${Math.floor(9 + t)}s · ↓ ${(0.4 + t * 0.31).toFixed(1)}k`;
  busy.innerHTML = `<b>${'·✢✳✶✻✽✻✶✳✢'[Math.floor(t * 9) % 10]}</b> ${letters} <em>(${status} tokens · esc to interrupt)</em>`;
  const next = back ? NEXT.slice(0, Math.floor(clamp((t - ASK) / 0.6) * NEXT.length)) : '';
  $('#term .ask span').textContent = next;
  $('#term .ask u').style.opacity = next || t % 1 < 0.5 ? 1 : 0;
  // The click, and X opens until it fills the screen.
  const open = back ? 0 : at(t, PRESS + 0.06, FEED - PRESS - 0.08, (v) => v ** 3);
  const down = back ? 0 : 1 - Math.min(1, Math.abs(t - PRESS) / 0.1);
  $('#app').style.visibility = turn < 0.5 ? 'hidden' : '';
  $('#app').style.transform = `translateY(${middle - 540}px) ${turned(180)} scale(${(high / 400) * (1 - down * 0.09) * (1 + open * 6)})`;
  $('#app').style.borderRadius = `${mix(96, 16, open)}px`;
  $('#app div').style.opacity = 1 - clamp(open * 3);
  if (back) return;

  [...$('#say').children].forEach((w, i) => {
    const v = at(t, AWAY + 0.46 + i * 0.06, 0.4, out);
    w.style.opacity = v;
    w.style.transform = `translateY(${(1 - v) * 0.35}em)`;
  });
  const go = at(t, FLIP + 0.3, PRESS - FLIP - 0.4);
  show($('#cursor'), clamp((t - FLIP - 0.15) * 8) * (1 - clamp(open * 8)));
  $('#cursor').style.transform = `translate(${mix(1560, 985, go)}px, ${mix(960, 655, go) - Math.sin(go * Math.PI) * 50}px) scale(${1.3 - down * 0.25})`;
};

const cursor = (t) => {
  $('#cursor').style.zIndex = t < FEED ? 2 : '';
  if (t < FEED) return;
  const press = t < UP ? PICK : LEFT - 0.15;
  const come = at(t, press - 1, 0.8);
  const button = $('#over').shadowRoot?.querySelector('.main')?.getBoundingClientRect();
  show($('#cursor'), button ? clamp((t - press + 1) * 5) : 0);
  if (!button) return;
  const down = 1 - Math.min(1, Math.abs(t - press) / 0.12);
  $('#cursor').style.transform = `translate(${mix(1500, button.x + button.width * 0.6, come)}px, ${mix(1080, button.y + button.height * 0.5, come)}px) scale(${1 - down * 0.16})`;
  $('#over').shadowRoot.querySelector('.main').style.transform = `scale(${1 - down * 0.06})`;
};

const dial = (t) => {
  const come = at(t, PICK + 0.6, 0.5, out);
  show($('#dial'), come * (1 - at(t, UP - 0.75, 0.25)));
  $('#dial').style.transform = `translateY(${(1 - come) * 40}px)`;
  let level = 1;
  for (const [when] of STEPS) level -= at(t, when - 0.12, 0.45) / STEPS.length;
  const last = STEPS.findLast((s) => t > s[0] - 0.1);
  $('#dial .fill').style.width = `${level * 100}%`;
  $('#dial .knob').style.left = `${level * 100}%`;
  $('#dial .now').textContent = last?.[1] ?? '';
  const fresh = last ? at(t, last[0] - 0.1, 0.25, out) : 0;
  $('#dial .now').style.opacity = fresh;
  $('#dial .now').style.transform = `translateY(${(1 - fresh) * 14}px)`;
};

const hours = (t) => {
  const wipe = (el, v) => {
    show(el, v > 0 ? 1 : 0);
    el.style.clipPath = `inset(${(1 - v) * 100}% 0 0 0)`;
  };
  wipe($('#day'), t >= DAY - 0.2 && t < NIGHT + 1 ? 1 : 0); // the dark lifts off it
  wipe($('#night'), at(t, NIGHT - 0.15, 0.6));
  const come = at(t, DAY + 0.3, 0.5, out);
  const day = at(t, DAY + 0.7, NIGHT - DAY - 0.8);
  show($('#clock'), come * (1 - at(t, END - 0.15, 0.22)));
  $('#clock').style.transform = `translateY(${(1 - come) * 40}px)`;
  $('#clock').style.color = t > NIGHT + 0.12 ? '#fff' : '#0c0c10';
  $('#clock b').textContent = time(9 * 60 + Math.floor((day * 9 * 60) / 5) * 5);
  $('#clock i').style.width = `${day * 100}%`;
};

window.seek = async (seconds) => {
  const t = START + seconds;
  for (const scene of [words, face, page, cursor, desk, dial, hours]) scene(t);
  await film(t);
};
window.DURATION = DURATION;
seek(Number(new URLSearchParams(location.search).get('t')) || 0);
if (new URLSearchParams(location.search).has('play')) {
  const start = performance.now();
  const loop = () => seek(((performance.now() - start) / 1000) % DURATION).then(() => requestAnimationFrame(loop));
  loop();
}
