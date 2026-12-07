// POST /api/update/done { serial, code, grant, books: [...] } -> records that the drive finished its update.
import { authDrive, saveDrive, json } from './lib/candle.mjs';
export default async (req) => {
  if (req.method !== 'POST') return json({ ok: false, message: 'POST only' }, 405);
  const { drive, body, error } = await authDrive(req);
  if (error) return error;
  const g = (drive.grants || []).find((x) => x.id === body.grant);
  if (!g) return json({ ok: false, message: 'Unknown update.' }, 404);
  if (!g.usedAt) g.usedAt = new Date().toISOString();
  drive.log = (drive.log || []).concat({ at: g.usedAt, event: 'done', grant: g.id, books: (body.books || []).slice(0, 40) }).slice(-50);
  await saveDrive(drive);
  return json({ ok: true, usedAt: g.usedAt });
};
export const config = { path: '/api/update/done' };
