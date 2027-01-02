// Dealer and paikar directory ("ডিলার ও পাইকার", owner, 11 Dec 2026): a list per district of people who CHOSE to be listed, plus
// entries the admin adds by hand, with an admin "✔ যাচাইকৃত" mark. Only with STORE=supabase (Vercel Blob is never used, so no budget kind).
// Reached as /api/rate-submissions?dir=1 (no new function). One small index doc `dir.json` (project A) so a visitor's list is ONE read
// (edge cached) and never a scan of the profiles:
//   { items: [{ i, n, t, d, p, v, a, u, cl, k }], bl: [{ i, n, t, d } the admin removed: they cannot list themselves again until unblocked] }
//   i = public id ('p-' + one-way hash of the profile id, so the profile id itself is never published; 'm-' + hex for hand-made rows)
//   cl 1 = the owner allows logged-in users to open the number (call / WhatsApp), k 1 = trap row (admin: a number nobody should call)
//   n name, t 'dealer'|'paikar', d district (Bengali), p mobile, v 1 = verified by the admin, a 'p' profile / 'm' manual, u updated ms
// Profiles reach it through api/_profile.js (`dirSync` after the profile owner opts in or changes name/number/district, `dirDrop` when
// the profile is deleted or opts out). A changed phone number clears the verified mark. Writes: 1 per opt-in change or admin action.
//   GET  (public)  ?dir=1               -> { counts: { district: n } }          (edge cached)
//   GET  (public)  ?dir=1&all=1 -> the same for every district (newest 300)
//   POST (logged-in profile) {action:'self'|'mine'|'selfdel', id, auth, ...}: add / read / remove the caller's own row (flag `s`)
//   GET  (public)  ?dir=1&d=<district>[&t=dealer|paikar] -> { items: [{ id, n, t, d, p, v }] }   verified first, then newest
//   GET  (admin)   ?dir=1&admin=1       -> every row + the blocked ids
//   POST (admin)   {action:'verify', id, v:1|0} | {action:'remove', id} | {action:'unblock', id} | {action:'add', n, t, d, p}
import { DISTRICTS } from '../src/data/districts.js';
import { later, notifyNew } from './_activity.js';
import { randomBytes } from 'node:crypto';
import { getDoc, putDoc, isSupabase } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { clean, dtOf, phOf, pubId, maskPhone, authProfile } from './_dirlib.js';
import { netTel, profileTel } from './_network.js';
import { isGoogleAdmin } from './_adminGoogle.js';

const PATH = 'dir.json';
const TRAP = 'dir-traps.json'; // who opened a trap row's number: [{ i, who, t }] (max 50)
const MAX = 3000;
export const DIR_TYPES = ['dealer', 'paikar'];
const dayKey = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const reveals = new Map(); // profile id -> { day, who: Set }: whose numbers were opened today (memory only, no writes)
const REVEAL_MAX = 25;
const ID_RE = /^[pm]-[a-f0-9]{16}$/;
/** May this row's number be opened? Only when its owner said so: `cl` on a profile row was always a tick of that person; on a row added by
 *  hand (`s`) it was set without asking until 1 Jan 2027, so there `o` (asked and agreed) is needed too. Admin rows: the admin's own doing. */
const isOpen = (x) => !!x.cl && (!x.s || !!x.o);

const tellNew = (row) => notifyNew('dir', { title: '🤝 তালিকায় নতুন '+(row.t === 'dealer' ? 'ডিলার' : 'পাইকার'), body: `${row.d}${DISTRICTS.includes(row.d) ? ' জেলা' : ''} থেকে যুক্ত হয়েছেন` }).catch((err) => console.error('dir note failed', err));

async function load() {
  const d = await getDoc(PATH); // a failed read throws, it is never mistaken for an empty list
  return { items: Array.isArray(d?.items) ? d.items : [], bl: Array.isArray(d?.bl) ? d.bl.filter((x) => x && typeof x.i === 'string') : [] };
}
/** 'dealer' / 'paikar' when this (already checked) profile stands in the list, else ''. THROWS when the list cannot be read. */
export const dirTypeOf = async (profileId) => { const i = pubId(profileId); const x = (await load()).items.find((r) => r.i === i); return x && DIR_TYPES.includes(x.t) ? x.t : ''; };
const save = (d) => putDoc(PATH, { items: d.items, bl: d.bl });

/** Called by api/_profile.js. `doc` = the stored profile ({n,k,ph,dt,ls}). Lists or updates the profile when it opted in and is a
 *  dealer/paikar with a valid number and district, otherwise removes it. Never throws (a directory problem must not break a profile). */
