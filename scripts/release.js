// Fills publish/ from the source: the zips, the store text and images, and the parts of the extension the site shows.
// Needs what scripts/store/render.js needs, and ffmpeg.
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');

const root = path.resolve(__dirname, '..');
const to = (...p) => path.join(root, 'publish', ...p);
const copy = (from, ...p) => fs.copyFileSync(path.join(root, from), to(...p));
const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit' });

const { name, description } = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json')));
fs.writeFileSync(to('store/title.txt'), `${name}\n`);
fs.writeFileSync(to('store/summary.txt'), `${description}\n`);

run('npm', 'run', '-s', 'zip');
const addon = require('./firefox.js')(fs.mkdtempSync(path.join(os.tmpdir(), 'xhale-ff-')));
fs.rmSync(to('xhale-firefox.zip'), { force: true });
execFileSync('zip', ['-rq', to('xhale-firefox.zip'), '.'], { cwd: addon });
fs.rmSync(addon, { recursive: true });
copy('icons/128.png', 'store/icon-128.png');

fs.mkdirSync(to('site/app'), { recursive: true });
for (const f of ['src/settings.js', 'src/logos.js', 'src/visit.js', 'src/card.js', 'pages/mock.js', 'pages/mock.css']) copy(f, 'site/app', path.basename(f));
copy('brand/logo.svg', 'site/icon.svg');
copy('icons/32.png', 'site/icon-32.png');

const film = path.join(root, 'trailer/xhale.mp4');
run('ffmpeg', '-v', 'error', '-y', '-i', film, '-vf', 'scale=1280:-2,fps=30', '-c:v', 'libx264', '-crf', '25', '-pix_fmt', 'yuv420p', '-c:a', process.platform === 'darwin' ? 'aac_at' : 'aac', '-b:a', '128k', '-movflags', '+faststart', to('site/trailer.mp4'));
run('ffmpeg', '-v', 'error', '-y', '-ss', '11.95', '-i', film, '-frames:v', '1', '-vf', 'scale=1280:-2', '-q:v', '3', to('site/trailer.jpg'));
run(process.execPath, 'scripts/store/render.js');
