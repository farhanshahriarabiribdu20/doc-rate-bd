// In-app messages between app users (owner, 11 Dec 2026): a farmer writes to a dealer / paikar from the directory WITHOUT any phone
// number being shown, and the dealer answers from the same screen. Reached as /api/rate-submissions?dm=1 (no new function).
// Only with STORE=supabase (Vercel Blob is never used). One message = one small row `dm/<recipient public id>/<13-digit ms>-<hex>.json`
// (project B through SUPABASE2_PREFIXES; the keys sort by time, so a box is ONE ranged read). The public id is `pubId(profileId)`
// from api/_dirlib.js, the same one the directory publishes, so nobody is ever addressed by profile id or number.
// Every call carries the profile id + the phone's own auth token (see authProfile): no profile, no messages.
//   {action:'send',  id,auth,to,text,sp,re?,website}  -> {success,mid}   sp = also send my number (the sender's own choice)
//   {action:'inbox', id,auth}                         -> {success,items:[{mid,f,fn,ft,fd,text,ph,re,t}]} newest first (max 60)
//   {action:'del',   id,auth,mid}                     -> removes one message from my box
// Limits (memory, no writes): 15 messages a day and 3 to the same person a day per profile, 60 calls an hour per network; no links;
// no repeated text; a message to somebody who is not in the directory is only allowed as a reply to a message in my own box.
// Messages older than 30 days are deleted (10 % of sends and inbox reads clean the box that is being touched).
import { netHas } from './_network.js';
import { randomBytes } from 'node:crypto';
import { getDoc, putDoc, delDocs, delDocsBefore, readDocsRange, isSupabase } from './_store.js';
import { noStore, parseBody } from './_lib.js';
import { isGoogleAdmin, tagOf } from './_adminGoogle.js';
import { later, notifyProfile } from './_activity.js';
import { clean, phOf, pubId, authProfile } from './_dirlib.js';

const KEEP_DAYS = 30;
const BOX = (pid) => `dm/${pid}/`;
const PUB_RE = /^p-[a-f0-9]{16}$/;
const MID_RE = /^\d{13}-[a-f0-9]{6}$/;
const LINK_RE = /(https?:|www\.|t\.me|wa\.me|\.com\b|\.xyz\b|\.net\b|\.bd\b)/i;
const day = () => new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
const sent = new Map(); // `${day}:${me}` -> { n, to: {pid: n}, last: text }
const hits = new Map();
const ipOf = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();
const tooMany = (k, max) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 3600000); a.push(now); hits.set(k, a); if (hits.size > 5000) hits.clear(); return a.length > max; };

// somebody who wrote in the live chat during the last 7 days can be written to privately (their chat rows carry the same public id)
async function chatHas(pid) {
  const rows = await readDocsRange('ratechat/', { limit: 400 });
  return rows.some((r) => r.data && r.data.pid === pid);
}
async function wantedHas(pid) {
  const rows = await readDocsRange('wanted/', { limit: 200 });
  return rows.some((r) => r.data && r.data.pid === pid);
}
// somebody who tapped "আগ্রহী" on an ad can be answered by its seller
async function interestHas(pid) {
  const rows = await readDocsRange('piccom/i-', { limit: 200 });
  return rows.some((r) => r.data && r.data.pid === pid);
}
async function dirHas(pid) {
  const d = await getDoc('dir.json');
  return Array.isArray(d?.items) && d.items.some((x) => x.i === pid && x.a === 'p');
}
const midOf = (path) => path.split('/').pop().replace(/\.json$/, '');

async function sweep(pid) {
  try { await delDocsBefore(BOX(pid), `${BOX(pid)}${Date.now() - KEEP_DAYS * 86400000}`); } catch (err) { console.error('dm sweep failed', err); }
}