export async function dirSync(profileId, doc, show) {
  try {
    if (!isSupabase()) return;
    const i = pubId(profileId);
    const d = await load();
    const at = d.items.findIndex((x) => x.i === i);
    if (at >= 0 && d.items[at].s && show !== undefined && isOpen(d.items[at]) !== !!show) { // the number switch in "আমার প্রোফাইল" works for this row too
      const { o, cl, ...x } = d.items[at];
      d.items[at] = { ...x, ...(show ? { cl: 1, o: 1 } : {}) };
      return void (await save(d));
    }
    if (at >= 0 && d.items[at].s) return; // the person added this row by hand ("আমার নাম যোগ করুন"): the profile opt-in must not overwrite or remove it
    const ok = doc && doc.ls && DIR_TYPES.includes(doc.k) && phOf(doc.ph) && dtOf(doc.dt) && clean(doc.n, 40) && !d.bl.some((x) => x.i === i);
    if (!ok) { if (at < 0) return; d.items.splice(at, 1); return void (await save(d)); }
    const row = { i, n: clean(doc.n, 40), t: doc.k, d: dtOf(doc.dt), p: phOf(doc.ph), v: 0, a: 'p', u: Date.now(), ...(doc.k === 'dealer' && clean(doc.cn, 40) ? { co: clean(doc.cn, 40) } : {}), ...(doc.cl ? { cl: 1 } : {}) };
    if (at >= 0) {
      const old = d.items[at];
      row.v = old.v && old.p === row.p ? 1 : 0; // a new number is not what the admin verified
      if (old.n === row.n && old.t === row.t && old.d === row.d && old.p === row.p && (old.co || '') === (row.co || '') && !!old.cl === !!row.cl) return; // nothing changed: no write
      if (old.n === row.n && old.t === row.t && old.d === row.d && old.p === row.p) row.u = old.u; // only the number switch: not a "new" row
      d.items[at] = row;
    } else {
      if (d.items.length >= MAX) return;
      d.items.push(row);
    }
    await save(d);
    if (at < 0) await tellNew(row);
  } catch (err) { console.error('dir sync failed', err); }
}

export const dirDrop = (profileId) => dirSync(profileId, null);

/** POST {action:'tel', id, auth, to}: a logged-in profile opens ONE number (only when its owner allowed it), of at most 25 people a day.
 *  The admin gets every member's number without a limit: he runs the app and has to reach them (owner, 2 Jan 2027). */
async function reveal(req, res, body) {
  const me = await authProfile(body.id, body.auth);
  if (!me) return res.status(401).json({ success: false, error: 'login' });
  const day = dayKey();
  const to = String(body.to || '');
  const was = reveals.get(body.id);
  const who = was && was.day === day ? was.who : new Set();
  const adm = await isGoogleAdmin(body.id).catch(() => false);
  if (!adm && who.size >= REVEAL_MAX && !who.has(to)) return res.status(429).json({ success: false, error: 'limit' });
  const d = await load();
  const x = d.items.find((y) => y.i === to);
  let p = x && isOpen(x) ? x.p : '';
  if (!p && /^p-[a-f0-9]{16}$/.test(to)) p = await netTel(to) || (adm ? await profileTel(to) : ''); // somebody of the network who said yes (api/_network.js)
  if (!p) return res.status(404).json({ success: false, error: 'not found' });
  who.add(to);
  if (reveals.size > 5000) reveals.clear();
  reveals.set(body.id, { day, who });
  if (x?.k) { // a trap row: remember who opened it (rare, 1 small write)
    try {
      const t = (await getDoc(TRAP)) || { log: [] };
      t.log = [{ i: x.i, who: pubId(body.id), n: me.n || '', t: Date.now() }, ...(t.log || [])].slice(0, 50);
      await putDoc(TRAP, t);
    } catch (err) { console.error('trap log failed', err); }
  }
  return res.status(200).json({ success: true, p, left: Math.max(0, REVEAL_MAX - who.size) });
}

const selfHits = new Map(); // profile id -> [ms]: self-add changes in the last hour (memory only)
/** POST {action:'self', id, auth, n, t, d, p, cl} adds or updates the caller's own row; {action:'mine', id, auth} reads it; {action:'selfdel', id, auth} removes it.
 *  One row per profile (public id = pubId(profile), so "মেসেজ" works too), flagged `s`. The number is never in the public list (masked), as for every row. */
