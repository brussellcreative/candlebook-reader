// Candlebook: assemble the candlebook.app site after `npm run build`.
// _site/index.html = landing page; _site/reader/ = the Candlebook Reader web app.
const fs = require('fs');
const path = require('path');
const out = '_site';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'reader'), { recursive: true });
fs.copyFileSync('candlebook/landing.html', path.join(out, 'index.html'));
fs.mkdirSync(path.join(out, 'drives'), { recursive: true });
fs.copyFileSync('candlebook/drives.html', path.join(out, 'drives', 'index.html'));
fs.copyFileSync('candlebook/thanks.html', path.join(out, 'drives', 'thanks.html'));
for (const item of ['index.html', 'manifest.json', 'service-worker.js', 'replayWorker.js', 'LICENSE', 'README.md', 'archives', 'www']) {
  fs.cpSync(path.join('dist', item), path.join(out, 'reader', item), { recursive: true });
}
console.log('Candlebook site assembled in _site/');