export default async function dmHandler(req, res) {
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'POST only' });
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, items: [] });
  try {
    const body = parseBody(req) || {};
    if (tooMany(`dm${ipOf(req)}`, 1500)) return res.status(429).json({ success: false, error: 'too many' });
    const me = await authProfile(body.id, body.auth);
    if (!me) return res.status(401).json({ success: false, error: 'login' });
    const mine = pubId(body.id);

    if (body.action === 'inbox') {
      const rows = await readDocsRange(BOX(mine), { limit: 60 }); // a failed read throws: never shown as "no messages"
      if (Math.random() < 0.1) await sweep(mine);
      const cut = Date.now() - KEEP_DAYS * 86400000;
      const items = rows.map((r) => ({ mid: midOf(r.path), ...r.data })).filter((x) => Number(x.t) > cut).reverse()
        .map((x) => ({ mid: x.mid, f: x.f, fn: x.fn, ft: x.ft, fd: x.fd, text: x.text, ph: x.ph || '', re: x.re || '', t: x.t }));
      return res.status(200).json({ success: true, enabled: true, me: mine, ...(await isGoogleAdmin(body.id).catch(() => false) ? { adm: 1 } : {}), items });
    }

    if (body.action === 'del') {
      if (!MID_RE.test(String(body.mid || ''))) return res.status(400).json({ success: false, error: 'bad id' });
      await delDocs([`${BOX(mine)}${body.mid}.json`]);
      return res.status(200).json({ success: true });
    }

    if (body.action === 'send') {
      if (body.website) return res.status(200).json({ success: true }); // honeypot
      const to = String(body.to || '');
      const text = clean(body.text, 300);
      if (!PUB_RE.test(to) || to === mine) return res.status(400).json({ success: false, error: 'bad data' });
      if (text.length < 2) return res.status(400).json({ success: false, error: 'বার্তা লিখুন' });
      if (LINK_RE.test(text)) return res.status(400).json({ success: false, error: 'বার্তায় লিংক দেওয়া যাবে না' });
      const re = MID_RE.test(String(body.re || '')) ? String(body.re) : '';
      // the receiver must be listed in the directory, or have written in the live chat lately, or this must be an answer to a message in my own box from that person
      let allowed = await dirHas(to);
      if (!allowed) allowed = await chatHas(to);
      if (!allowed) allowed = await wantedHas(to);
      if (!allowed) allowed = await interestHas(to);
      if (!allowed) allowed = await netHas(to); // everybody who is visible in the network
      if (!allowed && re) { const orig = await getDoc(`${BOX(mine)}${re}.json`); allowed = !!orig && orig.f === to; }
      if (!allowed) return res.status(404).json({ success: false, error: 'not found' });
      const key = `${day()}:${mine}`;
      const st = sent.get(key) || { n: 0, to: {}, last: '' };
      if (st.n >= 15) return res.status(429).json({ success: false, error: 'আজকের জন্য বার্তা পাঠানোর সীমা শেষ। কাল আবার পাঠান।' });
      if ((st.to[to] || 0) >= 3) return res.status(429).json({ success: false, error: 'এই ব্যক্তিকে আজ আর বার্তা পাঠানো যাবে না। কাল আবার চেষ্টা করুন।' });
      if (st.last === text) return res.status(400).json({ success: false, error: 'একই বার্তা আবার পাঠানো যাবে না' });
      st.n += 1; st.to[to] = (st.to[to] || 0) + 1; st.last = text;
      sent.set(key, st);
      if (sent.size > 20000) sent.clear();
      const mid = `${Date.now()}-${randomBytes(3).toString('hex')}`;
      await putDoc(`${BOX(to)}${mid}.json`, {
        f: mine, fn: clean(me.n, 40), ft: await tagOf(body.id, me.k, [me.k]), fd: clean(me.dt, 60), text, t: Date.now(),
        ...(body.sp === true && phOf(me.ph) ? { ph: phOf(me.ph) } : {}), ...(re ? { re } : {}),
      });
      await later(req, () => notifyProfile(to));
      if (Math.random() < 0.1) await sweep(to);
      return res.status(200).json({ success: true, mid });
    }
    return res.status(400).json({ success: false, error: 'unknown action' });
  } catch (err) {
    console.error('dm failed', err);
    return res.status(500).json({ success: false, error: 'failed' });
  }
}
