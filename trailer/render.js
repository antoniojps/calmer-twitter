// Renders the trailer: node trailer/render.js [fps] [out.mp4]. Needs ffmpeg, python3 with numpy, playwright-core, and the frames footage.js makes.
// `node trailer/render.js stills <folder> 1 4.2 9` saves single frames instead.
const { chromium } = require('playwright-core');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');

(async () => {
  const [mode = '60', target = path.join(__dirname, 'xhale.mp4'), ...times] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'], channel: process.env.CHROME_PATH ? undefined : 'chromium', executablePath: process.env.CHROME_PATH });
  const open = async () => {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(`file://${__dirname}/index.html`);
    return page;
  };
  if (mode === 'stills') {
    const page = await open();
    for (const t of times) {
      await page.evaluate((x) => seek(x), Number(t));
      await page.screenshot({ path: path.join(target, `t${String(t).padStart(5, '0')}.png`) });
    }
    return browser.close();
  }
  const fps = Number(mode);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'trailer-'));
  const pages = await Promise.all(Array.from({ length: 6 }, open));
  const total = (await pages[0].evaluate(() => DURATION)) * fps;
  let next = 0;
  await Promise.all(pages.map(async (page) => {
    while (next < total) {
      const i = next++;
      await page.evaluate((t) => seek(t), i / fps);
      await page.screenshot({ path: path.join(dir, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 96 });
    }
  }));
  await browser.close();
  execFileSync('python3', [path.join(__dirname, 'sound.py'), path.join(dir, 'a.wav')], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', path.join(dir, '%05d.jpg'), '-i', path.join(dir, 'a.wav'),
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-c:a', process.platform === 'darwin' ? 'aac_at' : 'aac' /* the other one overshoots on sharp sounds */, '-b:a', '256k', '-shortest', '-movflags', '+faststart', target]);
  fs.rmSync(dir, { recursive: true });
  console.log(target);
})();
