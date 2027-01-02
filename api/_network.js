// "ফসল নেক্সা নেটওয়ার্ক" (owner, 2 Jan 2027): everybody with a profile in the app, by kind, place and name. Reached as /api/rate-submissions?nw=1 (no new function). Supabase only, no Blob.
//   GET                                                   -> {total, counts:{farmer:n,...}}   only numbers, public, edge cached 10 min
//   POST {action:'list', id, auth, t, d, q, p}            -> {items:[{id,n,t,d,co,j,c,v,me}], more}   30 a page, newest first; login needed, so nobody outside can copy the list
//   POST {action:'people', id, auth, q, p}                -> {items:[{id,n,t,d,a,me}], more}   live chat "who is active": a = seconds since last seen in the app; active first
//   POST {action:'mine', id, auth}                        -> {show, tel, can, asked, dir}   can 1 = a kind whose number may be shown
//   POST {action:'set',  id, auth, show:0|1, tel:0|1}     my own row: hide me / show my number
//   POST {action:'hide', id, auth, to}                    admin Gmail only: take a false name out (that person can not put himself back)
// There is no second list: it reads the profiles (pf/…) themselves, a few fields each, never the accounts. Flags there: nh 1 = hides himself, 2 = hidden by the admin; nc 1 / 0 = number yes / no.
// A number is NEVER in an answer here. It is opened one at a time through ?dir=1 {action:'tel'} (login, 25 a day), and only when its owner said yes: then a small row
// nettel/<public id>.json {p,k} exists (or the dealer / paikar list already had that yes). Only dealers, paikars and vets (owner, 2 Jan 2027): everybody else's number stays hidden here,
// whatever he answered before.
import { getDoc, putDoc, delDocs, queryFields, isSupabase } from './_store.js';
import { noStore, parseBody } from './_lib.js';
import { authProfileLite, pubId, clean, dtOf, phOf } from './_dirlib.js';
import { isGoogleAdmin } from './_adminGoogle.js';

const TYPES = ['farmer', 'dealer', 'paikar', 'company', 'vet', 'visitor'];
const TEL_TYPES = ['dealer', 'paikar', 'vet'];
const PAGE = 30;
const PUB_RE = /^p-[a-f0-9]{16}$/;
export const telPath = (pub) => `nettel/${pub}.json`;
const idOf = (path) => path.slice(3, -5); // pf/<id>.json
const hits = new Map();
const tooMany = (k, max) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 3600000); a.push(now); if (hits.size > 3000) hits.clear(); hits.set(k, a); return a.length > max; };
/** Rows of the dealer / paikar list by public id: who already opened the number there, and the admin's ✔. An unreadable list = nobody, never a guess. */
const dirRows = async () => { try { const d = await getDoc('dir.json'); return new Map((d?.items || []).map((x) => [x.i, x])); } catch { return new Map(); } };
const dirOpen = (x) => !!x && !!x.cl && (!x.s || !!x.o); // = isOpen in _dir.js

/** After a profile changed or was deleted (doc = null): its opened number follows. Never throws. */
export async function netSync(profileId, doc) {
  try {
    const path = telPath(pubId(profileId));
    const p = doc && doc.nc === 1 && !doc.nh && TEL_TYPES.includes(doc.k) ? phOf(doc.ph) : '';
    if (p) await putDoc(path, { p, k: doc.k }); else await delDocs([path]);
  } catch (err) { console.error('network sync failed', err); }
}