async function selfRow(req, res, body) {
  const me = await authProfile(body.id, body.auth);
  if (!me) return res.status(401).json({ success: false, error: 'login' });
  const i = pubId(body.id);
  const d = await load();
  const at = d.items.findIndex((x) => x.i === i);
  if (body.action === 'mine') {
    const x = at >= 0 ? d.items[at] : null;
    return res.status(200).json({ success: true, row: x ? { n: x.n, t: x.t, d: x.d, p: x.p, co: x.co || '', cl: isOpen(x) ? 1 : 0, s: x.s ? 1 : 0 } : null });
  }
  const now = Date.now();
  const hits = (selfHits.get(body.id) || []).filter((t) => now - t < 3600000);
  if (hits.length >= 10) return res.status(429).json({ success: false, error: 'অনেকবার বদলানো হয়েছে, একটু পরে চেষ্টা করুন' });
  selfHits.set(body.id, [...hits, now]);
  if (selfHits.size > 5000) selfHits.clear();
  if (body.action === 'selfdel') {
    if (at < 0) return res.status(200).json({ success: true });
    d.items.splice(at, 1);
    await save(d);
    return res.status(200).json({ success: true });
  }
  const n = clean(body.n, 40); const dt = dtOf(body.d); const p = phOf(body.p);
  const co = body.t === 'dealer' ? clean(body.co, 40) : '';
  if (body.t === 'dealer' && co.length < 2) return res.status(400).json({ success: false, error: 'কোন কোম্পানির ডিলার তা লিখুন' });
  if (!n || n.length < 2 || !dt || !p || !DIR_TYPES.includes(body.t)) return res.status(400).json({ success: false, error: 'নাম, ধরন, জেলা ও সঠিক মোবাইল নম্বর দিন' });
  if (d.bl.some((x) => x.i === i)) return res.status(403).json({ success: false, error: 'এই প্রোফাইল তালিকায় যোগ করা যাচ্ছে না' });
  if (d.items.some((x) => x.i !== i && x.p === p && x.t === body.t)) return res.status(409).json({ success: false, error: 'এই নম্বর এই ধরনে আগেই আছে' });
  const old = at >= 0 ? d.items[at] : null;
  if (!old && d.items.length >= MAX) return res.status(400).json({ success: false, error: 'তালিকা পূর্ণ' });
  const row = { i, n, t: body.t, d: dt, p, v: old && old.p === p ? (old.v ? 1 : 0) : 0, a: 'p', s: 1, u: now, ...(body.cl === true ? { o: 1 } : {}), ...(co ? { co } : {}), ...(body.cl === false ? {} : { cl: 1 }) };
  const same = old && old.n === row.n && old.t === row.t && old.d === row.d && old.p === row.p && (old.co || '') === (row.co || '');
  if (same && old.s && !!old.cl === !!row.cl && !!old.o === !!row.o) return res.status(200).json({ success: true });
  if (same) row.u = old.u; // only the number switch changed: not a "new" row
  if (old) d.items[at] = row; else d.items.push(row);
  await save(d);
  if (!old) await later(req, () => tellNew(row));
  return res.status(200).json({ success: true });
}

export default async function dirHandler(req, res) {
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, items: [], counts: {} });
  try {
    if (req.method === 'GET') {
      const admin = !!req.query?.admin;
      if (admin && !(await requireAdmin(req, res))) return;
      const d = await load();
      if (admin) return res.status(200).json({ success: true, enabled: true, items: d.items, blocked: d.bl, traps: (await getDoc(TRAP) || {}).log || [] });
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
      const dt = dtOf(req.query?.d);
      const all = !!req.query?.all;
      if (!dt && !all) {
        const counts = {};
        for (const x of d.items) counts[x.d] = (counts[x.d] || 0) + 1;
        return res.status(200).json({ success: true, enabled: true, counts });
      }
      const t = DIR_TYPES.includes(req.query?.t) ? req.query.t : '';
      const items = d.items.filter((x) => (all || x.d === dt || x.d.endsWith(`, ${dt}`)) && (!t || x.t === t))
        .sort((a, b) => (b.v - a.v) || (b.u - a.u))
        .slice(0, 300)
        .map((x) => ({ id: x.i, n: x.n, t: x.t, d: x.d, co: x.co || '', pm: maskPhone(x.p), c: isOpen(x) ? 1 : 0, m: x.a === 'p' ? 1 : 0, ...(Date.now() - (Number(x.u) || 0) < 2 * 86400e3 ? { nw: 1 } : {}), v: x.v ? 1 : 0 })); // the number itself is never in the list
      return res.status(200).json({ success: true, enabled: true, items });
    }
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'method not allowed' });
    const body = parseBody(req) || {};
    if (body.action === 'tel') return reveal(req, res, body);
    if (body.action === 'self' || body.action === 'mine' || body.action === 'selfdel') return selfRow(req, res, body);
    if (!(await requireAdmin(req, res))) return;
    const d = await load();
    const id = String(body.id || '');
    if (body.action === 'add') {
      const n = clean(body.n, 40); const dt = dtOf(body.d); const p = phOf(body.p);
      if (!n || !dt || !p || !DIR_TYPES.includes(body.t)) return res.status(400).json({ success: false, error: 'নাম, ধরন, জেলা ও সঠিক মোবাইল নম্বর দিন' });
      if (d.items.some((x) => x.p === p && x.t === body.t)) return res.status(409).json({ success: false, error: 'এই নম্বর এই ধরনে আগেই আছে' });
      if (d.items.length >= MAX) return res.status(400).json({ success: false, error: 'তালিকা পূর্ণ' });
      d.items.push({ i: `m-${randomBytes(8).toString('hex')}`, n, t: body.t, d: dt, p, v: 1, a: 'm', u: Date.now(), cl: 1, ...(body.k ? { k: 1 } : {}) });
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
