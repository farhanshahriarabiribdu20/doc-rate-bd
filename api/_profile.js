// User profiles without SMS or Gmail ("প্রোফাইল"): name + mobile number + the user's own PIN. Only with STORE=supabase (Vercel Blob is
// never used). Reached as POST /api/rate-submissions?pf=1 (no new function).
// Everything secret is made in the browser: the PIN never reaches the server. The phone derives an "auth" token from phone+PIN and
// a data key K that encrypts the farmer's accounts; K is stored wrapped twice (by the PIN and by a recovery code), so the server
// can neither read the accounts nor the PIN. The mobile number is NOT stored, only a one-way id made from it.
//   {action:'reg',   id,name,type,auth,rauth,wp,wr}        new profile (409 when the id exists)
//   {action:'login', id,auth}                               -> {name,type,wp,b,t}
//   {action:'put',   id,auth,b}                             saves the encrypted accounts
//   {action:'rec1',  id,rauth}                              -> {name,type,wr,b}   (forgot PIN: step 1)
//   {action:'rec2',  id,rauth,auth,wp}                      sets a new PIN        (forgot PIN: step 2)
//   {action:'del',   id,auth}                               removes the profile
//   {action:'exists',id,ticket}                             (Google profiles only) -> {exists}
//   {action:'gin',   id,ticket}                             Google, no PIN (owner, 5 Dec 2026): -> {exists, name,type,auth,k,b} or {exists,pin:true}
//   {action:'greg',  id,ticket,name,type,ph,dt,ls}          Google, no PIN: new profile -> {auth,k}   (ls = 'show me in the dealer/paikar list')
//   {action:'dir',   id,auth,on}                            dealer/paikar list opt-in on/off (api/_dir.js keeps the public list)
// A no-PIN Google profile keeps its auth token (gauth) and data key (gk) on the server, so the Google login alone opens it on any
// phone. The server can therefore read those accounts (unlike PIN profiles); the owner chose fewer steps over that.
// Wrong PIN: 5 misses lock the profile for 15 minutes, doubling each further miss (at most one day).
import { phoneAny } from './_phone.js';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { getDoc, putDoc, delDocs, isSupabase } from './_store.js';
import { avatarDrop } from './_avatar.js';
import { noStore, parseBody } from './_lib.js';
import { isGoogleAdmin } from './_adminGoogle.js';
import { ticketOk, ticketDrop } from './_google.js';
import { dtOf } from './_dirlib.js';
import { dropOrders } from './_orders.js';
import { dropMed } from './_medshop.js';
import { dropPaid } from './_paidbooks.js';
import { dirSync, dirDrop, DIR_TYPES } from './_dir.js';
import { netSync } from './_network.js';

const contactOf = (body) => {
  const ph = phoneAny(body.ph);
  const dt = dtOf(body.dt);
  return { ...(ph ? { ph } : {}), ...(dt ? { dt } : {}) };
};

const TYPES = ['farmer', 'dealer', 'paikar', 'company', 'vet', 'visitor'];
const MAX_B = 300000;
const ID_RE = /^(g-)?[a-f0-9]{32}$/; // "g-" = Google profile (api/_google.js): reg/login/recovery also need the Google ticket
const TOK_RE = /^[a-f0-9]{64}$/;
const WRAP_RE = /^[A-Za-z0-9+/=]{20,400}$/;
const hits = new Map();
const tooMany = (k, max) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 3600000); a.push(now); hits.set(k, a); if (hits.size > 3000) hits.clear(); return a.length > max; };
const ipOf = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();
const sha = (s) => createHash('sha256').update(s).digest('hex');
const same = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const clean = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');

// checks a token against the stored hash, with the lock-out; returns 'ok' | 'bad' | 'locked' (and records the miss).
// The PIN and the recovery code keep separate counters, so wrong PINs can never lock the owner out of recovery.
async function check(path, doc, field, token) {
  const [fk, lk] = field === 'a' ? ['f', 'lu'] : ['rf', 'rlu'];
  const now = Date.now();
  if (doc[lk] && doc[lk] > now) return { r: 'locked', wait: Math.ceil((doc[lk] - now) / 60000) };
  const ok = TOK_RE.test(token || '') && same(sha(token + doc.s), doc[field]);
  if (ok) { if (doc[fk]) await putDoc(path, { ...doc, [fk]: 0, [lk]: 0 }); return { r: 'ok' }; }
  const f = (doc[fk] || 0) + 1;
  const lu = f >= 5 ? now + Math.min(15 * 2 ** (f - 5), 1440) * 60000 : 0;
  await putDoc(path, { ...doc, [fk]: f, [lk]: lu });
  return { r: lu ? 'locked' : 'bad', wait: lu ? Math.ceil((lu - now) / 60000) : 0, left: Math.max(0, 5 - f) };
}

