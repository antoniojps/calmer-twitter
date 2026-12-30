// The main things once more, in Firefox. Needs `npx playwright install firefox`. Pass a folder to save screenshots there.
const { firefox } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('fs'), net = require('net'), os = require('os'), path = require('path');
const build = require('../scripts/firefox.js');

const PORT = 6123;
const ID = 'xhale@antoniosantos.me';
const UUID = '7a1d2c3e-0b4f-4c5d-9e6a-1f2b3c4d5e6f';
const shots = process.argv[2];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Firefox's own debugging line. Playwright cannot install an add-on or see its pages, this can. */
const connect = () => new Promise((resolve, reject) => {
  const socket = net.connect(PORT, '127.0.0.1');
  const waiting = [];
  let data = Buffer.alloc(0);
  /** Sends a message and waits for the first answer that `fits`. */
  const ask = (message, fits = (m) => m.from === message.to) => new Promise((ok, fail) => {
    waiting.push({ fits: (m) => fits(m) || (m.from === message.to && m.error), ok: (m) => (m.error ? fail(new Error(`${m.error}: ${m.message}`)) : ok(m)) });
    const text = JSON.stringify(message);
    socket.write(`${Buffer.byteLength(text)}:${text}`);
  });
  socket.on('error', reject);
  socket.on('data', (chunk) => {
    data = Buffer.concat([data, chunk]);
    for (;;) {
      const colon = data.indexOf(':');
      const size = Number(data.subarray(0, colon));
      if (colon < 0 || data.length < colon + 1 + size) return;
      const message = JSON.parse(data.subarray(colon + 1, colon + 1 + size));
      data = data.subarray(colon + 1 + size);
      if (message.applicationType) { resolve({ ask, end: () => socket.end() }); continue; }
      const at = waiting.findIndex((w) => w.fits(message));
      if (at >= 0) waiting.splice(at, 1)[0].ok(message);
    }
  });
});

