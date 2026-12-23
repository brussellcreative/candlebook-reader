// Candlebook Updates: which library files each tier should carry, resolved to the newest version
// on Kiwix's free download servers (library.kiwix.org OPDS catalog). Cached for 12 hours.
import { getStore } from '@netlify/blobs';

// The license-clean library of each tier, by file "stem" (the file name without _YYYY-MM.zim).
// Keep in step with scripts/make-go-drive.sh on the master drive.
const COMMON = [
  'appropedia_en_all_maxi',
  'cooking.stackexchange.com_en_all', 'diy.stackexchange.com_en_all', 'electronics.stackexchange.com_en_all',
  'gardening.stackexchange.com_en_all', 'ham.stackexchange.com_en_all', 'mechanics.stackexchange.com_en_all',
  'outdoors.stackexchange.com_en_all', 'sustainability.stackexchange.com_en_all',
  'openstreetmap-wiki_en_all_maxi', 'wikibooks_en_all_maxi',
  'wikipedia_en_medicine_nopic',
  'wikivoyage_en_all_nopic', 'wiktionary_en_all_nopic'
];
// Library files no longer carried (his decision December 6: no-picture WikiMed and Wikivoyage on every tier,
// for license safety). The drive updater removes these after the replacements are in place.
// Chemistry (his decision December 23): both chemistry encyclopedias are dropped because 632 images had no
// matched license. The Home Chemistry guides (www/guides) replace them and arrive with the guide update.
export const RETIRED = ['wikipedia_en_medicine_maxi', 'wikivoyage_en_all_maxi',
  'wikipedia_en_chemistry_maxi', 'candlebook_chemistry_en'];
export const TIERS = {
  essentials: [...COMMON, 'wikipedia_en_all_mini'],
  complete: [...COMMON, 'wikipedia_en_all_nopic']
};
const FLAVOURS = ['maxi', 'nopic', 'mini'];
const OPDS = 'https://library.kiwix.org/catalog/v2/entries';

function splitStem (stem) {
  const parts = stem.split('_');
  const last = parts[parts.length - 1];
  return FLAVOURS.includes(last) ? { name: parts.slice(0, -1).join('_'), flavour: last } : { name: stem, flavour: '' };
}
function entries (xml) {
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
    const e = m[1];
    const pick = (tag) => { const x = e.match(new RegExp('<' + tag + '>([^<]*)</' + tag + '>')); return x ? x[1].trim() : ''; };
    const acq = e.match(/<link[^>]*rel="http:\/\/opds-spec\.org\/acquisition\/open-access"[^>]*>/);
    const href = acq && (acq[0].match(/href="([^"]+)"/) || [])[1];
    const length = acq && (acq[0].match(/length="(\d+)"/) || [])[1];
    return { name: pick('name'), flavour: pick('flavour'), updated: pick('updated'), href: href || '', length: Number(length || 0) };
  });
}
async function resolve (stem) {
  const { name, flavour } = splitStem(stem);
  const r = await fetch(`${OPDS}?name=${encodeURIComponent(name)}&count=50`, { headers: { 'user-agent': 'Candlebook-Updates/1 (+https://candlebook.app)' } });
  if (!r.ok) throw new Error(`catalog ${r.status} for ${stem}`);
  const list = entries(await r.text()).filter((e) => e.href && (e.flavour || '') === flavour);
  if (!list.length) throw new Error(`no catalog entry for ${stem}`);
  list.sort((a, b) => (a.updated < b.updated ? 1 : -1));
  const url = list[0].href.replace(/\.meta4$/, '');
  const file = url.split('/').pop();
  if (!file.startsWith(stem + '_')) throw new Error(`catalog name mismatch for ${stem}: ${file}`);
  return { stem, file, url, size: list[0].length, sha256url: url + '.sha256' };
}
export async function manifest (tier) {
  const stems = TIERS[tier];
  if (!stems) throw new Error('unknown tier');
  const cache = getStore('candle-cache');
  const hit = await cache.get('manifest-v3-' + tier, { type: 'json' });
  if (hit && Date.now() - Date.parse(hit.generatedAt) < 12 * 3600 * 1000) return hit;
  const books = [];
  const problems = [];
  for (const stem of stems) {
    try { books.push(await resolve(stem)); } catch (e) { problems.push(String(e.message || e)); }
  }
  const m = { tier, generatedAt: new Date().toISOString(), books, retired: RETIRED, problems, guides: '/updates/guides.json' };
  if (books.length) await cache.setJSON('manifest-v3-' + tier, m);
  return m;
}