export default async function handler(req, res) {
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'POST only' });
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false });
  const body = parseBody(req);
  if (!body || !ID_RE.test(String(body.id || ''))) return res.status(400).json({ success: false, error: 'bad id' });
  const path = `pf/${body.id}.json`;
  const ip = ipOf(req);
  const act = body.action;
  try {
    if (body.id.startsWith('g-') && ['reg', 'login', 'rec1', 'rec2', 'exists', 'gin', 'greg'].includes(act) && !(await ticketOk(body.id, body.ticket))) return res.status(403).json({ success: false, error: 'google' });
    if (act === 'exists') return res.status(200).json({ success: true, exists: !!(await getDoc(path)) });
    if (act === 'gin' || act === 'greg') {
      if (!body.id.startsWith('g-')) return res.status(400).json({ success: false, error: 'bad id' });
      if (tooMany(`g${ip}`, 300)) return res.status(429).json({ success: false, error: 'too many' });
      const doc = await getDoc(path);
      if (act === 'gin') {
        if (!doc) return res.status(200).json({ success: true, exists: false });
        let d = doc;
        if (!doc.gauth || !doc.gk) {
          // Old Google profile made with a PIN: Google already proved who this is, so drop the PIN (owner, 5 Dec 2026).
          // The PIN-encrypted copy cannot be read without the PIN; it is kept aside (ob/wp), the phone's own accounts are uploaded afresh.
          const gauth = randomBytes(32).toString('hex'), gk = randomBytes(32).toString('base64');
          d = { ...doc, gauth, gk, a: sha(gauth + doc.s), ob: doc.b || doc.ob || '', b: '', f: 0, lu: 0, t: Date.now() };
          await putDoc(path, d);
        }
        await ticketDrop(body.ticket);
        return res.status(200).json({ success: true, exists: true, name: d.n, type: d.k, ph: d.ph || '', dt: d.dt || '', cn: d.cn || '', ls: d.ls ? 1 : 0, cl: d.cl ? 1 : 0, auth: d.gauth, k: d.gk, b: d.b || '', t: d.t || 0, ...(await isGoogleAdmin(body.id).catch(() => false) ? { adm: 1 } : {}) });
      }
      const name = clean(body.name, 40);
      if (!name || !TYPES.includes(body.type)) return res.status(400).json({ success: false, error: 'bad data' });
      if (doc) return res.status(409).json({ success: false, error: 'exists' });
      const c = contactOf(body);
      if (!c.ph || !c.dt) return res.status(400).json({ success: false, error: 'bad data' });
      if (body.type === 'dealer' && clean(body.cn, 40).length < 2) return res.status(400).json({ success: false, error: 'কোন কোম্পানির ডিলার তা লিখুন' });
      const s = randomBytes(12).toString('hex'), gauth = randomBytes(32).toString('hex'), gk = randomBytes(32).toString('base64');
      const ls = body.ls === true && DIR_TYPES.includes(body.type) ? 1 : 0;
      const fresh = { n: name, k: body.type, s, a: sha(gauth + s), gauth, gk, ph: c.ph, dt: c.dt, ...((body.type === 'company' || body.type === 'dealer') && clean(body.cn, 40) ? { cn: clean(body.cn, 40) } : {}), ...(ls ? { ls } : {}), ...(ls && body.cl === true ? { cl: 1 } : {}), b: '', f: 0, lu: 0, c: Date.now(), t: Date.now() };
      await putDoc(path, fresh);
      if (ls) await dirSync(body.id, fresh);
      await ticketDrop(body.ticket);
      return res.status(200).json({ success: true, auth: gauth, k: gk });
    }
    if (act === 'reg') {
      if (tooMany(`r${ip}`, 12)) return res.status(429).json({ success: false, error: 'too many' });
      const name = clean(body.name, 40);
      if (!name || !TYPES.includes(body.type) || !TOK_RE.test(body.auth || '') || !TOK_RE.test(body.rauth || '') || !WRAP_RE.test(body.wp || '') || !WRAP_RE.test(body.wr || '')) return res.status(400).json({ success: false, error: 'bad data' });
      if (await getDoc(path)) return res.status(409).json({ success: false, error: 'exists' });
      const s = randomBytes(12).toString('hex');
      await putDoc(path, { n: name, k: body.type, s, a: sha(body.auth + s), ra: sha(body.rauth + s), wp: body.wp, wr: body.wr, b: '', f: 0, lu: 0, c: Date.now(), t: Date.now() });
      if (body.ticket) await ticketDrop(body.ticket);
      return res.status(200).json({ success: true });
    }
    // uploads are counted per profile: many phones share one mobile-network address
    if (act === 'put' ? tooMany(`p${body.id}`, 60) || tooMany(`P${ip}`, 1500) : tooMany(`l${body.id}`, 60) || tooMany(`l${ip}`, 600)) return res.status(429).json({ success: false, error: 'too many' });
    const doc = await getDoc(path);
    if (!doc) return res.status(404).json({ success: false, error: 'not found' });
    if (act === 'setc') {
      const c = contactOf(body);
      if (!c.ph || !c.dt) return res.status(400).json({ success: false, error: 'bad data' });
      const ck = await check(path, doc, 'a', body.auth);
      if (ck.r !== 'ok') return res.status(ck.r === 'locked' ? 423 : 401).json({ success: false, error: ck.r, wait: ck.wait || 0, left: ck.left ?? 0 });
      const next = { ...doc, ph: c.ph, dt: c.dt };
      await putDoc(path, next);
      if (doc.ls) await dirSync(body.id, next);
      if (doc.nc === 1 && doc.ph !== c.ph) await netSync(body.id, next);
      return res.status(200).json({ success: true });
    }
    if (act === 'dir') {
      const ck = await check(path, doc, 'a', body.auth);
      if (ck.r !== 'ok') return res.status(ck.r === 'locked' ? 423 : 401).json({ success: false, error: ck.r, wait: ck.wait || 0, left: ck.left ?? 0 });
      if (!DIR_TYPES.includes(doc.k)) return res.status(400).json({ success: false, error: 'bad type' });
      if (body.on && (!doc.ph || !doc.dt)) return res.status(400).json({ success: false, error: 'number' });
      const next = { ...doc, ls: body.on ? 1 : 0, ...(body.cl === undefined ? {} : { cl: body.cl ? 1 : 0 }) };
      if (!body.on) delete next.cl;
      if (!!doc.ls !== !!next.ls || !!doc.cl !== !!next.cl) await putDoc(path, next);
      await dirSync(body.id, next, body.cl === undefined ? undefined : !!body.cl);
      return res.status(200).json({ success: true, ls: next.ls });
    }
    if (act === 'login' || act === 'put' || act === 'del') {
      const c = await check(path, doc, 'a', body.auth);
      if (c.r !== 'ok') return res.status(c.r === 'locked' ? 423 : 401).json({ success: false, error: c.r, wait: c.wait || 0, left: c.left ?? 0 });
      if (act === 'login') return res.status(200).json({ success: true, name: doc.n, type: doc.k, wp: doc.wp, b: doc.b || '', t: doc.t || 0 });
      if (act === 'del') { await delDocs([path]); await avatarDrop(body.id); await dropOrders(body.id); await dropMed(body.id); await dropPaid(body.id); await netSync(body.id, null); if (doc.ls) await dirDrop(body.id); return res.status(200).json({ success: true }); }
      const b = typeof body.b === 'string' ? body.b : '';
      if (!b || b.length > MAX_B || !/^[A-Za-z0-9+/=_-]+$/.test(b)) return res.status(400).json({ success: false, error: 'bad data' });
      const t = Date.now();
      // keep: this phone could not open the stored copy, so that copy is set aside (ob), never lost
      await putDoc(path, { ...doc, ...(body.keep && doc.b ? { ob: doc.b } : {}), b, t });
      return res.status(200).json({ success: true, t });
    }
    if (act === 'rec1' || act === 'rec2') {
      const c = await check(path, doc, 'ra', body.rauth);
      if (c.r !== 'ok') return res.status(c.r === 'locked' ? 423 : 401).json({ success: false, error: c.r, wait: c.wait || 0, left: c.left ?? 0 });
      if (act === 'rec1') return res.status(200).json({ success: true, name: doc.n, type: doc.k, wr: doc.wr, b: doc.b || '' });
      if (!TOK_RE.test(body.auth || '') || !WRAP_RE.test(body.wp || '')) return res.status(400).json({ success: false, error: 'bad data' });
      await putDoc(path, { ...doc, a: sha(body.auth + doc.s), wp: body.wp, f: 0, lu: 0, rf: 0, rlu: 0 });
      return res.status(200).json({ success: true });
    }
    return res.status(400).json({ success: false, error: 'unknown action' });
  } catch (err) {
    console.error('profile failed', err);
    return res.status(500).json({ success: false, error: 'failed' });
  }
}
