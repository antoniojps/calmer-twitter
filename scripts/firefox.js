// The Firefox version: the same files with a slightly different manifest. node scripts/firefox.js <folder>
const fs = require('fs'), path = require('path');

const root = path.resolve(__dirname, '..');

module.exports = (folder) => {
  fs.rmSync(folder, { recursive: true, force: true });
  for (const part of ['src', 'pages', 'icons']) fs.cpSync(path.join(root, part), path.join(folder, part), { recursive: true });
  const { minimum_chrome_version, options_page, background, ...manifest } = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json')));
  Object.assign(manifest, {
    name: manifest.name.replace(' & ', ', '), // Firefox stops at 45 characters
    background: { scripts: [background.service_worker] },
    options_ui: { page: options_page, open_in_tab: true },
    browser_specific_settings: {
      gecko: { id: 'xhale@antoniosantos.me', strict_min_version: '142.0', data_collection_permissions: { required: ['none'] } },
    },
  });
  fs.writeFileSync(path.join(folder, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return folder;
};

if (require.main === module) module.exports(path.resolve(process.argv[2]));
