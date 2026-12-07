// Candlebook Updates: shared helpers for the update functions (Netlify Functions + Netlify Blobs).
// A drive is identified by its serial (e.g. GD-2027.1-0001) and proven by its private update code,
// which is printed on the drive's card and stored on the drive in UPDATE-CODE.txt. Only a SHA-256
// hash of the code is stored here.
//
// Drive record (Blobs store "candle-drives", key = serial):
//   { serial, tier, codeHash, soldAt|null, grants: [ { id, kind: 'included'|'paid', from, until, startedAt|null, usedAt|null } ], log: [...] }
// A drive may update when it has a grant that is unused and not expired. Every drive gets one
// "included" grant, valid for 365 days from the sale date. A paid renewal ($20) adds a "paid" grant.
import { getStore } from '@netlify/blobs';
import { createHash, randomUUID } from 'node:crypto';
import seed from '../../../candlebook/drives-seed.json' with { type: 'json' };

export const YEAR_MS = 365 * 24 * 3600 * 1000;
export const sha256 = (s) => createHash('sha256').update(String(s).trim().toUpperCase().replace(/[^A-Z0-9]/g, '')).digest('hex');
export const json = (body, status = 200) => new Response(JSON.stringify(body, null, 2), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
});
export const drives = () => getStore({ name: 'candle-drives', consistency: 'strong' });

// Drives listed in candlebook/drives-seed.json are created on first use (no admin step needed for them).
export async function getDrive (serial) {
  const store = drives();
  let d = await store.get(serial, { type: 'json' });
  if (!d) {
    const s = seed.drives.find((x) => x.serial === serial);
    if (!s) return null;
    d = { serial: s.serial, tier: s.tier, codeHash: s.codeHash, soldAt: s.soldAt || null, grants: [], log: [] };
    if (d.soldAt) d.grants.push(includedGrant(d.soldAt));
    await store.setJSON(serial, d);
  }
  return d;
}
export const saveDrive = (d) => drives().setJSON(d.serial, d);
export function includedGrant (soldAt) {
  const from = new Date(soldAt).toISOString();
  return { id: randomUUID(), kind: 'included', from, until: new Date(Date.parse(from) + YEAR_MS).toISOString(), startedAt: null, usedAt: null };
}
export function usableGrant (d, now = Date.now()) {
  return (d.grants || []).find((g) => !g.usedAt && Date.parse(g.from) <= now && now <= Date.parse(g.until)) || null;
}
export async function readBody (req) { try { return await req.json(); } catch (e) { return {}; } }
export async function authDrive (req) {
  const b = await readBody(req);
  const serial = String(b.serial || '').trim().toUpperCase();
  if (!/^GD-\d{4}\.\d-\d{4}$/.test(serial)) return { error: json({ ok: false, reason: 'bad-serial', message: 'That serial number does not look right. It is printed on your card and in SERIAL.txt on the drive.' }, 400) };
  const d = await getDrive(serial);
  if (!d || d.codeHash !== sha256(b.code || '')) return { error: json({ ok: false, reason: 'not-recognized', message: 'We could not match that serial number and update code. Check UPDATE-CODE.txt on the drive, or contact us.' }, 403) };
  return { drive: d, body: b };
}
export function adminOK (req) {
  const pw = process.env.CANDLE_ADMIN_PASSWORD;
  const got = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  return !!pw && pw.length >= 12 && got === pw;
}
