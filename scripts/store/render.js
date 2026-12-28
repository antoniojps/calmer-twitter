// Makes the Chrome Web Store images: node scripts/store/render.js. Popup and setup are pictures of the real extension.
const { chromium } = require('playwright-core');
const fs = require('fs'), os = require('os'), path = require('path');

const root = path.resolve(__dirname, '../..');
const store = path.join(root, 'publish/store');
const site = path.join(root, 'publish/site');
const start = { channel: process.env.CHROME_PATH ? undefined : 'chromium', executablePath: process.env.CHROME_PATH };

async function realScreens() {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'xhale-'));
  const ctx = await chromium.launchPersistentContext(profile, { ...start, headless: true, deviceScaleFactor: 3, viewport: { width: 1280, height: 900 },
    args: [`--disable-extensions-except=${root}`, `--load-extension=${root}`] });
  const isSetup = (p) => p.url().includes('setup.html');
  const setup = ctx.pages().find(isSetup) ?? (await ctx.waitForEvent('page', isSetup));
  const url = async (page, clip) => `data:image/png;base64,${(await page.screenshot({ clip })).toString('base64')}`;

  await setup.waitForSelector('section.now');
  for (let i = 0; i < 3; i++) await setup.click('#next').then(() => setup.waitForTimeout(500));
  const plan = await setup.locator('section.now').boundingBox();
  const last = await setup.locator('section.now > .row, section.now #hours').last().boundingBox();
  const hours = await url(setup, { x: plan.x + 16, y: plan.y + 12, width: plan.width - 32, height: last.y + last.height + 20 - plan.y });

  // The popup on a Wednesday morning, twelve minutes in.
  await setup.evaluate(() => chrome.storage.local.set({ usage: { day: '2026-01-14', seconds: 720 }, visit: { plan: 5, used: 60, seen: new Date('2026-01-14T10:20:00').getTime() } }));
  const popup = await ctx.newPage();
  await popup.clock.setFixedTime(new Date('2026-01-14T10:20:00'));
  await popup.setViewportSize({ width: 320, height: 520 });
  await popup.goto(setup.url().replace('setup.html', 'popup.html'));
  await popup.waitForSelector('#quick .row');
  await popup.waitForTimeout(300);
  const height = await popup.evaluate(() => document.body.offsetHeight);
  const screens = { hours, popup: await url(popup, { x: 0, y: 0, width: 320, height }) };
  await ctx.close();
  fs.rmSync(profile, { recursive: true, force: true });
  return screens;
}

(async () => {
  const [screens, browser] = await Promise.all([realScreens(), chromium.launch(start)]);
  const page = await browser.newPage();
  page.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  await page.goto(`file://${__dirname}/images.html`);
  const sizes = await page.evaluate(() => Object.entries(IMAGES).map(([name, [w, h]]) => [name, w, h]));
  for (const [name, width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.evaluate(([n, s]) => draw(n, s), [name, screens]);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(name === 'og' ? site : store, `${name}.png`) });
    console.log(name, `${width}x${height}`);
  }
  await browser.close();
})();
