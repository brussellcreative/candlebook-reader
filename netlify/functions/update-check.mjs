// POST /api/update/check { serial, code } -> may this drive update now? If yes, returns the grant, the library
// manifest and the guide files. Add ?format=tsv for the plain-text answer the drive's shell updater reads.
import { authDrive, usableGrant, saveDrive, json as jsonOut } from './lib/candle.mjs';
import { manifest } from './lib/manifest.mjs';

export default async (req) => {
  const tsv = /(^|[?&])format=tsv/.test(new URL(req.url).search);
  const text = (body, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
  const reply = (o, status) => tsv ? text(['NO', o.reason || 'error', o.message || ''].join('\t') + '\n', status) : jsonOut(o, status);

  if (req.method !== 'POST') return reply({ ok: false, reason: 'method', message: 'POST only' }, 405);
  const { drive, error } = await authDrive(req);
  if (error) {
    if (!tsv) return error;
    const o = await error.json();
    return reply(o, error.status);
  }
  if (!drive.soldAt) {
    return reply({ ok: false, reason: 'not-activated', message: 'This drive has not been activated for updates yet. Contact us with your serial number and we will turn it on.' }, 403);
  }
  const grant = usableGrant(drive);
  if (!grant) {
    return reply({ ok: false, reason: 'no-update-left', message: 'This drive has no update available right now. Candlebook Updates are $20 a year: see candlebook.app/drives.' }, 402);
  }
  let m;
  try { m = await manifest(drive.tier === 'pillar' ? 'complete' : drive.tier); } catch (e) {
    return reply({ ok: false, reason: 'catalog', message: 'The update list is not available right now. Please try again later.' }, 503);
  }
  if (!grant.startedAt) grant.startedAt = new Date().toISOString();
  drive.log = (drive.log || []).concat({ at: new Date().toISOString(), event: 'check', grant: grant.id }).slice(-50);
  await saveDrive(drive);

  let guides = { base: '/updates/www/', files: [] };
  try { const g = await fetch(new URL('/updates/guides.json', req.url)); if (g.ok) guides = await g.json(); } catch (e) { /* guides are optional */ }

  if (tsv) {
    const lines = [['OK', grant.id, grant.kind, grant.until].join('\t')];
    for (const b of m.books) lines.push(['BOOK', b.stem, b.file, b.url, b.size, b.sha256url].join('\t'));
    for (const r of m.retired || []) lines.push(['DROP', r].join('\t'));
    for (const f of guides.files || []) lines.push(['GUIDE', f.path, new URL(guides.base + f.path, req.url).href, f.sha256].join('\t'));
    return text(lines.join('\n') + '\n');
  }
  return jsonOut({ ok: true, serial: drive.serial, tier: drive.tier, grant: { id: grant.id, kind: grant.kind, until: grant.until }, manifest: m, guides });
};
export const config = { path: '/api/update/check' };
