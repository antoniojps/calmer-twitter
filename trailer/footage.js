// Cuts the filmed parts of the trailer into frames: node trailer/footage.js <folder with the clips>. Needs ffmpeg, and a Mac for the cut-out.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const from = process.argv[2] ?? path.join(require('os').homedir(), 'Downloads');
const to = path.join(__dirname, 'footage');
// [name, clip, first second, seconds, filter]. Frames are 25 a second, as filmed.
const CLIPS = [
  ['phone', '7252631-hd_1920_1080_25fps.mp4', 4, 4, 'hflip,'], // turned around, so the words have room on the left
  ['back', '7594966-hd_1920_1080_25fps.mp4', 0, 26.5, ''],
  ['desk', '14970194_3840_2160_25fps.mp4', 8, 3.2, ''],
];
for (const [name, clip, start, length, filter] of CLIPS) {
  const dir = path.join(to, name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-ss', String(start), '-t', String(length), '-i', path.join(from, clip), '-vf', `${filter}scale=1920:1080:flags=lanczos`, '-q:v', '2', '-start_number', '0', path.join(dir, '%03d.jpg')]);
}
execFileSync('swift', [path.join(__dirname, 'cutout.swift'), path.join(to, 'back')], { stdio: 'inherit' });
