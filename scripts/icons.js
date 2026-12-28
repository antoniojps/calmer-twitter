// Draws the extension icons and brand/*.svg from src/logos.js. Needs `npx playwright install chromium`.
const { chromium } = require('playwright-core');
require('../src/logos.js');

const fs = require('fs');

(async () => {
  const brand = `${__dirname}/../brand`;
  fs.mkdirSync(brand, { recursive: true });
  const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">${inner}</svg>\n`;
  fs.writeFileSync(`${brand}/logo.svg`, `${Xhale.logoSvg('xhale')}\n`);
  fs.writeFileSync(`${brand}/mark.svg`, svg(Xhale.face(true)));
  fs.writeFileSync(`${brand}/mark-loud.svg`, svg(Xhale.face(false)));

  const browser = await chromium.launch({ channel: process.env.CHROME_PATH ? undefined : 'chromium', executablePath: process.env.CHROME_PATH });
  const page = await browser.newPage();
  for (const size of [16, 32, 48, 128]) {
    // The store wants some air around the 128 px icon.
    const pad = size === 128 ? 16 : 0;
    const box = size - pad * 2;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<style>body{margin:${pad}px;background:none}svg{display:block;width:${box}px;height:${box}px}</style>${Xhale.logoSvg('xhale').replace('scale(.93)', size < 48 ? 'scale(1.12)' : 'scale(.93)')}`); // bigger in its tile when tiny
    await page.screenshot({ path: `${__dirname}/../icons/${size}.png`, omitBackground: true });
  }
  await browser.close();
})();
