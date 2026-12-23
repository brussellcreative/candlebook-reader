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
const footer = fs.readFileSync(path.join(site, 'footer.html'), 'utf8');
// Browser tab and home screen icons, added to every page this script writes
const icons = '<link rel="icon" href="/favicon.ico" sizes="32x32">\n<link rel="icon" href="/icons/favicon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">\n';
const withIcons = (html) => html.replace('</head>', icons + '</head>');
function withHeader (html, current) {
  const h = header.replace(`data-nav="${current}"`, `data-nav="${current}" aria-current="page"`);
  return withIcons(html).replace(/<!--HEADER:[a-z]+-->/, h).replace('<!--FOOTER-->', footer);
}
function write (file, html, current) { fs.writeFileSync(path.join(out, file), withHeader(html, current)); }

for (const f of ['site.css', 'home.css', 'drives.css', 'home.js', 'site.js']) fs.copyFileSync(path.join(site, f), path.join(out, f));
for (const d of ['img', 'fonts', 'icons']) fs.cpSync(path.join(site, d), path.join(out, d), { recursive: true });
fs.copyFileSync(path.join(site, 'icons', 'favicon.ico'), path.join(out, 'favicon.ico'));
write('index.html', fs.readFileSync(path.join(site, 'index.html'), 'utf8'), 'home');
write('open/index.html', fs.readFileSync(path.join(site, 'open.html'), 'utf8'), 'open');
write('update/index.html', fs.readFileSync(path.join(site, 'update.html'), 'utf8'), 'update');
write('start/index.html', fs.readFileSync(path.join(site, 'start.html'), 'utf8'), 'start');
write('drives/index.html', fs.readFileSync('candlebook/drives.html', 'utf8'), 'drives');
write('drives/thanks.html', fs.readFileSync('candlebook/thanks.html', 'utf8'), 'thanks');
write('drives/ordered.html', fs.readFileSync('candlebook/ordered.html', 'utf8'), 'thanks');

// Guides: the same task cards the Reader carries. Each one opens like a book from the shelf: a cloth cover in
// its subject's color, then the page, with a jump list so nobody has to scroll in a hurry.
fs.copyFileSync('www/candlebook/candlebook.css', path.join(out, 'candlebook.css'));
const gdir = 'www/candlebook/guides';
const cloth = { // guides not listed here get the ochre of the "All the safety guides" book
  red: ['someone-hurt', 'never-mix', 'plants-that-harm', 'rehydration-drink', 'medicine-basics', 'medicine-storage', 'strong-chemicals'],
  blue: ['power-outage', 'power-plan', 'radio'],
  teal: ['water', 'flood', 'bleach', 'water-filter', 'how-soap-works', 'soap', 'render-fat', 'washing-soda', 'household-acids', 'wood-ash-potash'],
  green: ['wildfire-evacuation', 'heat-and-smoke', 'winter-storm', 'earthquake', 'car-wont-start', 'plants-that-help']
};
const colorOf = (f) => Object.keys(cloth).find(c => cloth[c].includes(f.replace('.html', ''))) || 'ochre';
for (const f of fs.readdirSync(gdir).filter(n => n.endsWith('.html'))) {
  const shelf = f === 'index.html';
  let html = fs.readFileSync(path.join(gdir, f), 'utf8');
  const intro = html.match(/<body[^>]*>\s*(?:<p class="noprint">.*?<\/p>\s*)?<h1>(.*?)<\/h1>\s*(<p[ >][\s\S]*?<\/p>)/);
  if (!intro) throw new Error('Guide does not start with a title and a short line: ' + f);
  let body = html.slice(intro.index + intro[0].length, html.lastIndexOf('</body>'));
  let jump = '';
  if (!shelf) {
    const list = [];
    body = body.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, t) => { list.push(`<li><a href="#part-${list.length + 1}">${t.replace(/<\/?a[^>]*>/g, '')}</a></li>`); return `<h2 id="part-${list.length}">${t}</h2>`; });
    if (list.length > 2) jump = `<nav class="jump noprint" aria-label="On this page"><p>On this page</p><ul>${list.join('')}</ul></nav>\n`;
  }
  // A safety warning always comes first, then the jump list
  const warn = body.match(/^\s*<div class="warn">[\s\S]*?<\/div>\s*/);
  body = warn ? warn[0] + jump + body.slice(warn[0].length) : jump + body;
  const cover = `<section class="cover"><div class="wrap">${shelf ? '' : '<p class="back noprint"><a href="/guides/">All safety guides</a></p>'}<h1>${intro[1]}</h1>\n${intro[2]}${shelf ? '' : '<p class="noprint"><button class="btn" type="button" onclick="print()">Print this guide</button></p>'}</div></section><div class="edges" aria-hidden="true"></div>\n`;
  html = html.slice(0, html.indexOf('<body')).replace('</head>', '<link rel="stylesheet" href="/site.css">\n</head>') +
    `<body class="leaf ${colorOf(f)}">\n<!--HEADER:guides-->\n<main id="main">\n${cover}<div class="wrap guide${shelf ? ' shelf' : ''}">\n${body}</div>\n</main>\n<!--FOOTER-->\n</body>\n</html>\n`;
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
