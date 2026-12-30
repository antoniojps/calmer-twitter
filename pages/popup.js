const QUICK = ['ads', 'grok', 'bait', 'forYou', 'counts', 'feed'];
const $ = (id) => document.getElementById(id);

const timeText = (seconds) => {
  const m = Math.floor(seconds / 60);
  if (m < 1) return 'Less than a minute on X today';
  const h = Math.floor(m / 60);
  return `${h ? `${h} h ` : ''}${m % 60} min on X today`;
};

const planText = ({ on, until }) => {
  if (on) return `On until ${Xhale.clock(until)}`;
  if (!until) return 'Off, no days picked';
  const day = Xhale.today(new Date(until)) === Xhale.today() ? '' : `${new Date(until).toLocaleDateString('en', { weekday: 'short' })} `;
  return `Off until ${day}${Xhale.clock(until)}`;
};

(async () => {
  const settings = await Xhale.load();
  const { usage, visit } = await chrome.storage.local.get(['usage', 'visit']);
  $('time').textContent = timeText(usage?.day === Xhale.today() ? usage.seconds : 0);

  $('quick').innerHTML = QUICK.map((id) => {
    const item = Xhale.ITEMS.find((i) => i.id === id);
    return `<label class="row"><span>Hide ${item.name[0].toLowerCase()}${item.name.slice(1)}</span><input type="checkbox" class="switch" value="${id}"${settings.hide[id] ? ' checked' : ''}></label>`;
  }).join('').replace('Hide grok', 'Hide Grok');

  document.querySelector('.logo').innerHTML = Xhale.logoSvg('xhale');

  let state;
  const draw = async () => {
    state = Xhale.scheduleState(settings, await Xhale.loadHand());
    $('on').checked = settings.on;
    document.querySelector('.logo').classList.toggle('on', settings.on && state.on); // it breathes while Xhale works
    $('panel').inert = !settings.on;
    $('plan').hidden = !settings.schedule.on;
    $('when').textContent = planText(state);
    const now = Xhale.scheduled(settings, state);
    const look = Xhale.visitNow(visit);
    $('left').textContent = now.on && Xhale.visitStage(look, now.look) === 'running' ? `${Xhale.countdown(Xhale.visitLeft(look, now.look))} left` : '';
    $('hand').textContent = state.on ? 'Turn off for today' : 'Turn on now';
    // Outside the hours, only show switches that do something.
    for (const el of $('quick').querySelectorAll('input')) el.closest('label').hidden = !state.on && !(settings.schedule.junk && Xhale.isJunk(el.value));
    document.body.hidden = false; // shown once it is right, so no switch slides on opening
  };

  document.addEventListener('change', async ({ target: el }) => {
    if (el === $('on')) settings.on = el.checked;
    else settings.hide[el.value] = el.checked;
    await Xhale.save(settings);
    draw();
  });
  $('hand').onclick = async () => {
    await Xhale.switchByHand(settings, !state.on);
    draw();
  };
  $('write').onclick = async () => {
    await chrome.tabs.create({ url: Xhale.WRITE_URL });
    window.close();
  };
  $('all').onclick = () => {
    chrome.runtime.openOptionsPage();
    window.close();
  };
  draw();
})();