// every visible profile's key and kind, 5 minutes in memory (counts, "is this a member", admin's hide)
let all = { at: 0, rows: [] };
async function everybody(fresh) {
  if (!fresh && Date.now() - all.at < 300000) return all.rows;
  const rows = [];
  for (let offset = 0; offset < 20000; offset += 1000) {
    const r = await queryFields('pf/', ['k', 'n', 'dt', 'c'], { where: 'data->>nh=is.null', limit: 1000, offset });
    rows.push(...r); if (r.length < 1000) break;
  }
  all = { at: Date.now(), rows };
  return rows;
}
/** The number of somebody who said yes, '' otherwise (?dir=1 {action:'tel'}). Rows of the first hours have no kind: looked up once more. */
export async function netTel(pub) {
  const d = await getDoc(telPath(pub));
  if (!d?.p) return '';
  const k = d.k || (await everybody()).find((r) => pubId(idOf(r.path)) === pub)?.data.k;
  return TEL_TYPES.includes(k) ? phOf(d.p) : '';
}
/** The number in anybody's profile, ONLY for a checked admin (api/_dir.js): the operator calls his own members. */
export async function profileTel(pub) {
  for (let offset = 0; offset < 20000; offset += 1000) {
    const r = await queryFields('pf/', ['ph'], { limit: 1000, offset });
    const x = r.find((y) => pubId(idOf(y.path)) === pub);
    if (x) return phOf(x.data.ph);
    if (r.length < 1000) break;
  }
  return '';
}
/** Is this public id a visible member? (private messages, api/_dm.js) */
export const netHas = async (pub) => (await everybody()).some((r) => pubId(idOf(r.path)) === pub);

async function list(req, res, body) {
  if (tooMany(`l${body.id}`, 200)) return res.status(429).json({ success: false, error: 'একটু পরে আবার দেখুন' });
  const t = TYPES.includes(body.t) ? body.t : '';
  const d = dtOf(body.d);
  const q = clean(body.q, 30).replace(/[^\p{L}\p{M}\p{N} ]/gu, '').trim();
  const p = Math.max(0, Math.min(600, Math.round(Number(body.p) || 0)));
  const enc = encodeURIComponent;
  const where = ['data->>nh=is.null', ...(t ? [`data->>k=eq.${t}`] : []), ...(d ? [body.c ? `data->>dt=like.${enc(`*${d}`)}` : `data->>dt=eq.${enc(d)}`] : []), ...(q ? [`data->>n=ilike.${enc(`*${q}*`)}`] : [])].join('&');
  const [rows, dir] = await Promise.all([queryFields('pf/', ['n', 'k', 'dt', 'cn', 'c', 'nc'], { where, order: 'data->>c.desc.nullslast', limit: PAGE + 1, offset: p * PAGE }), dirRows()]);
  const items = rows.slice(0, PAGE).map((r) => {
    const i = pubId(idOf(r.path)); const x = dir.get(i); const co = r.data.k === 'dealer' || r.data.k === 'company' ? clean(r.data.cn || x?.co, 40) : '';
    return { id: i, n: clean(r.data.n, 40), t: TYPES.includes(r.data.k) ? r.data.k : 'visitor', d: dtOf(r.data.dt), j: Number(r.data.c) || 0, ...(co ? { co } : {}), ...(TEL_TYPES.includes(r.data.k) && (String(r.data.nc) === '1' || dirOpen(x)) ? { c: 1 } : {}), ...(x?.v ? { v: 1 } : {}), ...(idOf(r.path) === body.id ? { me: 1 } : {}) };
  }).filter((x) => x.n);
  return res.status(200).json({ success: true, items, more: rows.length > PAGE });
}

// when each logged-in person was last in the app (the usage pings, appuse/<phone>.json with p = public id), 20 s in memory
let seen = { at: 0, map: new Map() };
async function lastSeen() {
  if (Date.now() - seen.at < 20000) return seen.map;
  const rows = await queryFields('appuse/', ['p'], { where: 'data->>p=not.is.null', order: 'updated_at.desc', limit: 1000, when: true });
  const map = new Map();
  for (const r of rows) { const t = Date.parse(r.updatedAt) || 0; if (t > (map.get(r.data.p) || 0)) map.set(r.data.p, t); }
  seen = { at: Date.now(), map };
  return map;
}
async function people(req, res, body) {
  if (tooMany(`a${body.id}`, 400)) return res.status(429).json({ success: false, error: 'একটু পরে আবার দেখুন' });
  const q = clean(body.q, 30).toLowerCase(); const p = Math.max(0, Math.min(600, Math.round(Number(body.p) || 0))); const now = Date.now();
  const [rows, last] = await Promise.all([everybody(), lastSeen()]);
  const l = rows.filter((r) => r.data.n && (!q || String(r.data.n).toLowerCase().includes(q)))
    .map((r) => { const i = pubId(idOf(r.path)); return { i, r, t: idOf(r.path) === body.id ? now : last.get(i) || 0 }; })
    .sort((a, b) => b.t - a.t || (Number(b.r.data.c) || 0) - (Number(a.r.data.c) || 0));
  const items = l.slice(p * PAGE, (p + 1) * PAGE).map(({ i, r, t }) => ({ id: i, n: clean(r.data.n, 40), t: TYPES.includes(r.data.k) ? r.data.k : 'visitor', d: dtOf(r.data.dt), ...(t ? { a: Math.max(0, Math.round((now - t) / 1000)) } : {}), ...(idOf(r.path) === body.id ? { me: 1 } : {}) }));
  return res.status(200).json({ success: true, items, more: l.length > (p + 1) * PAGE });
}

