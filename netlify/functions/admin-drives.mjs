// Admin API for William (Authorization: Bearer <CANDLE_ADMIN_PASSWORD>, set in Netlify environment variables).
// GET  /api/admin/drives                       -> every drive record
// POST /api/admin/drives { action, serial, ... }
//   add       { serial, tier, codeHash }      add a drive made after the seed list
//   sold      { serial, soldAt? }             record the sale or hand-off date; adds the included update
//   renew     { serial, from? }               add a paid year (one update within 365 days)
//   reset     { serial, grant }               let a grant be used again (e.g. after a failed update)
import { drives, getDrive, saveDrive, includedGrant, adminOK, readBody, json, YEAR_MS } from './lib/candle.mjs';
import { randomUUID } from 'node:crypto';
import seed from '../../candlebook/drives-seed.json' with { type: 'json' };
export default async (req) => {
  if (!adminOK(req)) return json({ ok: false, message: 'Not signed in.' }, 401);
  if (req.method === 'GET') {
    for (const s of seed.drives) await getDrive(s.serial);
    const store = drives();
    const { blobs } = await store.list();
    const all = [];
    for (const b of blobs) all.push(await store.get(b.key, { type: 'json' }));
    all.sort((a, b) => (a.serial < b.serial ? -1 : 1));
    return json({ ok: true, drives: all });
  }
  const b = await readBody(req);
  const serial = String(b.serial || '').trim().toUpperCase();
  if (b.action === 'add') {
    if (!/^GD-\d{4}\.\d-\d{4}$/.test(serial) || !/^[0-9a-f]{64}$/.test(b.codeHash || '')) return json({ ok: false, message: 'Need serial and codeHash.' }, 400);
    const d = { serial, tier: b.tier === 'complete' ? 'complete' : (b.tier === 'pillar' ? 'pillar' : 'essentials'), codeHash: b.codeHash, soldAt: null, grants: [], log: [] };
    await saveDrive(d);
    return json({ ok: true, drive: d });
  }
  const d = await getDrive(serial);
  if (!d) return json({ ok: false, message: 'No such drive.' }, 404);
  const now = new Date().toISOString();
  if (b.action === 'sold') {
    d.soldAt = new Date(b.soldAt || now).toISOString();
    if (!d.grants.some((g) => g.kind === 'included')) d.grants.push(includedGrant(d.soldAt));
  } else if (b.action === 'renew') {
    const from = new Date(b.from || now).toISOString();
    d.grants.push({ id: randomUUID(), kind: 'paid', from, until: new Date(Date.parse(from) + YEAR_MS).toISOString(), startedAt: null, usedAt: null });
  } else if (b.action === 'reset') {
    const g = d.grants.find((x) => x.id === b.grant);
    if (!g) return json({ ok: false, message: 'No such grant.' }, 404);
    g.usedAt = null; g.startedAt = null;
  } else return json({ ok: false, message: 'Unknown action.' }, 400);
  d.log = (d.log || []).concat({ at: now, event: 'admin:' + b.action }).slice(-50);
  await saveDrive(d);
  return json({ ok: true, drive: d });
};
export const config = { path: '/api/admin/drives' };