(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'xhale-ff-'));
  const addon = build(path.join(work, 'addon'));
  const ctx = await firefox.launchPersistentContext(path.join(work, 'profile'), {
    executablePath: process.env.FIREFOX_PATH,
    headless: true,
    viewport: { width: 1440, height: 900 },
    args: ['-start-debugger-server', String(PORT)],
    firefoxUserPrefs: {
      'devtools.debugger.remote-enabled': true, 'devtools.debugger.prompt-connection': false, 'devtools.chrome.enabled': true,
      'extensions.webextensions.uuids': JSON.stringify({ [ID]: UUID }),
    },
  });
  ctx.setDefaultTimeout(8000);
  const errors = [];
  ctx.on('weberror', (e) => errors.push(e.error().message));
  await ctx.route('https://x.com/**', (r) => r.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(__dirname, 'fixture.html'), 'utf8') }));
  await ctx.route('https://x.com/clip.webm', (r) => r.fulfill({ contentType: 'video/webm', path: path.join(__dirname, 'clip.webm') }));
  let line;
  for (let i = 0; !line; i++) line = await connect().catch((e) => (i < 20 ? wait(200) : Promise.reject(e)));
  const { addonsActor } = await line.ask({ to: 'root', type: 'getRoot' }, (m) => m.addonsActor);
  await line.ask({ to: addonsActor, type: 'installTemporaryAddon', addonPath: addon, openDevTools: false }, (m) => m.addon);

  /** Runs a line of code in the setup tab, which opens by itself after installing. */
  const inSetup = async (text) => {
    const { tabs } = await line.ask({ to: 'root', type: 'listTabs' }, (m) => m.tabs);
    const tab = tabs.find((t) => t.url?.startsWith(`moz-extension://${UUID}/`));
    assert.ok(tab, 'the setup tab is open');
    const { frame } = await line.ask({ to: tab.actor, type: 'getTarget' }, (m) => m.frame);
    const { result, exceptionMessage } = await line.ask({ to: frame.consoleActor, type: 'evaluateJSAsync', text }, (m) => m.type === 'evaluationResult');
    assert.ok(!exceptionMessage, exceptionMessage);
    return result;
  };
  console.log('ok   installs in Firefox', ctx.browser()?.version() ?? '');

  const x = await ctx.newPage();
  const visible = (sel) => x.locator(sel).first().isVisible();
  const settle = () => x.waitForTimeout(700);
  const shot = (name) => shots && x.screenshot({ path: path.join(shots, `ff-${name}.png`) });
  assert.equal(await inSetup(`document.querySelector('section.now h1').textContent`), 'X is a lot.');
  await inSetup(`document.querySelector('#next').click()`);
  assert.equal(await inSetup(`document.querySelector('section.now h1').textContent`), 'How quiet?');
  await inSetup(`Xhale.save({ ...settings, schedule: { ...settings.schedule, on: false } }); 1`); // on at any hour
  console.log('ok   setup opens by itself, and saves');

  await x.bringToFront();
  await x.goto('https://x.com/home');
  await settle();
  for (const s of ['#ad-key article', '#ad-label article', '#upsell', '#promo', '#offer img', '#nav a[href="/i/grok"]', '#news', '#bait article', '#alarm article', '#ai article', '#noted article']) assert.equal(await visible(s), false, s);
  assert.equal(await visible('#normal article'), true);
  assert.equal(await x.evaluate(() => scrolledTo('clip')), 'NotAllowedError');
  console.log('ok   hides ads, Grok, bait and news, and holds videos');

  await inSetup(`settings.hide.badges = true; Xhale.save({ ...settings, schedule: { ...settings.schedule, on: false } }); 1`);
  await settle();
  const puts = await x.evaluate(() => titlePuts);
  await x.waitForTimeout(1000);
  assert.ok((await x.evaluate(() => titlePuts)) - puts < 5, 'X and Xhale fight over the title');
  assert.equal(await x.title(), 'Home / X');
  console.log('ok   keeps the unread number out of the title without a fight');
  assert.equal(await x.textContent('xhale-card h2'), 'Just scrolling?');
  await shot('ask');
  await x.click('xhale-card [data-do="look-2"]');
  await x.waitForTimeout(2200);
  assert.match(await x.textContent('xhale-pill span'), /^1:5\d$/);
  await x.click('#bait [data-xhale-keep]');
  await settle();
  assert.equal(await visible('#bait article'), true);
  assert.deepEqual(await inSetup(`settings.keep.join()`), '@user');
  await inSetup(`settings.keep = []; 1`);
  console.log('ok   always shows an account when asked');
  await inSetup(`chrome.storage.local.set({ visit: { plan: 2, used: 119, seen: Date.now() } }); 1`);
  await x.waitForTimeout(2500);
  assert.equal(await x.textContent('xhale-card h2'), 'That was 2 minutes');
  await shot('up');
  await x.click('xhale-card [data-do="breathe"]');
  await x.waitForTimeout(6500);
  assert.ok((await x.locator('xhale-card .x i').first().boundingBox()).width > 150, 'the X has opened');
  await shot('breathe');
  await x.click('xhale-card [data-do="stop"]');
  await settle();
  assert.equal(await x.textContent('xhale-card h2'), 'That was 2 minutes');
  console.log('ok   time limit: asks, counts down, steps in, and offers a breather');

  await x.goto('about:blank');
  await x.goto('https://x.com/compose/post#just-write');
  await x.waitForSelector('#composer textarea');
  await settle();
  assert.equal(await visible('#normal article'), false);
  await shot('write');
  await x.click('#close');
  await x.waitForTimeout(2500);
  assert.equal(await x.textContent('xhale-card h2'), 'Done writing?');
  await Promise.all([x.waitForEvent('close'), x.click('xhale-card [data-do="leave"]')]);
  console.log('ok   just write, and Leave X closes the tab');

  await inSetup(`location.href = 'popup.html'; 1`);
  await wait(1000);
  assert.equal(await inSetup(`document.querySelectorAll('#quick label').length`), 6);
  assert.equal(await inSetup(`document.body.hidden`), false);
  console.log('ok   popup works');

  assert.deepEqual(errors, []);
  line.end();
  await ctx.close();
  fs.rmSync(work, { recursive: true, force: true });
  console.log('all good: firefox');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