export default async function networkHandler(req, res) {
  noStore(res);
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false });
  try {
    if (req.method === 'GET') {
      const counts = Object.fromEntries(TYPES.map((t) => [t, 0]));
      const rows = await everybody();
      for (const r of rows) counts[TYPES.includes(r.data.k) ? r.data.k : 'visitor'] += 1;
      res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=600');
      return res.status(200).json({ success: true, enabled: true, total: rows.length, counts });
    }
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'method' });
    const body = parseBody(req) || {};
    if (!(await authProfileLite(body.id, body.auth))) return res.status(401).json({ success: false, error: 'আগে প্রোফাইলে লগইন করুন' });
    if (body.action === 'list') return await list(req, res, body);
    if (body.action === 'people') return await people(req, res, body);
    const path = `pf/${body.id}.json`;
    if (body.action === 'mine' || body.action === 'set') {
      const doc = await getDoc(path);
      if (!doc) return res.status(404).json({ success: false, error: 'not found' });
      const x = (await dirRows()).get(pubId(body.id));
      const can = TEL_TYPES.includes(doc.k);
      const view = (o) => ({ success: true, show: o.nh ? 0 : 1, ...(o.nh === 2 ? { adm: 1 } : {}), can: can ? 1 : 0, tel: can && (o.nc === 1 || dirOpen(x)) ? 1 : 0, dir: dirOpen(x) ? 1 : 0, asked: o.nc !== undefined || o.nh !== undefined || x ? 1 : 0 });
      if (body.action === 'mine') return res.status(200).json(view(doc));
      if (tooMany(`s${body.id}`, 30)) return res.status(429).json({ success: false, error: 'অনেকবার বদলানো হয়েছে, একটু পরে চেষ্টা করুন' });
      if (body.tel && can && !phOf(doc.ph)) return res.status(400).json({ success: false, error: 'আগে প্রোফাইলে মোবাইল নম্বর দিন' });
      const next = { ...doc };
      if (body.tel !== undefined) next.nc = body.tel && can ? 1 : 0;
      if (body.show !== undefined && doc.nh !== 2) { if (body.show) delete next.nh; else next.nh = 1; }
      if (next.nc !== doc.nc || next.nh !== doc.nh) { await putDoc(path, next); await netSync(body.id, next); if (next.nh !== doc.nh) all.at = 0; }
      return res.status(200).json(view(next));
    }
    if (body.action === 'hide') {
      if (!(await isGoogleAdmin(body.id)) || !PUB_RE.test(String(body.to || ''))) return res.status(403).json({ success: false, error: 'শুধু অ্যাডমিন' });
      const r = (await everybody(true)).find((y) => pubId(idOf(y.path)) === body.to);
      const doc = r && (await getDoc(r.path));
      if (!doc) return res.status(404).json({ success: false, error: 'not found' });
      const next = { ...doc, nh: 2 };
      await putDoc(r.path, next); await netSync(idOf(r.path), next); all.at = 0;
      return res.status(200).json({ success: true });
    }
    return res.status(400).json({ success: false, error: 'unknown action' });
  } catch (err) {
    console.error('network failed', err);
    return res.status(500).json({ success: false, error: 'এখন হলো না, আবার চেষ্টা করুন' });
  }
}
