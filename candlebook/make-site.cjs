// Candlebook: assemble the candlebook.app site after `npm run build`.
//   /            home: safety first, then three paths (guides, open my drive, get a drive)
//   /guides/     the Candlebook safety guides, readable and printable on the web
//   /open/       how to open a Candlebook drive in the browser (the Reader), set up for offline use
//   /drives/     compare and order drives (order request form, + Chandelier waitlist)
//   /reader/     the Candlebook Reader web app
// Every page except the Reader gets the same site header (candlebook/site/header.html).
const fs = require('fs');
const path = require('path');
const out = '_site';
const site = 'candlebook/site';
fs.rmSync(out, { recursive: true, force: true });
for (const d of ['reader', 'guides', 'open', 'drives', 'update', 'start']) fs.mkdirSync(path.join(out, d), { recursive: true });

const header = fs.readFileSync(path.join(site, 'header.html'), 'utf8');
// Browser tab and home screen icons, added to every page this script writes
const icons = '<link rel="icon" href="/favicon.ico" sizes="32x32">\n<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">\n';
const withIcons = (html) => html.replace('</head>', icons + '</head>');
function withHeader (html, current) {
  const h = header.replace(`data-nav="${current}"`, `data-nav="${current}" aria-current="page"`);
  return withIcons(html).replace(/<!--HEADER:[a-z]+-->/, h);
}
function write (file, html, current) { fs.writeFileSync(path.join(out, file), withHeader(html, current)); }

for (const f of ['site.css', 'home.css', 'home.js']) fs.copyFileSync(path.join(site, f), path.join(out, f));
for (const d of ['img', 'fonts', 'icons']) fs.cpSync(path.join(site, d), path.join(out, d), { recursive: true });
fs.copyFileSync(path.join(site, 'icons', 'favicon.ico'), path.join(out, 'favicon.ico'));
write('index.html', fs.readFileSync(path.join(site, 'index.html'), 'utf8'), 'home');
write('open/index.html', fs.readFileSync(path.join(site, 'open.html'), 'utf8'), 'open');
write('update/index.html', fs.readFileSync(path.join(site, 'update.html'), 'utf8'), 'update');
write('start/index.html', fs.readFileSync(path.join(site, 'start.html'), 'utf8'), 'start');
write('drives/index.html', fs.readFileSync('candlebook/drives.html', 'utf8'), 'drives');
fs.writeFileSync(path.join(out, 'drives', 'thanks.html'), withIcons(fs.readFileSync('candlebook/thanks.html', 'utf8')));
fs.writeFileSync(path.join(out, 'drives', 'ordered.html'), withIcons(fs.readFileSync('candlebook/ordered.html', 'utf8')));

// Guides: the same task cards the Reader carries, with the site header and a link back to the guide list
fs.copyFileSync('www/candlebook/candlebook.css', path.join(out, 'candlebook.css'));
const gdir = 'www/candlebook/guides';
for (const f of fs.readdirSync(gdir).filter(n => n.endsWith('.html'))) {
  let html = fs.readFileSync(path.join(gdir, f), 'utf8');
  html = html.replace('</head>', '<link rel="stylesheet" href="/site.css">\n<style>body{max-width:none!important;padding:0!important;margin:0!important}.guide{max-width:760px;margin:0 auto;padding:20px 16px 40px}</style>\n</head>');
  html = html.replace(/<body([^>]*)>/, '<body$1>\n<!--HEADER:guides-->\n<div class="guide">');
  html = html.replace('</body>', '</div>\n</body>');
  write(path.join('guides', f), html, 'guides');
}

// Candlebook Updates: the drive's own copies of the guides (drive-style links), with SHA-256 for the updater
const crypto = require('crypto');
fs.mkdirSync(path.join(out, 'updates', 'www', 'guides'), { recursive: true });
const upd = { generatedAt: new Date().toISOString(), base: '/updates/www/', files: [] };
const addFile = (rel) => {
  const buf = fs.readFileSync(path.join('candlebook/drive-www', rel));
  fs.writeFileSync(path.join(out, 'updates', 'www', rel), buf);
  upd.files.push({ path: rel, sha256: crypto.createHash('sha256').update(buf).digest('hex'), size: buf.length });
};
addFile('candlebook.css');
for (const f of fs.readdirSync('candlebook/drive-www/guides').filter(n => n.endsWith('.html')).sort()) addFile('guides/' + f);
fs.writeFileSync(path.join(out, 'updates', 'guides.json'), JSON.stringify(upd, null, 2));

for (const item of ['index.html', 'manifest.json', 'service-worker.js', 'replayWorker.js', 'LICENSE', 'README.md', 'archives', 'www']) {
  fs.cpSync(path.join('dist', item), path.join(out, 'reader', item), { recursive: true });
}
console.log('Candlebook site assembled in _site/');
