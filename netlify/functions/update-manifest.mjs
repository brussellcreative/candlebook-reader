// GET /api/update/manifest?tier=essentials|complete  (public: the library itself is free, open content)
import { manifest } from './lib/manifest.mjs';
import { json } from './lib/candle.mjs';
export default async (req) => {
  const tier = new URL(req.url).searchParams.get('tier') || 'essentials';
  try { return json(await manifest(tier)); } catch (e) { return json({ ok: false, message: String(e.message || e) }, 400); }
};
export const config = { path: '/api/update/manifest' };
