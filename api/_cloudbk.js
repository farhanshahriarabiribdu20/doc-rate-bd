// Cloud backup of a farmer's accounts without any login ("ক্লাউড ব্যাকআপ"). Only with STORE=supabase (Vercel Blob is never used,
// so it cannot touch the 2,000-operation limit). Reached as POST /api/rate-submissions?cb=1 (no new function).
// The phone makes a secret code, encrypts the accounts with it (AES-GCM, in the browser) and sends only the ciphertext plus an
// id that is a one-way hash of the code. The server can neither read the data nor guess whose it is.
//   {action:'put', id, b}   -> stores doc `cbk/<id>.json` {b, t}   (b = base64 ciphertext, at most MAX_B chars)
//   {action:'get', id}      -> {b, t} or 404                         (POST on purpose: never cached)
//   {action:'del', id}      -> removes the copy
import { getDoc, putDoc, delDocs, isSupabase } from './_store.js';
import { noStore, parseBody } from './_lib.js';

const MAX_B = 300000; // characters of base64 (~220 KB)
const ID_RE = /^[a-f0-9]{32}$/;
const hits = new Map();
const tooMany = (k, max) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 3600000); a.push(now); hits.set(k, a); if (hits.size > 2000) hits.clear(); return a.length > max; };
const ipOf = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();

export default async function handler(req, res) {
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'POST only' });
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false });
  const body = parseBody(req);
  if (!body || !ID_RE.test(String(body.id || ''))) return res.status(400).json({ success: false, error: 'bad id' });
  const path = `cbk/${body.id}.json`;
  const ip = ipOf(req);
  try {
    if (body.action === 'put') {
      const b = typeof body.b === 'string' ? body.b : '';
      if (!b || b.length > MAX_B || !/^[A-Za-z0-9+/=_-]+$/.test(b)) return res.status(400).json({ success: false, error: 'bad data' });
      if (tooMany(`p${ip}`, 40)) return res.status(429).json({ success: false, error: 'too many' });
      await putDoc(path, { b, t: Date.now() });
      return res.status(200).json({ success: true, t: Date.now() });
    }
    if (body.action === 'get') {
      if (tooMany(`g${ip}`, 30)) return res.status(429).json({ success: false, error: 'too many' });
      const d = await getDoc(path);
      if (!d || !d.b) return res.status(404).json({ success: false, error: 'not found' });
      return res.status(200).json({ success: true, b: d.b, t: d.t || 0 });
    }
    if (body.action === 'del') {
      if (tooMany(`d${ip}`, 20)) return res.status(429).json({ success: false, error: 'too many' });
      await delDocs([path]);
      return res.status(200).json({ success: true });
    }
    return res.status(400).json({ success: false, error: 'unknown action' });
  } catch (err) {
    console.error('cloud backup failed', err);
    return res.status(500).json({ success: false, error: 'failed' }); // never "empty": the app keeps its own copy
  }
}
