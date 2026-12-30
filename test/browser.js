// Loads the real extension in Chromium against test/fixture.html served as x.com.
// Needs `npm i` and `npx playwright install chromium`. Pass a folder to save screenshots there.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.resolve(__dirname, '..');
const shots = process.argv[2];

// The checks come in parts that do not need each other, so they run side by side.
const PARTS = ['page', 'video', 'limit', 'time', 'write', 'breathe'];
const part = process.argv[3];
if (!part) {
  const { spawn } = require('child_process');
  for (const name of PARTS)
    spawn(process.execPath, [__filename, shots ?? '', name], { stdio: 'inherit' }).on('exit', (code) => (process.exitCode ||= code));
  return;
}

const fixture = fs.readFileSync(path.join(__dirname, 'fixture.html'), 'utf8');

/** The extension with a breather of one breath instead of six, so nobody has to wait a minute. */
const shortBreather = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'xhale-short-'));
  for (const f of ['manifest.json', 'src', 'pages', 'icons']) fs.cpSync(path.join(root, f), path.join(dir, f), { recursive: true });
  const card = path.join(dir, 'src/card.js');
  const text = fs.readFileSync(card, 'utf8');
  assert.ok(text.includes('times: 6'));
  fs.writeFileSync(card, text.replace('times: 6', 'times: 1'));
  return dir;
};

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'xhale-'));
  const app = part === 'breathe' ? shortBreather() : root;
  const ctx = await chromium.launchPersistentContext(profile, {
    channel: process.env.CHROME_PATH ? undefined : 'chromium',
    executablePath: process.env.CHROME_PATH,
    headless: true,
    viewport: { width: 1440, height: 900 },
    args: [`--disable-extensions-except=${app}`, `--load-extension=${app}`],
  });
  ctx.setDefaultTimeout(8000);
  const errors = [];
  ctx.on('weberror', (e) => errors.push(e.error().message));
  await ctx.route('https://x.com/**', (r) => r.fulfill({ contentType: 'text/html', body: fixture }));

  await ctx.route('https://x.com/clip.webm', (r) => r.fulfill({ contentType: 'video/webm', path: path.join(__dirname, 'clip.webm') }));

  let group = part; // the setup check runs in every part, the rest needs what it picks
  const check = async (name, fn) => {
    if (group !== part) return;
    await fn();
    console.log('ok  ', name);
  };
  // Every part walks through setup, only the first one takes its pictures.
  let first = true;
  const shot = (page, name) => shots && (part === PARTS[0] || !first) && page.screenshot({ path: path.join(shots, `${name}.png`) });
  const visible = (page, sel) => page.locator(sel).first().isVisible();
  const settle = (page) => page.waitForTimeout(500);

  // ---- First run -----------------------------------------------------------
  const setup = ctx.pages().find((p) => p.url().includes('setup.html')) ?? (await ctx.waitForEvent('page', (p) => p.url().includes('setup.html')));
  const id = new URL(setup.url()).host;
  await setup.waitForSelector('section.now');
  const next = () => setup.click('#next').then(() => setup.waitForTimeout(700));
  const stored = () => setup.evaluate(async () => (await chrome.storage.sync.get('settings')).settings);

  /** The logo has to sit inside its tile: a style can throw it out without any error. */
  const faceInTile = (page, tile) => page.$eval(tile, (el) => {
    const t = el.getBoundingClientRect(), x = el.querySelector('g path').getBoundingClientRect();
    return x.width > t.width / 3 && x.left >= t.left && x.top >= t.top && x.right <= t.right && x.bottom <= t.bottom;
  });

  await check('setup opens on install and walks to the end', async () => {
    await setup.waitForTimeout(500);
    await shot(setup, '1-hello');
    assert.equal(await faceInTile(setup, '#loud'), true);
    await next();
    await setup.click('.levels .pick:nth-child(3)');
    await setup.waitForTimeout(800);
    await shot(setup, '3-level-quiet');
    await setup.click('.levels .pick:nth-child(2)');
    await next();
    await setup.waitForTimeout(500);
    await shot(setup, '3a-look');
    assert.equal(await visible(setup, '#over h2'), true, 'the question is in the picture');
    await setup.click('#look .pick:nth-child(3)');
    assert.equal(await setup.textContent('#over .pill span'), '5:00');
    await setup.waitForTimeout(400);
    await shot(setup, '3a-look-5');
    await setup.click('#breathe .pick:nth-child(2)');
    assert.equal(await visible(setup, '#over .x'), true, 'the breather is in the picture');
    await setup.waitForTimeout(400);
    await shot(setup, '3a-look-breathe');
    await setup.click('#breathe .pick:nth-child(3)');
    assert.equal(await setup.locator('#over [data-do="breathe"]').count(), 0);
    await setup.click('#look .pick:nth-child(5)');
    assert.equal(await setup.$eval('#up', (e) => e.inert), true, 'no timer, nothing to be up');
    await setup.click('#look .pick:nth-child(1)');
    await setup.click('#breathe .pick:nth-child(1)');
    assert.equal(await visible(setup, '#over [data-do="breathe"]'), true);
    await next();
    assert.equal(await setup.locator('#over .veil').count(), 0);
    await setup.waitForTimeout(500);
    await shot(setup, '3b-hours');
    const adGone = () => setup.$eval('#mock [data-part="ads"]', (e) => e.classList.contains('gone'));
    assert.equal(await adGone(), true);
    assert.equal(await setup.$eval('#mock [data-part="trends"]', (e) => e.classList.contains('gone')), false, 'X is back');
    await setup.click('[name="schedule"][value="junk"]');
    assert.equal(await adGone(), false);
    await setup.click('[name="schedule"][value="junk"]');
    await setup.selectOption('[data-key="to"]', '17:30');
    await setup.click('#days .pick:nth-child(6)');
    await setup.click('[name="schedule"][value="on"]');
    await setup.waitForTimeout(700);
    await shot(setup, '3c-hours-off');
    assert.equal(await setup.$eval('#mock [data-part="trends"]', (e) => e.classList.contains('gone')), true);
    await setup.click('[name="schedule"][value="on"]');
    await next();
    await setup.waitForTimeout(2600);
    await shot(setup, '4-feed');
    await next();
    await setup.click('[data-group="menu"] .pick:nth-child(3)');
    await setup.waitForTimeout(600);
    await shot(setup, '5-around');
    await next();
    await setup.fill('textarea', 'crypto, @spammer');
    await shot(setup, '6-extras');
    await next();
    assert.equal(await visible(setup, '#tab-icon'), false);
    await setup.click('.logos .pick:nth-child(2)');
    await setup.waitForTimeout(500);
    await shot(setup, '6b-logo');
    await next();
    assert.equal(await visible(setup, '#calm .x'), true, 'it ends on the breathing X');
    await setup.waitForTimeout(shots ? 3500 : 0);
    await shot(setup, '7-done');
    const s = await stored();
    assert.equal(s.setupDone, true);
    assert.equal(s.logo, 'bird');
    assert.equal(s.look, 'ask');
    assert.equal(s.breathe, 'offer');
    assert.deepEqual(s.schedule, { on: true, from: '09:00', to: '17:30', days: [1, 2, 3, 4, 5, 6], junk: true });
    assert.deepEqual(s.words, ['crypto', '@spammer']);
    assert.equal(s.hide.navChat, true);
    assert.equal(s.hide.bait, true);
  });

  first = false;
  group = 'page';
  await check('setup in dark mode and on a narrow window', async () => {
    await setup.emulateMedia({ colorScheme: 'dark' });
    await setup.reload();
    await setup.waitForTimeout(700);
    await shot(setup, '8-settings-dark');
    await setup.emulateMedia({ colorScheme: 'light' });
    await setup.setViewportSize({ width: 600, height: 860 });
    await setup.waitForTimeout(400);
    await shot(setup, '9-narrow');
    assert.ok(await visible(setup, '.tabs'));
    await setup.setViewportSize({ width: 1440, height: 900 });
  });

  // ---- On X ----------------------------------------------------------------
  const x = await ctx.newPage();
  const set = async (patch) => {
    await setup.evaluate(async (p) => {
      const s = await Xhale.load();
      await Xhale.save({ ...s, ...p, hide: { ...s.hide, ...(p.hide || {}) } });
    }, patch);
    await settle(x);
  };
  // The tests must pass at any time of day, so the schedule is only on where it is tested.
  await set({ schedule: { on: false }, look: 0 });
  await x.goto('https://x.com/home');
  await settle(x);
  await shot(x, 'x-home');

  await check('Xhale hides ads, bait, muted words and clutter, keeps the rest', async () => {
    for (const s of ['#ad-key article', '#ad-label article', '#ad-from article', '#bait article', '#alarm article', '#siren article', '#ai article', '#noted article', '#muted article', '#news', '#trends', '#upsell', '#promo', '#offer img', '#offer [role=heading]', '#wtf', '#footer', '#dock-grok', '#dock-chat', '#normal .g', '#nav a[href="/i/grok"]', '#nav a[href="/i/premium"]', '#nav a[href="/i/calls"]', '#nav a[href="/i/chat"]'])
      assert.equal(await visible(x, s), false, s);
    for (const s of ['#normal article', '#says-premium article', '#repost article', '#says-ai article', '#says-ad article', '#quotes-noted > div > article', '#nav a[href="/home"]', '#nav a[href="/me"]', 'form', '#normal .n', '#normal .v', '[data-pinned-timeline="for-you"]'])
      assert.equal(await visible(x, s), true, s);
    // X's list ignores rows of height 0 and would leave a hole, so exactly 1px is what we want.
    for (const s of ['#ad-key', '#ad-label', '#ad-from', '#offer']) assert.equal((await x.locator(s).boundingBox()).height, 1, s);
  });

  await check('the bird is in the header and the tab', async () => {
    assert.match(await x.$eval('#logo', (e) => getComputedStyle(e).backgroundImage), /svg/);
    assert.match(await x.$eval('link[rel=icon]', (e) => decodeURIComponent(e.href)), /M23\.95/);
  });

  await check('emotional bait has its own switch and its own line', async () => {
    assert.match(await x.getAttribute('#alarm [data-xhale-note]', 'data-xhale-note'), /emotional bait/);
    await set({ hide: { alarm: false } });
    assert.equal(await visible(x, '#alarm article'), true);
    assert.equal(await visible(x, '#siren article'), true);
    assert.equal(await visible(x, '#bait article'), false);
    await set({ hide: { alarm: true } });
    assert.equal(await visible(x, '#alarm article'), false);
  });

  await check('posts with a Community Note have their own switch and line', async () => {
    assert.match(await x.getAttribute('#noted [data-xhale-note]', 'data-xhale-note'), /Community Note/);
    await set({ hide: { noted: false } });
    assert.equal(await visible(x, '#noted article'), true);
    await set({ hide: { noted: true } });
    assert.equal(await visible(x, '#noted article'), false);
  });

  await check('a hidden post can be opened without leaving the page', async () => {
    await x.click('#bait [data-xhale-note]', { position: { x: 30, y: 18 } }); // on the words, not on "Always show"
    assert.equal(await visible(x, '#bait article'), true);
    assert.equal(await x.evaluate(() => postOpened), 0);
  });

  await check('an account can always be shown, and taken off the list again', async () => {
    const bait = 'Comment “TEA” and I’ll send you the list';
    await x.evaluate((text) => {
      addPost('friend', { at: '@Friend', text });
      addPost('friend-2', { at: '@friend', text });
      addPost('friend-ad', { at: '@friend', promo: 1, text });
      addPost('stranger', { at: '@stranger', text });
      addPost('spam', { at: '@spammer', text });
    }, bait);
    await settle(x);
    assert.equal(await x.textContent('#friend [data-xhale-keep]'), 'Always show @Friend');
    assert.equal(await x.locator('#spam [data-xhale-keep]').count(), 0, 'not for an account you muted');
    await shot(x, 'x-keep');
    await x.click('#friend [data-xhale-keep]');
    await settle(x);
    for (const s of ['#friend article', '#friend-2 article']) assert.equal(await visible(x, s), true, s);
    for (const s of ['#friend-ad article', '#stranger article', '#spam article']) assert.equal(await visible(x, s), false, s);
    assert.equal(await x.locator('#friend [data-xhale-keep]').count(), 0, 'the button leaves with the line');
    assert.equal(await x.evaluate(() => postOpened), 0);
    assert.deepEqual((await stored()).keep, ['@Friend']);

    // The settings page was open all along: a change there keeps the account.
    await setup.click('.tabs [data-to="extras"]');
    assert.equal(await setup.inputValue('[name="keep"]'), '@Friend');
    await shot(setup, 'settings-keep');
    await set({ limit: 30 }); // as the popup would
    await setup.click('[name="notes"]');
    await setup.click('[name="notes"]');
    await setup.waitForTimeout(500);
    assert.deepEqual((await stored()).keep, ['@Friend']);
    assert.equal((await stored()).limit, 30, 'the open page does not put old settings back');
    await set({ limit: 0 });
    await setup.fill('[name="keep"]', '');
    await setup.waitForTimeout(500);
    await settle(x);
    assert.deepEqual((await stored()).keep, []);
    assert.equal(await visible(x, '#friend-2 article'), false);

    await x.focus('#stranger [data-xhale-keep]');
    await x.keyboard.press('Enter');
    await settle(x);
    assert.equal(await visible(x, '#stranger article'), true, 'with the keyboard too');
    await set({ keep: [] });
    await x.evaluate(() => { for (const id of ['friend', 'friend-2', 'friend-ad', 'stranger', 'spam']) document.getElementById(id).remove(); });
  });

  await check('posts added while scrolling are handled', async () => {
    await x.evaluate(() => { addPost('late', { text: 'RT if you agree' }); addPost('late-ok', { text: 'Tea.' }); });
    await settle(x);
    assert.equal(await visible(x, '#late article'), false);
    assert.equal(await visible(x, '#late-ok article'), true);
  });

  group = 'video';
  await check('videos wait for a click, and need a new one after a pause', async () => {
    await x.bringToFront();
    const auto = (name) => x.evaluate((n) => scrolledTo(n), name);
    const paused = (name) => x.$eval(`#${name} video`, (v) => v.paused);
    assert.equal(await auto('clip'), 'NotAllowedError');
    assert.equal(await paused('clip'), true);

    await x.click('#clip .play');
    await x.waitForTimeout(3600); // past the end of the 3 s loop
    assert.equal(await paused('clip'), false);
    assert.equal(await auto('clip2'), 'NotAllowedError', 'a click only counts for its own video');

    await x.click('#clip .play');
    assert.equal(await paused('clip'), true);
    await x.waitForTimeout(1200);
    assert.equal(await auto('clip'), 'NotAllowedError', 'scrolling back must not restart it');

    await x.focus('#clip2 .play');
    await x.keyboard.press('Enter');
    await x.waitForTimeout(300);
    assert.equal(await paused('clip2'), false, 'keyboard');
    await x.keyboard.press('Enter');

    await x.click('#clip [id$="-text"]');
    assert.equal(await auto('clip'), 'NotAllowedError', 'a click elsewhere in the post does not count');

    const inViewer = (reply) => x.evaluate((r) => {
      const d = document.createElement('div');
      d.setAttribute('role', 'dialog');
      d.innerHTML = `<div ${r ? 'role="article"' : ''}><video src="/clip.webm" muted></video></div>`;
      document.body.append(d);
      return d.querySelector('video').play().then(() => 'playing', (e) => e.name).finally(() => d.remove());
    }, reply);
    assert.equal(await inViewer(false), 'playing', 'the viewer plays');
    assert.equal(await inViewer(true), 'NotAllowedError', 'replies next to it do not');

    await set({ hide: { autoplay: false } });
    assert.equal(await auto('clip'), 'playing');
    await set({ hide: { autoplay: true } });
    assert.equal(await paused('clip'), true, 'switching it on stops what plays by itself');
  });

  group = 'page';
  await check('Very quiet: Following only, no numbers, reposts or badges', async () => {
    await set({ hide: await setup.evaluate(() => Xhale.hideMap(Xhale.PRESETS[2].hide)) });
    await shot(x, 'x-quiet');
    for (const s of ['[data-pinned-timeline="for-you"]', '#normal .n', '#normal .v', '#repost article', '#ai article', '.badge']) assert.equal(await visible(x, s), false, s);
    assert.equal(await visible(x, '#says-ai article'), true);
    assert.equal(await x.getAttribute('[data-pinned-timeline="following"]', 'aria-selected'), 'true');
    assert.equal(await x.title(), 'Home / X');
  });

  await check('X putting the unread number back does not start a fight that freezes the page', async () => {
    const puts = await x.evaluate(async () => {
      const before = titlePuts;
      unread = 4;
      document.title = 'Notifications / X';
      await new Promise((r) => setTimeout(r, 1500));
      return titlePuts - before;
    });
    assert.ok(puts < 5, `X had to put it back ${puts} times`);
    assert.equal(await x.title(), 'Notifications / X');
    await set({ hide: { badges: false } });
    await x.evaluate(() => (document.title = 'Home / X'));
    await settle(x);
    assert.equal(await x.title(), '(4) Home / X', 'the number is back when badges are not hidden');
    await set({ hide: { badges: true } });
    await settle(x);
    assert.equal(await x.title(), 'Home / X');
  });

  await check('a slow Following tab gets the time to load', async () => {
    await x.evaluate(() => {
      tabWait = 2500;
      tabClicks = 0;
      document.querySelector('[data-pinned-timeline="following"]').setAttribute('aria-selected', false);
      document.querySelector('[data-pinned-timeline="for-you"]').setAttribute('aria-selected', true);
      window.busy = setInterval(() => document.body.append(document.createComment('')), 100); // X is never still while it loads
    });
    await x.waitForSelector('[data-pinned-timeline="following"][aria-selected="true"]', { timeout: 6000 });
    assert.ok((await x.evaluate(() => (clearInterval(busy), (tabWait = 0), tabClicks))) <= 2);
  });

  await check('switching off restores X at once', async () => {
    await set({ on: false });
    for (const s of ['#ad-key article', '#bait article', '#news', '#nav a[href="/i/grok"]', '#logo rect', '#normal .n']) assert.equal(await visible(x, s), true, s);
    assert.match(await x.$eval('link[rel=icon]', (e) => e.href), /png/);
    await set({ on: true });
    assert.equal(await visible(x, '#news'), false);
  });

  await check('a post you opened yourself is never hidden', async () => {
    const p = await ctx.newPage();
    await p.goto('https://x.com/u/status/106');
    await settle(p);
    assert.equal(await visible(p, '#bait article'), true);
    assert.equal(await visible(p, '#ad-key article'), false);
    await p.close();
  });

  group = 'limit';
  await check('daily limit shows up, and gives five more minutes', async () => {
    await x.bringToFront();
    await setup.evaluate(() => chrome.storage.local.set({ usage: { day: Xhale.today(), seconds: 1800, extra: 0, dismissed: false } }));
    await set({ limit: 30 });
    assert.equal(await visible(x, 'xhale-card h2'), true);
    await shot(x, 'x-limit');
    await x.click('xhale-card [data-do="extra"]');
    await settle(x);
    assert.equal(await x.locator('xhale-card').count(), 0);
    await x.waitForTimeout(5500);
    const { usage } = await setup.evaluate(() => chrome.storage.local.get('usage'));
    assert.ok(usage.seconds > 1800 && usage.extra === 2100, JSON.stringify(usage));
  });

  group = 'time';
  await check('time limit: asks, counts down, and steps in', async () => {
    const local = (patch) => setup.evaluate((p) => chrome.storage.local.set(p), patch);
    const visit = () => setup.evaluate(async () => (await chrome.storage.local.get('visit')).visit);
    const heading = () => x.textContent('xhale-card h2');
    // Cleared while no X tab is open: an open one is still counting, and saves its number when it closes.
    const home = x.url();
    await x.goto('about:blank');
    await x.waitForTimeout(300);
    await setup.evaluate(() => chrome.storage.local.remove(['visit', 'usage']));
    await set({ look: 'ask', limit: 0 });
    await x.bringToFront();
    await x.goto(home);
    await settle(x);
    assert.equal(await heading(), 'Just scrolling?');
    await shot(x, 'x-look-ask');
    await x.waitForTimeout(1500);
    assert.equal((await visit())?.used ?? 0, 0, 'time does not run while it asks');

    await x.keyboard.press('Tab');
    await x.keyboard.press('Shift+Tab');
    await x.keyboard.press('Enter');
    await settle(x);
    assert.equal(await x.locator('xhale-card').count(), 0);
    assert.equal((await visit()).plan, 2, 'Enter takes the first one');
    await x.waitForTimeout(2200);
    assert.match(await x.textContent('xhale-pill span'), /^1:5[678]$/);
    await shot(x, 'x-look-running');

    // Another tab in front: this one waits, and picks up what the other counted.
    const other = await ctx.newPage();
    await other.goto('https://x.com/home');
    await settle(other);
    assert.equal(await other.locator('xhale-card').count(), 0, 'same visit, no new question');
    await other.close();

    await x.bringToFront();
    await local({ visit: { plan: 2, used: 118, seen: Date.now() } });
    await settle(x);
    assert.equal(await x.locator('xhale-pill .soon').count(), 1);
    await x.waitForTimeout(3000);
    assert.equal(await heading(), 'That was 2 minutes');
    assert.equal(await x.locator('xhale-pill').count(), 0);
    await shot(x, 'x-look-up');
    await x.reload();
    await settle(x);
    assert.equal(await heading(), 'That was 2 minutes', 'reloading is no way out');
    await x.click('xhale-card [data-do="more"]');
    await settle(x);
    assert.match(await x.textContent('xhale-pill span'), /^(2:00|1:5\d)$/);
    await local({ visit: { plan: 4, used: 240, seen: Date.now() } });
    await settle(x);
    assert.equal(await heading(), 'That was 4 minutes');
    await x.click('xhale-card [data-do="stay"]');
    await settle(x);
    assert.equal(await x.locator('xhale-card, xhale-pill').count(), 0);

    await local({ visit: { plan: 0, used: 900, seen: Date.now() - 6 * 60_000 } });
    await x.reload();
    await settle(x);
    assert.equal(await heading(), 'Just scrolling?', 'a break makes it a new visit');
    await set({ look: 5 });
    assert.equal(await x.locator('xhale-card').count(), 0);
    assert.match(await x.textContent('xhale-pill span'), /^(5:00|4:5\d)$/);
    await set({ on: false });
    assert.equal(await x.locator('xhale-pill').count(), 0);
    await set({ on: true, look: 'ask' });

    const gone = await ctx.newPage();
    await gone.goto('https://x.com/home');
    await local({ visit: { plan: 2, used: 120, seen: Date.now() } });
    await settle(gone);
    await Promise.all([gone.waitForEvent('close'), gone.click('xhale-card [data-do="leave"]')]);

    // The only tab of a window: closing it would close the window, so a new tab opens first.
    const [alone] = await Promise.all([ctx.waitForEvent('page'), setup.evaluate(() => chrome.windows.create({ url: 'about:blank' }).then(() => {}))]);
    await alone.goto('https://x.com/home');
    await settle(alone);
    await local({ visit: { plan: 2, used: 120, seen: Date.now() } });
    await settle(alone);
    const [fresh] = await Promise.all([ctx.waitForEvent('page'), alone.waitForEvent('close'), alone.click('xhale-card [data-do="leave"]')]);
    assert.equal(fresh.isClosed(), false, 'the window stays');
    await fresh.close();

    const p = await ctx.newPage();
    await p.setViewportSize({ width: 320, height: 400 });
    await local({ visit: { plan: 5, used: 60, seen: Date.now() } });
    await p.goto(`chrome-extension://${id}/pages/popup.html`);
    await p.waitForSelector('#quick label');
    assert.equal(await p.textContent('#left'), '4:00 left');
    await shot(p, 'popup-look');
    await p.close();
    await set({ look: 0 });
    await local({ usage: { day: await setup.evaluate(() => Xhale.today()), seconds: 1800, extra: 0, dismissed: false } });
    await x.bringToFront();
  });

  await check('says what it hid when time is up', async () => {
    const local = (patch) => setup.evaluate((p) => chrome.storage.local.set(p), patch);
    const line = () => x.textContent('xhale-card .hidden');
    await setup.evaluate(() => chrome.storage.local.remove(['visit', 'usage']));
    await set({ look: 'ask', limit: 0, words: ['crypto'], schedule: { on: false }, hide: { ads: true, bait: true, alarm: true, ai: true, noted: true, reposts: false } });
    await x.bringToFront();
    await x.goto('about:blank'); // so that nothing counts before this visit
    await local({ visit: { plan: 2, used: 117, seen: Date.now() } });
    await x.goto('https://x.com/home');
    await settle(x);
    await x.click('#alarm [data-xhale-note]', { position: { x: 20, y: 18 } }); // opened after all, so it does not count
    await x.evaluate(() => document.getElementById('feed').append(document.getElementById('bait'))); // the same post again
    await x.waitForSelector('xhale-card .hidden');
    assert.equal(await line(), 'Xhale hid 2 bait posts, 1 AI post, 1 noted post, 3 ads and 1 muted post.');
    await shot(x, 'x-up-hidden');
    assert.doesNotMatch(await setup.evaluate(async () => JSON.stringify(await chrome.storage.local.get())), /status|@user/, 'only numbers are saved');

    // The daily limit speaks for the whole day.
    const day = await setup.evaluate(() => Xhale.today());
    await set({ look: 0, limit: 30 });
    await local({ usage: { day, seconds: 1800, extra: 0, dismissed: false, hidden: { bait: 12, ad: 40 } } });
    await settle(x);
    assert.equal(await line(), 'Xhale hid 12 bait posts and 40 ads.');
    await local({ usage: { day, seconds: 1801, extra: 0, dismissed: false } });
    await settle(x);
    assert.equal(await x.locator('xhale-card .hidden').count(), 0, 'nothing hidden, nothing said');
  });

  group = 'breathe';
  await check('a breather when time is up: offered, by itself, or not at all', async () => {
    const local = (patch) => setup.evaluate((p) => chrome.storage.local.set(p), patch);
    const up = (used = 120) => local({ visit: { plan: used / 60, used, seen: Date.now() } });
    const heading = () => x.textContent('xhale-card #t');
    const breathing = () => x.locator('xhale-card .x').count();
    await setup.evaluate(() => chrome.storage.local.remove(['visit', 'usage']));
    await set({ look: 'ask', limit: 0 });
    await x.bringToFront();
    await up();
    await settle(x);
    await shot(x, 'x-up-offer');
    assert.equal(await breathing(), 0, 'only offered');

    await x.click('xhale-card [data-do="breathe"]');
    await x.waitForTimeout(6500);
    assert.equal(await breathing(), 1);
    await shot(x, 'x-breathe');
    const used = () => setup.evaluate(async () => (await chrome.storage.local.get('visit')).visit.used);
    assert.equal(await used(), 120, 'time does not run while you breathe');
    await x.waitForSelector('xhale-card #t', { timeout: 9000 });
    assert.equal(await heading(), 'You missed nothing');
    await shot(x, 'x-breathe-done');

    await x.click('xhale-card [data-do="breathe"]');
    await x.waitForSelector('xhale-card .x');
    await x.keyboard.press('Escape');
    assert.equal(await heading(), 'That was 2 minutes', 'Escape stops it');
    await x.click('xhale-card [data-do="breathe"]');
    await x.keyboard.press('Tab');
    await x.keyboard.press('Enter');
    await settle(x);
    assert.equal(await heading(), 'That was 2 minutes', 'and so does Stop');
    await x.click('xhale-card [data-do="more"]');
    await settle(x);
    assert.equal(await x.locator('xhale-card').count(), 0);

    await set({ breathe: 'auto' });
    await up(240);
    await settle(x);
    assert.equal(await breathing(), 1, 'starts by itself');
    assert.equal(await x.textContent('xhale-card .ready h2'), 'That was 4 minutes');
    await x.click('xhale-card [data-do="stop"]');
    await settle(x);
    assert.equal(await heading(), 'That was 4 minutes');
    await x.reload();
    await settle(x);
    assert.equal(await breathing(), 0, 'once per visit');

    await set({ breathe: 'off' });
    await up(480);
    await settle(x);
    assert.equal(await heading(), 'That was 8 minutes');
    assert.equal(await x.locator('xhale-card [data-do="breathe"]').count(), 0);

    await x.click('xhale-card [data-do="stay"]');
    await set({ breathe: 'auto', limit: 30 });
    await local({ usage: { day: await setup.evaluate(() => Xhale.today()), seconds: 1800, extra: 0, dismissed: false } });
    await settle(x);
    assert.equal(await x.textContent('xhale-card .ready h2'), 'That’s your 30 minutes', 'the daily limit too');
  });

  group = 'write';
  await check('just write: only the composer, and no feed when it closes', async () => {
    const counted = async () => (await setup.evaluate(() => chrome.storage.local.get('usage'))).usage?.seconds ?? 0;
    await setup.evaluate(() => chrome.storage.local.remove(['visit', 'usage']));
    await set({ look: 'ask' });
    await x.bringToFront();
    await x.reload();
    await settle(x);
    await Promise.all([x.waitForURL('**/compose/post#just-write'), x.click('xhale-card [data-do="write"]')]);
    for (const s of ['#feed', '#normal article', '#nav', '#wtf']) assert.equal(await visible(x, s), false, `${s} never shows, not even while it loads`);
    await x.waitForSelector('#composer textarea');
    await x.waitForTimeout(2500);
    assert.equal(await visible(x, '#composer textarea'), true);
    assert.equal(await visible(x, '#normal article'), false);
    assert.equal(await x.locator('xhale-card, xhale-pill').count(), 0, 'no question and no clock');
    await x.keyboard.type('Hello');
    assert.equal(await x.inputValue('#composer textarea'), 'Hello');
    assert.equal(await counted(), 0, 'writing is not time on X');
    await shot(x, 'x-write');

    await x.click('#post');
    await settle(x);
    assert.equal(await visible(x, '#toast'), true);
    assert.equal(await visible(x, '#normal article'), false, 'the feed stays away');
    assert.equal(await x.locator('xhale-card').count(), 0, 'first X says it was sent');
    await x.waitForTimeout(2000);
    assert.equal(await x.textContent('xhale-card h2'), 'Done writing?');
    await shot(x, 'x-wrote');
    await x.click('xhale-card [data-do="write"]');
    await x.waitForSelector('#composer textarea');
    await x.click('#close');
    await x.waitForTimeout(2500);
    await x.click('xhale-card [data-do="read"]');
    await settle(x);
    assert.equal(await x.textContent('xhale-card h2'), 'Just scrolling?', 'the feed still asks');
    await x.click('xhale-card [data-do="stay"]');
    await settle(x);
    assert.equal(await visible(x, '#normal article'), true);

    // X's own Post button is left alone.
    await x.goto('https://x.com/compose/post');
    await x.waitForSelector('#composer textarea');
    assert.equal(await visible(x, '#normal article'), true);

    // The Writer level: home is the box, a click makes it full screen, closing it brings the box back.
    await setup.evaluate(() => chrome.storage.local.remove(['visit', 'usage']));
    await x.goto('https://x.com/home');
    await set({ hide: { feed: true } });
    for (const s of ['#feed', '#normal article', '[role=tablist]', '#wtf']) assert.equal(await visible(x, s), false, s);
    for (const s of ['#inline', '#nav a[href="/home"]']) assert.equal(await visible(x, s), true, s);
    await x.waitForTimeout(1500);
    assert.equal(await x.locator('xhale-card, xhale-pill').count(), 0, 'nothing to time');
    await shot(x, 'x-writer');
    await x.evaluate(() => (window.same = true));
    await x.click('#inline');
    await x.waitForSelector('#composer textarea');
    await settle(x);
    assert.equal(await x.evaluate(() => window.same), true, 'without loading the page again');
    assert.equal(await visible(x, '#inline'), false);
    assert.equal(await visible(x, '#nav a[href="/home"]'), false, 'full screen');
    await x.click('#post');
    await settle(x);
    assert.equal(await visible(x, '#toast'), true);
    assert.equal(await visible(x, '#inline'), true, 'back to the box, without a card');
    assert.equal(await visible(x, '#normal article'), false);
    assert.equal(await counted(), 0);
    await x.focus('#inline');
    await x.keyboard.type('Half a thought');
    await x.click('#inline-post');
    assert.equal(await x.evaluate(() => window.inlinePosted), 'Half a thought', 'what is typed in the small box is not lost');
    await x.goto('https://x.com/notifications');
    await settle(x);
    assert.equal(await x.textContent('xhale-card h2'), 'Just scrolling?', 'other pages are still timed');
    await x.goto('https://x.com/home');
    await settle(x);
    await set({ hide: { feed: false }, look: 0 });
    assert.equal(await visible(x, '#normal article'), true, 'the feed comes back at once');
    assert.ok((await x.locator('#feed').boundingBox()).height > 300);

    // From the popup, also with Xhale switched off.
    await set({ on: false });
    const p = await ctx.newPage();
    await p.goto(`chrome-extension://${id}/pages/popup.html`);
    await p.waitForSelector('#quick label');
    const url = await p.evaluate(() => Xhale.WRITE_URL);
    assert.equal(url, 'https://x.com/compose/post#just-write');
    const [w] = await Promise.all([ctx.waitForEvent('page'), p.click('#write').catch(() => {})]);
    await w.goto(url); // a tab the extension opens goes to the real X, not to the copy
    await w.waitForSelector('#composer textarea');
    assert.equal(await visible(w, '#normal article'), false);
    await w.click('#close');
    await w.waitForTimeout(2500);
    assert.equal(await w.textContent('xhale-card h2'), 'Done writing?');
    await w.close();
    if (!p.isClosed()) await p.close();
  });

  group = 'time';
  // Hours that are never now: an hour, half a day away.
  const elsewhen = () => {
    const h = (new Date().getHours() + 12) % 24;
    const two = (n) => `${String(n % 24).padStart(2, '0')}:00`;
    return { on: true, from: two(h), to: two(h + 1), days: [0, 1, 2, 3, 4, 5, 6] };
  };

  await check('outside the hours X is back, without the junk', async () => {
    await set({ hide: await setup.evaluate(() => Xhale.hideMap(Xhale.PRESETS[1].hide)), words: ['crypto'], schedule: elsewhen() });
    await shot(x, 'x-after-hours');
    for (const s of ['#news', '#trends', '#bait article', '#alarm article', '#ai article', '#muted article', '#nav a[href="/i/calls"]']) assert.equal(await visible(x, s), true, s);
    for (const s of ['#ad-key article', '#ad-label article', '#upsell', '#promo', '#offer img', '#nav a[href="/i/grok"]']) assert.equal(await visible(x, s), false, s);
    assert.match(await x.$eval('#logo', (e) => getComputedStyle(e).backgroundImage), /svg/, 'the logo is a look, it stays');

    await set({ schedule: { ...elsewhen(), junk: false } });
    for (const s of ['#ad-key article', '#upsell', '#promo', '#offer img', '#nav a[href="/i/grok"]']) assert.equal(await visible(x, s), true, s);

    await set({ schedule: { on: true, from: '00:00', to: '00:00', days: [0, 1, 2, 3, 4, 5, 6] } });
    assert.equal(await visible(x, '#news'), false, 'inside the hours');
    await setup.evaluate(() => Xhale.setHand({ on: false, until: Date.now() + 1500 }));
    await settle(x);
    assert.equal(await visible(x, '#news'), true, 'off by hand');
    await x.waitForTimeout(6500);
    assert.equal(await visible(x, '#news'), false, 'comes back by itself, with the page open');
  });

  await check('popup works', async () => {
    const p = await ctx.newPage();
    await p.setViewportSize({ width: 320, height: 400 });
    await p.goto(`chrome-extension://${id}/pages/popup.html`);
    await p.waitForSelector('#quick label');
    await shot(p, 'popup');
    assert.equal(await p.locator('.logo svg').isVisible(), true);
    const smallX = () => p.$eval('.logo path:last-of-type', (el) => el.getBoundingClientRect().width);
    const before = await smallX();
    await p.waitForTimeout(1500);
    assert.ok(Math.abs((await smallX()) - before) > 1, 'the logo breathes');
    assert.match(await p.textContent('#time'), /30 min/);
    const rows = () => p.locator('#quick label:visible').count();
    assert.equal(await rows(), 6);
    assert.match(await p.textContent('#when'), /^On until/);
    await p.click('#hand');
    await p.waitForFunction(() => document.querySelector('#hand').textContent === 'Turn on now');
    await settle(x);
    assert.equal(await visible(x, '#news'), true);
    assert.equal(await visible(x, '#ad-key article'), false);
    await set({ schedule: elsewhen() });
    await setup.evaluate(() => Xhale.setHand(null));
    await p.reload();
    await p.waitForSelector('#quick label');
    await shot(p, 'popup-after');
    assert.match(await p.textContent('#when'), /^Off until/);
    assert.equal(await rows(), 2, 'only what counts now');
    await p.click('#hand');
    await p.waitForFunction(() => document.querySelector('#hand').textContent === 'Turn off for today');
    await settle(x);
    assert.equal(await visible(x, '#news'), false);
    await p.click('#on');
    await p.waitForTimeout(200);
    assert.equal((await stored()).on, false);
    await p.close();
  });

  assert.deepEqual(errors, []);
  await ctx.close();
  fs.rmSync(profile, { recursive: true, force: true });
  console.log(`all good: ${part}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
