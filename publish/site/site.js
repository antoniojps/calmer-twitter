// The things to play with on the page. The card, the countdown and the little X are the extension's own (app/).
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

$('.finale .calm').innerHTML = Xhale.breathingX();
for (const el of $$('.face')) el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${Xhale.face(null)}</svg>`;

// One minute of it, as in the extension. It starts once it is in view.
const { inn, out, times } = Xhale.BREATH;
const minute = $('.breathe .calm');
const breatheAlong = () => {
  minute.classList.remove('done');
  minute.style.setProperty('--times', times);
  minute.innerHTML = `${Xhale.breathingX()}<span>Breathe in</span><span>Breathe out</span>`;
  $('.x', minute).style.setProperty('--times', times);
  setTimeout(() => {
    minute.classList.add('done');
    $('span', minute).textContent = 'You missed nothing.';
  }, (inn + out) * times * 1000);
};
$('.again').onclick = breatheAlong;
new IntersectionObserver(([entry], watch) => {
  if (!entry.isIntersecting) return;
  watch.disconnect();
  breatheAlong();
}, { threshold: 0.4 }).observe(minute);

// X is a lot. Then: shh.
setTimeout(() => $('.pitch .face').classList.add('quiet'), 1600);

const film = $('.film video');
const play = $('.film button');
film.controls = play.hidden = false;
play.onclick = () => {
  play.hidden = film.controls = true;
  film.play();
  film.focus({ preventScroll: true });
};

// The page links to Chrome. In Firefox it links there instead, or says that it is not out yet.
const { firefox } = document.body.dataset;
const inFirefox = /Firefox/.test(navigator.userAgent);
$('.soon').hidden = inFirefox || Boolean(firefox);
for (const el of inFirefox ? $$('.get:not(.write *)') : []) {
  el.textContent = firefox ? 'Add to Firefox' : 'Coming soon to Firefox';
  if (firefox) el.href = firefox;
  else el.removeAttribute('href');
}

/** Shows the little X with one of the extension's own levels, or as it is. */
const show = (draw, level) => {
  const preset = Xhale.PRESETS.find((p) => p.id === level);
  draw({ ...Xhale.DEFAULTS, notes: false, logo: preset ? 'xhale' : 'none', hide: Xhale.hideMap(preset?.hide ?? []) });
};

// Turn it down. The slider goes from the quietest level, on the left, to X as it is.
const feed = Xhale.createMock($('#feed .mock'));
const LEVELS = [...Xhale.PRESETS].reverse().concat({ name: 'X as it is', note: 'Ads, Grok, trends, bait. All of it.' });
const slider = $('.down input');
let level;
const setLevel = () => {
  slider.style.setProperty('--level', slider.value / 4);
  const next = LEVELS[Math.round(slider.value)];
  if (next === level) return;
  level = next;
  $('.level b').textContent = level.name;
  $('.level span').textContent = level.note;
  slider.setAttribute('aria-valuetext', level.name);
  show(feed, level.id);
};
let touched = false;
slider.oninput = slider.onpointerdown = () => {
  touched = true;
  slider.step = 1;
  setLevel();
};
setLevel();
// Once it is in view it goes down by itself, so nobody has to find the slider to get the point.
new IntersectionObserver(([entry], watch) => {
  if (!entry.isIntersecting) return;
  watch.disconnect();
  const start = performance.now() + 1000;
  const tick = (now) => {
    if (touched) return;
    const t = Math.max(0, Math.min(1, (now - start) / 2200));
    slider.step = t < 1 ? 'any' : 1;
    slider.value = 4 - 2 * t * t * (3 - 2 * t);
    setLevel();
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}, { threshold: 0.35 }).observe($('#feed'));

// Say how long
const over = $('#look .over');
const gone = $('#look .closed');
const RUN = 5000; // how long a look takes here, whatever was picked
let spent = 0;
show(Xhale.createMock($('#look .mock')), 'calm');
const card = (kind, ...values) => Xhale.drawCard(over, kind, ...values);
const focusFirst = () => over.shadowRoot.querySelector('button')?.focus({ preventScroll: true });
const run = (minutes) => {
  const start = performance.now();
  let last;
  const tick = (now) => {
    const left = Math.ceil(minutes * 60 * (1 - (now - start) / RUN));
    if (left <= 0) {
      spent += minutes;
      card('up', spent, 'offer');
      return focusFirst();
    }
    if (left !== last) card('pill', (last = left));
    requestAnimationFrame(tick);
  };
  tick(start);
};
let breathing;
const breathe = () => {
  card('breathe');
  over.shadowRoot.querySelector('.calm').focus({ preventScroll: true });
  breathing = setTimeout(() => (card('up', spent, 'done'), focusFirst()), Xhale.BREATH.total * 1000);
};
const finish = (text) => {
  card(null);
  $('p', gone).textContent = text;
  gone.hidden = false;
  $('button', gone).focus({ preventScroll: true });
};
const root = card('ask');
root.addEventListener('click', (e) => {
  const id = e.target.closest('button')?.dataset.do;
  if (!id) return;
  if (id === 'leave') finish('Tab closed. Back to it.');
  else if (id === 'write') $('.write textarea').focus();
  else if (id === 'breathe') breathe();
  else if (id === 'stop') (clearTimeout(breathing), card('up', spent, 'offer'), focusFirst());
  else if (id === 'stay') finish('Fair enough. No timer.');
  else run(id === 'more' ? Xhale.MORE : Number(id.split('-')[1]));
});
$('button', gone).onclick = () => {
  spent = 0;
  gone.hidden = true;
  card('ask');
  focusFirst();
};

// Just write
$('.write textarea').oninput = ({ target: { value } }) => {
  const post = $('.write .get');
  if (value.trim()) post.href = `https://x.com/intent/post?text=${encodeURIComponent(value)}`;
  else post.removeAttribute('href');
};
$('.write form').onsubmit = (e) => e.preventDefault();

// Nine to six
const hours = $('.hours');
const range = $('.hours input');
const setTime = () => {
  const half = Number(range.value);
  const time = `${half >> 1}:${half % 2 ? '30' : '00'}`;
  const on = half >= 18 && half < 36;
  const text = on ? 'Xhale is on' : 'X is back, minus the ads';
  $('.clock b').textContent = time;
  $('.clock p').textContent = text;
  range.setAttribute('aria-valuetext', `${time}, ${text}`);
  hours.classList.toggle('night', !on);
  $('.clock .face').classList.toggle('quiet', on);
};
range.oninput = setTime;
setTime();
