// In-app messages between app users (owner, 11 Dec 2026): a farmer writes to a dealer / paikar from the directory WITHOUT any phone
// number being shown, and the dealer answers from the same screen. Reached as /api/rate-submissions?dm=1 (no new function).
// Only with STORE=supabase (Vercel Blob is never used). One message = one small row `dm/<recipient public id>/<13-digit ms>-<hex>.json`
// (project B through SUPABASE2_PREFIXES; the keys sort by time, so a box is ONE ranged read). The public id is `pubId(profileId)`
// from api/_dirlib.js, the same one the directory publishes, so nobody is ever addressed by profile id or number.
// Every call carries the profile id + the phone's own auth token (see authProfile): no profile, no messages.
//   {action:'send',  id,auth,to,text,sp,cid,again?,tn}  -> {success,mid}   sp = also send my number; tn = the name I see for the receiver (only shown back to me)
//   {action:'inbox', id,auth,out?}   -> {items (to me), marks, [sent (from me) when out]}   newest 200 each
//   {action:'talk',  id,auth,with,after}  -> only what came to me after that message + how far the other one has read
//   {action:'new',   id,auth,after}  -> only what came to me after that message (from anybody): the app asks once a minute on other screens
//   {action:'seen'|'clear', id,auth,with,mid}  -> my mark for this person: read up to / conversation removed (for me only) up to
//   {action:'del',   id,auth,mid}    -> hides one message in MY box;  {action:'unsend', id,auth,to,mid} -> takes my own message back for both
// One message stays ONE row, in the receiver's box; the sender's side is a filtered read (field f). Marks: dm/seen/<me>-<other>.json {s,c}.
// Limits (memory, no writes), per PROFILE, never per network alone: somebody who has not answered yet gets at most 3 a day (15 such messages a day in all);
// once he has written to me it is a conversation: 300 a day, 20 a minute. No links.
// Messages older than 30 days are deleted (10 % of sends and inbox reads clean the box that is being touched).
import { netHas } from './_network.js';
import { randomBytes } from 'node:crypto';
import { getDoc, getDocFields, putDoc, delDocs, delDocsBefore, readDocs, readDocsRange, queryFields, isSupabase } from './_store.js';
import { noStore, parseBody } from './_lib.js';
import { isGoogleAdmin, tagOf } from './_adminGoogle.js';
import { later, notifyMessage, noteTopic } from './_activity.js';
import { clean, phOf, pubId, authProfileLite } from './_dirlib.js';

