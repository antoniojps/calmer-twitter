const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const LOGOS = [['x', 'Keep the X'], ['bird', 'The bird'], ['xhale', 'Xhale’s X'], ['none', 'Nothing']];
const LOOKS = [['ask', 'Ask me'], ...Xhale.LOOKS.map((m) => [m, `${m} min`]), [0, 'No timer']];
const BREATHERS = [['offer', 'Offer a breather'], ['auto', 'Start one'], ['off', 'No breather']];
const LIMITS = [[0, 'Never'], [15, '15 min'], [30, '30 min'], [60, '1 hour'], [120, '2 hours']];

const DAYS = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']];

const LOUD = { ...Xhale.DEFAULTS, on: false };
const steps = $$('section[data-step]');
const drawMock = Xhale.createMock($('#mock'));

let settings;
let step = 0;
let editing = false; // true once setup has been done before: tabs instead of steps

/** A time from the settings, as today's timestamp. */
const today = (time) => new Date().setHours(...time.split(':'), 0, 0);

const pick = (type, name, value, label) =>
  `<label class="pick"><input type="${type}" name="${name}" value="${value}">${label}</label>`;

for (const el of $$('.face')) el.innerHTML = `<svg viewBox="0 0 24 24">${Xhale.face(null)}</svg>`;
$('#calm').innerHTML = Xhale.breathingX();
$('.logos').innerHTML = LOGOS.map(([id, name]) => pick('radio', 'logo', id, `${Xhale.logoMark(id)}<b>${name}</b>`)).join('');
$('.levels').innerHTML = Xhale.PRESETS.map((p) => pick('radio', 'level', p.id, `<b>${p.name}</b><small>${p.note}</small>`)).join('');
$('#look').innerHTML = LOOKS.map(([v, name]) => pick('radio', 'look', v, name)).join('');
$('#breathe').innerHTML = BREATHERS.map(([v, name]) => pick('radio', 'breathe', v, name)).join('');
$('#limit').innerHTML = LIMITS.map(([m, name]) => pick('radio', 'limit', m, name)).join('');
const TIMES = Array.from({ length: 48 }, (_, i) => `${String(i >> 1).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);
for (const el of $$('[name="time"]')) el.innerHTML = TIMES.map((t) => `<option value="${t}">${Xhale.clock(today(t))}</option>`).join('');
$('#days').innerHTML = DAYS.map(([d, name]) => `<label class="pick"><input type="checkbox" name="day" value="${d}" aria-label="${name}">${name[0]}</label>`).join('');
$('.dots').innerHTML = steps.slice(1, -1).map(() => '<li></li>').join('');
for (const group of Xhale.GROUPS) {
  $(`[data-group="${group.id}"]`).innerHTML = group.items
    .map((i) =>
      group.id === 'menu'
        ? pick('checkbox', 'hide', i.id, i.name)
        : `<label class="row"><span><b>${i.name}</b>${i.note ? `<small>${i.note}</small>` : ''}</span><input type="checkbox" class="switch" name="hide" value="${i.id}"></label>`,
    )
    .join('');
}

const scheduleText = ({ on, from, to, days, junk }) => {
  if (!on) return '';
  if (!days.length) return 'You picked no days, so it is off for now.';
  const weekdays = days.length === 5 && !days.includes(0) && !days.includes(6);
  const when = days.length === 7 ? 'every day' : weekdays ? 'on weekdays' : 'on the days you picked';
  return `Xhale is on from ${Xhale.clock(today(from))} to ${Xhale.clock(today(to))}, ${when}.${junk ? ' The junk stays gone at any hour.' : ''}`;
};

const fill = () => {
  for (const el of $$('input')) {
    if (el.name === 'hide') el.checked = settings.hide[el.value];
    else if (el.name === 'logo') el.checked = el.value === settings.logo;
    else if (el.name === 'level') el.checked = el.value === Xhale.presetOf(settings);
    else if (el.name === 'look') el.checked = el.value === String(settings.look);
    else if (el.name === 'breathe') el.checked = el.value === settings.breathe;
    else if (el.name === 'limit') el.checked = Number(el.value) === settings.limit;
    else if (el.name === 'schedule') el.checked = settings.schedule[el.value];
    else if (el.name === 'day') el.checked = settings.schedule.days.includes(Number(el.value));
    else el.checked = settings[el.name];
  }
  for (const el of $$('[name="time"]')) el.value = settings.schedule[el.dataset.key];
  $('#hours').inert = !settings.schedule.on;
  $('#up').inert = !settings.look && !settings.limit; // no time to be up
  $('#tab-icon').hidden = !Xhale.LOGOS[settings.logo];
  $('#when').textContent = scheduleText(settings.schedule);
};

/** The boxes to type in, except the one being typed in. */
const fillText = () => {
  for (const el of $$('textarea')) if (el !== document.activeElement) el.value = settings[el.name].join(', ');
};

/** The card over the picture. `changed` is the setting that was just touched. */
const cardFor = ({ look, breathe }, changed) => {
  if (changed === 'breathe') return breathe === 'auto' ? ['breathe'] : ['up', Number(look) || 5, breathe === 'offer' && 'offer'];
  return look ? (look === 'ask' ? ['ask'] : ['pill', look * 60]) : [];
};

const draw = (changed) => {
  const id = steps[step].dataset.step;
  Xhale.drawCard($('#over'), ...(id === 'look' ? cardFor(settings, changed) : []));
  if (id === 'hello') return drawMock(LOUD);
  const now = { ...settings, on: true };
  // This step is about the rest of the day, so that is what it shows.
  const after = id === 'hours' && settings.schedule.on;
  $('#caption').textContent = after ? 'Outside your hours' : '';
  drawMock(after ? Xhale.scheduled(now, { on: false }) : now);
};

/** Brings the preview forward for a moment, so a change is easy to see. */
let wakeTimer;
const wake = (ms = 2200) => {
  clearTimeout(wakeTimer);
  $('.stage').classList.add('awake');
  wakeTimer = setTimeout(() => $('.stage').classList.remove('awake'), ms);
};

let saveTimer = null;
const save = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    saveTimer = null;
    try {
      await Xhale.save(settings);
      $('#saved').textContent = editing ? 'Saved' : '';
    } catch {
      $('#saved').textContent = 'Could not save. Try fewer muted words.';
    }
  }, 250);
};

const go = (to) => {
  step = Math.max(0, Math.min(steps.length - 1, to));
  const id = steps[step].dataset.step;
  steps.forEach((s, i) => s.classList.toggle('now', i === step));
  steps[step].scrollTop = 0;
  $('.dots').hidden = editing || id === 'hello' || id === 'done';
  $$('.dots li').forEach((dot, i) => dot.classList.toggle('past', i < step));
  $('#back').hidden = editing || step === 0;
  $('#skip').hidden = id !== 'hello';
  $('#next').hidden = editing;
  $('#next').textContent = { hello: 'Start', logo: 'Finish', done: 'Open X' }[id] ?? 'Next';
  for (const tab of $$('.tabs button')) tab.toggleAttribute('aria-current', tab.dataset.to === id);
  draw();
  if (id === 'look' || (id === 'hours' && settings.schedule.on)) wake(); // the page changes here
};

const finish = async () => {
  settings.setupDone = true;
  clearTimeout(saveTimer);
  saveTimer = null;
  await Xhale.save(settings);
};

document.addEventListener('input', ({ target: el }) => {
  if (el.name === 'hide') settings.hide[el.value] = el.checked;
  else if (el.name === 'level') settings.hide = Xhale.hideMap(Xhale.PRESETS.find((p) => p.id === el.value).hide);
  else if (el.name === 'logo') settings.logo = el.value;
  else if (el.name === 'look') settings.look = el.value === 'ask' ? 'ask' : Number(el.value);
  else if (el.name === 'breathe') settings.breathe = el.value;
  else if (el.name === 'limit') settings.limit = Number(el.value);
  else if (el.name === 'words') settings.words = Xhale.parseWords(el.value);
  else if (el.name === 'keep') settings.keep = Xhale.parseHandles(el.value);
  else if (el.name === 'schedule') settings.schedule[el.value] = el.checked;
  else if (el.name === 'day') settings.schedule.days = DAYS.map(([d]) => d).filter((d) => $(`[name="day"][value="${d}"]`).checked);
  else if (el.name === 'time') settings.schedule[el.dataset.key] = el.value;
  else settings[el.name] = el.checked;
  // New hours start clean, without an old "off for today".
  if (['schedule', 'day', 'time'].includes(el.name)) Xhale.setHand(null);
  fill();
  draw(el.name);
  if (!['words', 'keep'].includes(el.name)) wake(el.name === 'breathe' && el.value === 'auto' ? 1000 * (Xhale.BREATH.ready + Xhale.BREATH.inn + Xhale.BREATH.out) : undefined);
  save();
});

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = steps[step].dataset.step;
  if (id === 'done') return void (location.href = 'https://x.com/home');
  if (id === 'logo') await finish();
  go(step + 1);
});
// Reaching for a button already shuts it up.
$('footer').onpointerover = (e) => $('#loud').classList.toggle('quiet', Boolean(e.target.closest('button')));
$('footer').onpointerleave = () => $('#loud').classList.remove('quiet');
$('#back').onclick = () => go(step - 1);
$('#skip').onclick = async () => {
  await finish();
  go(steps.length - 1);
};

/** The same text for the same settings, whatever order the browser gives them back in. */
const keyOf = (v) => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x));

// The popup and "Always show" on X can change things while this page is open. Take those in, so saving here does not undo them.
Xhale.onChange((s) => {
  if (!settings || keyOf(s) === keyOf(settings)) return;
  if (saveTimer) return void (settings.keep = s.keep); // a choice made here is about to be saved
  settings = s;
  fill();
  fillText();
  draw();
});

Xhale.load().then((s) => {
  settings = s;
  editing = s.setupDone;
  fillText();
  $('#keep').hidden = !editing; // nobody to pick yet in setup
  fill();
  if (editing) {
    document.body.classList.add('settings');
    $('.tabs').hidden = false;
    $('.tabs').innerHTML = steps.filter((x) => x.dataset.tab).map((x) => `<button type="button" data-to="${x.dataset.step}">${x.dataset.tab}</button>`).join('');
    $('.tabs').onclick = (e) => e.target.dataset.to && go(steps.findIndex((x) => x.dataset.step === e.target.dataset.to));
  }
  go(editing ? 1 : 0);
});
