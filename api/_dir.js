// Dealer and paikar directory ("ডিলার ও পাইকার", owner, 11 Dec 2026): a list per district of people who CHOSE to be listed, plus
// entries the admin adds by hand, with an admin "✔ যাচাইকৃত" mark. Only with STORE=supabase (Vercel Blob is never used, so no budget kind).
// Reached as /api/rate-submissions?dir=1 (no new function). One small index doc `dir.json` (project A) so a visitor's list is ONE read
// (edge cached) and never a scan of the profiles:
//   { items: [{ i, n, t, d, p, v, a, u }], bl: [{ i, n, t, d } the admin removed: they cannot list themselves again until unblocked] }
//   i = public id ('p-' + one-way hash of the profile id, so the profile id itself is never published; 'm-' + hex for hand-made rows)
//   n name, t 'dealer'|'paikar', d district (Bengali), p mobile, v 1 = verified by the admin, a 'p' profile / 'm' manual, u updated ms
// Profiles reach it through api/_profile.js (`dirSync` after the profile owner opts in or changes name/number/district, `dirDrop` when
// the profile is deleted or opts out). A changed phone number clears the verified mark. Writes: 1 per opt-in change or admin action.
//   GET  (public)  ?dir=1               -> { counts: { district: n } }          (edge cached)
//   GET  (public)  ?dir=1&d=<district>[&t=dealer|paikar] -> { items: [{ id, n, t, d, p, v }] }   verified first, then newest
//   GET  (admin)   ?dir=1&admin=1       -> every row + the blocked ids
//   POST (admin)   {action:'verify', id, v:1|0} | {action:'remove', id} | {action:'unblock', id} | {action:'add', n, t, d, p}
import { createHash, randomBytes } from 'node:crypto';
import { getDoc, putDoc, isSupabase } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';

const PATH = 'dir.json';
const MAX = 3000;
export const DIR_TYPES = ['dealer', 'paikar'];
const clean = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const dtOf = (v) => String(v || '').replace(/[^\p{L}\p{M} ]/gu, '').trim().slice(0, 20);
const phOf = (v) => { const p = String(v || '').replace(/\D/g, ''); return /^01[3-9]\d{8}$/.test(p) ? p : ''; };
const pubId = (profileId) => `p-${createHash('sha256').update(`fn-dir:${profileId}`).digest('hex').slice(0, 16)}`;
const ID_RE = /^[pm]-[a-f0-9]{16}$/;

async function load() {
  const d = await getDoc(PATH); // a failed read throws, it is never mistaken for an empty list
  return { items: Array.isArray(d?.items) ? d.items : [], bl: Array.isArray(d?.bl) ? d.bl.filter((x) => x && typeof x.i === 'string') : [] };
}
const save = (d) => putDoc(PATH, { items: d.items, bl: d.bl });

/** Called by api/_profile.js. `doc` = the stored profile ({n,k,ph,dt,ls}). Lists or updates the profile when it opted in and is a
 *  dealer/paikar with a valid number and district, otherwise removes it. Never throws (a directory problem must not break a profile). */
export async function dirSync(profileId, doc) {
  try {
    if (!isSupabase()) return;
    const i = pubId(profileId);
    const d = await load();
    const at = d.items.findIndex((x) => x.i === i);
    const ok = doc && doc.ls && DIR_TYPES.includes(doc.k) && phOf(doc.ph) && dtOf(doc.dt) && clean(doc.n, 40) && !d.bl.some((x) => x.i === i);
    if (!ok) { if (at < 0) return; d.items.splice(at, 1); return void (await save(d)); }
    const row = { i, n: clean(doc.n, 40), t: doc.k, d: dtOf(doc.dt), p: phOf(doc.ph), v: 0, a: 'p', u: Date.now() };
    if (at >= 0) {
      const old = d.items[at];
      row.v = old.v && old.p === row.p ? 1 : 0; // a new number is not what the admin verified
      if (old.n === row.n && old.t === row.t && old.d === row.d && old.p === row.p) return; // nothing changed: no write
      d.items[at] = row;
    } else {
      if (d.items.length >= MAX) return;
      d.items.push(row);
    }
    await save(d);
  } catch (err) { console.error('dir sync failed', err); }
}

export const dirDrop = (profileId) => dirSync(profileId, null);

export default async function dirHandler(req, res) {
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, items: [], counts: {} });
  try {
    if (req.method === 'GET') {
      const admin = !!req.query?.admin;
      if (admin && !(await requireAdmin(req, res))) return;
      const d = await load();
      if (admin) return res.status(200).json({ success: true, enabled: true, items: d.items, blocked: d.bl });
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
      const dt = dtOf(req.query?.d);
      if (!dt) {
        const counts = {};
        for (const x of d.items) counts[x.d] = (counts[x.d] || 0) + 1;
        return res.status(200).json({ success: true, enabled: true, counts });
      }
      const t = DIR_TYPES.includes(req.query?.t) ? req.query.t : '';
      const items = d.items.filter((x) => x.d === dt && (!t || x.t === t))
        .sort((a, b) => (b.v - a.v) || (b.u - a.u))
        .slice(0, 300)
        .map((x) => ({ id: x.i, n: x.n, t: x.t, d: x.d, p: x.p, v: x.v ? 1 : 0 }));
      return res.status(200).json({ success: true, enabled: true, items });
    }
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'method not allowed' });
    if (!(await requireAdmin(req, res))) return;
    const body = parseBody(req) || {};
    const d = await load();
    const id = String(body.id || '');
    if (body.action === 'add') {
      const n = clean(body.n, 40); const dt = dtOf(body.d); const p = phOf(body.p);
      if (!n || !dt || !p || !DIR_TYPES.includes(body.t)) return res.status(400).json({ success: false, error: 'নাম, ধরন, জেলা ও সঠিক মোবাইল নম্বর দিন' });
      if (d.items.some((x) => x.p === p && x.t === body.t)) return res.status(409).json({ success: false, error: 'এই নম্বর এই ধরনে আগেই আছে' });
      if (d.items.length >= MAX) return res.status(400).json({ success: false, error: 'তালিকা পূর্ণ' });
      d.items.push({ i: `m-${randomBytes(8).toString('hex')}`, n, t: body.t, d: dt, p, v: 1, a: 'm', u: Date.now() });
      await save(d);
      return res.status(200).json({ success: true });
    }
    if (!ID_RE.test(id)) return res.status(400).json({ success: false, error: 'bad id' });
    const at = d.items.findIndex((x) => x.i === id);
    if (body.action === 'verify') {
      if (at < 0) return res.status(404).json({ success: false, error: 'not found' });
      d.items[at] = { ...d.items[at], v: body.v ? 1 : 0 };
    } else if (body.action === 'remove') {
      const gone = at >= 0 ? d.items.splice(at, 1)[0] : null;
      if (id.startsWith('p-') && gone && !d.bl.some((x) => x.i === id)) d.bl.push({ i: id, n: gone.n, t: gone.t, d: gone.d }); // a removed profile cannot list itself again until unblocked
    } else if (body.action === 'unblock') {
      d.bl = d.bl.filter((x) => x.i !== id);
    } else return res.status(400).json({ success: false, error: 'unknown action' });
    await save(d);
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('directory failed', err);
    return res.status(500).json({ success: false, error: 'failed' });
  }
}