const KEEP_DAYS = 30;
const ASK_TEL = 'আপনার মোবাইল নম্বরটি দেবেন? ফোনে কথা বলতে চাই।'; // = DM_ASK in app-src/dm.js: may go to several people one after the other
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
const SEEN = (me, other) => `dm/seen/${me}-${other}.json`;
const msgText = (v) => (typeof v === 'string' ? v.replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1000) : '');
const inRow = (r) => ({ mid: midOf(r.path), f: r.data.f, fn: r.data.fn, ft: r.data.ft, fd: r.data.fd, text: r.data.text, ph: r.data.ph || '', t: r.data.t });
const fresh = (r) => r.data && !r.data.hx && Number(r.data.t) > Date.now() - KEEP_DAYS * 86400000;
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
    if (tooMany(`dm${ipOf(req)}`, 20000)) return res.status(429).json({ success: false, error: 'too many' });
    const me = await authProfileLite(body.id, body.auth);
    if (!me) return res.status(401).json({ success: false, error: 'login' });
    const mine = pubId(body.id);
    if (tooMany(`dmp${mine}`, 2000)) return res.status(429).json({ success: false, error: 'too many' });
    const other = PUB_RE.test(String(body.with || '')) && body.with !== mine ? body.with : '';
    const mid0 = MID_RE.test(String(body.mid || '')) ? body.mid : '';

    if (body.action === 'inbox') { // a failed read throws: never shown as "no messages"
      const [rows, marks, sentRows, adm] = await Promise.all([
        readDocsRange(BOX(mine), { limit: 200 }),
        readDocs(`dm/seen/${mine}-`, 500),
        body.out ? queryFields('dm/', ['f', 'tn', 'text', 'ph', 't'], { where: `data->>f=eq.${mine}`, order: 'data->>t.desc', limit: 200 }) : null,
        isGoogleAdmin(body.id).catch(() => false),
      ]);
      // messages sent before names were kept with them: the name from the dealer / paikar list
      const names = sentRows && sentRows.some((r) => !r.data.tn) ? Object.fromEntries(((await getDoc('dir.json').catch(() => null))?.items || []).map((x) => [x.i, x.n])) : {};
      if (Math.random() < 0.05) await sweep(mine);
      return res.status(200).json({
        success: true, enabled: true, me: mine, nt: noteTopic(mine), ...(adm ? { adm: 1 } : {}),
        items: rows.filter(fresh).reverse().map(inRow),
        marks: Object.fromEntries(marks.filter((m) => m.data).map((m) => [midOf(m.path).slice(mine.length + 1), { s: m.data.s || '', c: m.data.c || '' }])),
        ...(sentRows ? { sent: sentRows.filter(fresh).map((r) => ({ mid: midOf(r.path), to: r.path.split('/')[1], tn: r.data.tn || names[r.path.split('/')[1]] || '', text: r.data.text, ph: r.data.ph || '', t: Number(r.data.t) })) } : {}),
      });
    }

    if (body.action === 'new') {
      const after = MID_RE.test(String(body.after || '')) ? `${BOX(mine)}${body.after}.json` : '';
      return res.status(200).json({ success: true, items: (await readDocsRange(BOX(mine), { after, limit: 200 })).filter(fresh).map(inRow) });
    }

    if (body.action === 'talk') {
      if (!other) return res.status(400).json({ success: false, error: 'bad data' });
      const after = MID_RE.test(String(body.after || '')) ? `${BOX(mine)}${body.after}.json` : '';
      const [rows, mark] = await Promise.all([readDocsRange(BOX(mine), { after, limit: 200 }), getDoc(SEEN(other, mine))]);
      return res.status(200).json({ success: true, items: rows.filter(fresh).map(inRow), seen: mark?.s || '' });
    }

    if (body.action === 'seen' || body.action === 'clear') {
      if (!other || !mid0) return res.status(400).json({ success: false, error: 'bad data' });
      const old = (await getDoc(SEEN(mine, other))) || {};
      const k = body.action === 'seen' ? 's' : 'c';
      if (!(old[k] >= mid0)) await putDoc(SEEN(mine, other), { s: old.s || '', c: old.c || '', [k]: mid0, t: Date.now() });
      return res.status(200).json({ success: true });
    }

    if (body.action === 'del') {
      if (!mid0) return res.status(400).json({ success: false, error: 'bad id' });
      const doc = await getDoc(`${BOX(mine)}${mid0}.json`);
      if (doc) await putDoc(`${BOX(mine)}${mid0}.json`, { ...doc, hx: 1 });
      return res.status(200).json({ success: true });
    }

    if (body.action === 'unsend') {
      const to = String(body.to || '');
      if (!mid0 || !PUB_RE.test(to)) return res.status(400).json({ success: false, error: 'bad id' });
      const doc = await getDoc(`${BOX(to)}${mid0}.json`);
      if (doc && doc.f !== mine) return res.status(403).json({ success: false, error: 'not yours' });
      if (doc) await delDocs([`${BOX(to)}${mid0}.json`]);
      return res.status(200).json({ success: true });
    }

    if (body.action === 'send') {
      if (body.website) return res.status(200).json({ success: true }); // honeypot
      const to = String(body.to || '');
      const text = msgText(body.text);
      if (!PUB_RE.test(to) || to === mine) return res.status(400).json({ success: false, error: 'bad data' });
      if (!text) return res.status(400).json({ success: false, error: 'বার্তা লিখুন' });
      if (LINK_RE.test(text)) return res.status(400).json({ success: false, error: 'বার্তায় লিংক দেওয়া যাবে না' });
      const cid = /^[a-f0-9]{12}$/.test(String(body.cid || '')) ? body.cid : '';
      if (cid && body.again) { // the phone tries again after a lost answer: the message may be there already
        const was = await queryFields(BOX(to), ['cid'], { where: `data->>f=eq.${mine}&data->>cid=eq.${cid}`, limit: 1 });
        if (was.length) return res.status(200).json({ success: true, mid: midOf(was[0].path) });
      }
      const his = await queryFields(BOX(mine), ['f', 't'], { where: `data->>f=eq.${to}`, order: 'data->>t.desc', limit: 1 });
      const talking = his.length > 0; // he has written to me
      // otherwise the receiver must be listed in the directory, have written in the live chat lately, ... or be visible in the network
      const allowed = talking || await dirHas(to) || await chatHas(to) || await wantedHas(to) || await interestHas(to) || await netHas(to);
      if (!allowed) return res.status(404).json({ success: false, error: 'not found' });
      const key = `${day()}:${mine}`;
      const st = sent.get(key) || { n: 0, to: {}, talk: 0, last: '', at: [] };
      const now = Date.now();
      st.at = st.at.filter((t) => now - t < 60000);
      if (st.at.length >= 20) return res.status(429).json({ success: false, error: 'একটু ধীরে। এক মিনিট পর আবার পাঠান।' });
      if (talking) {
        if (st.talk >= 300) return res.status(429).json({ success: false, error: 'আজকের জন্য বার্তা পাঠানোর সীমা শেষ। কাল আবার পাঠান।' });
        st.talk += 1;
      } else {
        if (st.n >= 15) return res.status(429).json({ success: false, error: 'আজকের জন্য বার্তা পাঠানোর সীমা শেষ। কাল আবার পাঠান।' });
        if ((st.to[to] || 0) >= 3) return res.status(429).json({ success: false, error: 'উনি উত্তর দিলে আবার লিখতে পারবেন।' });
        if (st.last === text && text !== ASK_TEL) return res.status(400).json({ success: false, error: 'একই বার্তা আবার পাঠানো যাবে না' });
        st.n += 1; st.to[to] = (st.to[to] || 0) + 1; st.last = text;
      }
      st.at.push(now);
      if (sent.size > 20000) sent.clear();
      sent.set(key, st);
      const ph = body.sp === true ? phOf((await getDocFields(`pf/${body.id}.json`, ['ph']))?.ph) : '';
      const mid = `${now}-${randomBytes(3).toString('hex')}`;
      await putDoc(`${BOX(to)}${mid}.json`, {
        f: mine, fn: clean(me.n, 40), ft: await tagOf(body.id, me.k, [me.k]), fd: clean(me.dt, 60), tn: clean(body.tn, 40), text, t: now,
        ...(ph ? { ph } : {}), ...(cid ? { cid } : {}),
      });
      await later(req, async () => {
        // both are writing to each other right now: when his open conversation shows the message within seconds, his phone need not ring
        const mark = await getDoc(SEEN(to, mine)).catch(() => null);
        if (typeof req.waitUntil === 'function' && now - Math.max(Number(mark?.t) || 0, Number(his[0]?.data.t) || 0) < 120000) {
          await new Promise((ok) => { setTimeout(ok, 7000); });
          if ((await getDoc(SEEN(to, mine)).catch(() => null))?.s >= mid) return;
        }
        await notifyMessage(to, { from: mine, name: me.n, text });
      });
      if (Math.random() < 0.05) await sweep(to);
      return res.status(200).json({ success: true, mid, ...(ph ? { ph } : {}) });
    }
    return res.status(400).json({ success: false, error: 'unknown action' });
  } catch (err) {
    console.error('dm failed', err);
    return res.status(500).json({ success: false, error: 'failed' });
  }
}
