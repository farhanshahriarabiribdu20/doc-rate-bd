// The Google profile picture beside a name, everywhere in the app (owner, 26 Dec 2026). Reached as /api/rate-submissions?av=1 (no new function, Supabase only, no Blob).
//   GET  &k=p-<public id>,d-<phone mark>,...  -> {pics:{key:[url]} or {key:[url, name]}} (max 40 keys, edge cached 5 min). Only the asked people, never a list of everybody.
//   POST {action:'set', id, auth, pic, dev[, on:1]}   this profile's picture; `on` = the owner of the picture switched it on again
//   POST {action:'off', id, auth}                     nobody sees it any more
// Docs: pfpic/<public id>.json {u,n,off,d:[phone marks]} and pfpic/d-<phone mark>.json {u,n}. The second is only for rows written before rows carried a public id: the app uses it
// only when the name on the row is the same name. Only the ADDRESS of the picture is kept (Google serves it), only Google's own profile-picture addresses are accepted.
import { getDoc, putDoc, delDocs, readDocsByKey, isSupabase } from './_store.js';
import { authProfileLite, pubId, clean } from './_dirlib.js';
import { devHash } from './_push.js';
import { noStore, parseBody } from './_lib.js';

const KEY = /^(p-[a-f0-9]{16}|d-[a-f0-9]{8})$/;
const at = (k) => `pfpic/${k}.json`;
/** Google account pictures live under /a/ (or /a-/); other googleusercontent addresses can hold anything somebody uploaded. */
export const picUrl = (u) => (/^https:\/\/lh[3-6]\.googleusercontent\.com\/a-?\/[\w\-/.]{5,280}(=[\w-]{1,30})?$/i.test(String(u || '')) ? `${String(u).replace(/=[\w-]*$/, '')}=s96-c` : '');
const hits = new Map();
const tooMany = (k, max) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 3600000); a.push(now); if (hits.size > 3000) hits.clear(); hits.set(k, a); return a.length > max; };

/** The profile is deleted: its picture goes too. Never throws. */
export async function avatarDrop(id) {
  try { const k = pubId(id); const d = await getDoc(at(k)); if (d) await delDocs([at(k), ...(d.d || []).map((m) => at(`d-${m}`))]); } catch (err) { console.error('avatar drop failed', err); }
}

export default async function handler(req, res) {
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, pics: {} });
  try {
    if (req.method === 'GET') {
      const keys = [...new Set(String(req.query?.k || '').split(','))].filter((k) => KEY.test(k)).slice(0, 40);
      const rows = keys.length ? await readDocsByKey(keys.map(at)) : [];
      const pics = {};
      for (const r of rows) { const k = r.path.slice(6, -5); if (r.data?.u && !r.data.off) pics[k] = k[0] === 'd' ? [r.data.u, r.data.n || ''] : [r.data.u]; }
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=300');
      return res.status(200).json({ success: true, enabled: true, pics });
    }
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'method' });
    const body = parseBody(req) || {};
    if (tooMany(String(body.id || ''), 30)) return res.status(429).json({ success: false, error: 'too many' });
    const pf = await authProfileLite(body.id, body.auth);
    if (!pf) return res.status(401).json({ success: false, error: 'login' });
    const i = pubId(body.id); const old = (await getDoc(at(i))) || {};
    if (body.action === 'off') {
      if (!old.off) await putDoc(at(i), { off: 1, d: old.d || [] });
      if (old.d?.length) await delDocs(old.d.map((m) => at(`d-${m}`)));
      return res.status(200).json({ success: true, i, off: 1 });
    }
    if (body.action !== 'set') return res.status(400).json({ success: false, error: 'unknown action' });
    if (old.off && body.on !== 1) return res.status(200).json({ success: true, i, off: 1 });
    const u = picUrl(body.pic); const n = clean(pf.n, 40);
    if (!u) return res.status(400).json({ success: false, error: 'bad picture' });
    const w = /^[a-z0-9]{16,40}$/.test(String(body.dev || '')) ? devHash(body.dev) : '';
    const d = [...new Set([...(old.d || []), ...(w ? [w] : [])])].slice(-5);
    if (old.off || old.u !== u || old.n !== n || d.join() !== (old.d || []).join()) {
      await putDoc(at(i), { u, n, d });
      await Promise.all(d.map((m) => putDoc(at(`d-${m}`), { u, n })));
    }
    return res.status(200).json({ success: true, i, w, u });
  } catch (err) {
    console.error('avatar failed', err);
    return res.status(500).json({ success: false, error: 'failed' }); // never an empty answer that looks like "no picture"
  }
}
