// Rate chat room ("রেট চ্যাট"): farmers ask about a rate, others answer. Only with STORE=supabase (every message is one
// small row; Vercel Blob is never used, so it cannot touch the 2,000-operation limit). Reached as /api/rate-submissions?chat=1.
//   GET  (public)          latest messages, or only the newer ones with &after=<id>   (edge cached a few seconds)
//   POST (public)          {text, name, q, re, dev, website} -> one message
//   GET  (admin) &admin=1  latest 200 with the hidden device marks
//   GET  (public) &meta=1  the newest 60 message ids + sender marks (edge cached 15 s, with an ETag): the app counts "unread" from it
//   POST (public) {action:'seen', id, dev, name}: "this phone has read up to message <id>" (one small doc chatseen/<mark>.json per phone, overwritten)
//   GET  (public) &seen=1  every phone's read mark [{w,id,n}] (edge cached 10 s): the app shows "N জন দেখেছেন" under your own messages
//   DELETE (admin)         {ids:[...]}      POST (admin) {action:'ban'|'unban', dev} | {action:'admin_post', text, c} | {action:'pin', text}
import { phoneAny } from './_phone.js';
import { createHash, randomBytes } from 'node:crypto';
import { getDoc, putDoc, delDocs, readDocs, readDocsRange, readDocsBefore, putImage, delImages, isSupabase } from './_store.js';
import { decodeImage, EXT } from './_community.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { sendToAll, devHash } from './_push.js';
import { sendChatFcm, sendFcm } from './_fcm.js';
import { authProfileLite, pubId, dtOf } from './_dirlib.js';
import { tagOf, isAdminPhone } from './_adminGoogle.js';
import { award } from './_points.js';

const PREFIX = 'ratechat/';
const BAN_PATH = 'ratechat-ban.json';
const KEEP_DAYS = 7;
const PIN_PATH = 'ratechat-pin.json'; // the admin's pinned notice: { text, t }
const TOPICS = ['rate', 'dis', 'feed', 'sell', 'other']; // রেট, রোগ, ফিড, কেনাবেচা, অন্যান্য
const topicOf = (v) => (TOPICS.includes(v) ? v : 'rate'); // old messages have no topic: they are rate talk
// nobody but the admin may look like the admin
const RESERVED_NAME = /admin|moderator|fosholnexa|ফসলনেক্সা|ফসলনেক্সা|অ্যাডমিন|এডমিন|এ্যাডমিন|অ্যাডমীন|মডারেটর/i;
const MAX_TEXT = 1000; // same as CMAX in app-src/chat.js
const ID_RE = /^ratechat\/m-\d{13}-[a-f0-9]{6}$/;
const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const hash = devHash; // the same one-way mark the push subscriptions carry
const ipHash = (s) => createHash('sha256').update(`fn-chat:${s}`).digest('hex').slice(0, 8);
const ipOf = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();
const tsOf = (path) => Number(/m-(\d{13})-/.exec(path || '')?.[1]) || 0;
const idOf = (path) => path.slice(PREFIX.length);
// links and web addresses are refused (spam); phone numbers are allowed because farmers and dealers share them
const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|xyz|info|bd|me|top|click|link)\b)/i;

let banCache = { at: 0, devs: [], ips: [] };
async function bans() {
  if (Date.now() - banCache.at < 30000) return banCache;
  const d = (await getDoc(BAN_PATH)) || {};
  banCache = { at: Date.now(), devs: Array.isArray(d.devs) ? d.devs : [], ips: Array.isArray(d.ips) ? d.ips : [] };
  return banCache;
}

// Phone notifications, only for people who turned "চ্যাট" on (owner, 26 Dec 2026):
//   an answer  -> the person who was answered, at once, every time
//   the rest   -> every message to everybody else, at once, day and night (owner, 29 Dec 2026; the limits of 26 and 28 Dec are gone)
const clip = (v, n) => (v.length > n ? `${v.slice(0, n - 1)}…` : v);
/** The list for the Android background check (every ~20 min; cf/adapter.js adds &job=1 for it): a fallback for phones that Firebase did not reach. The last few
 *  messages of the last 12 hours, never edits or votes, not the last minute (Firebase is just bringing it). The Java code counts every row that is not
 *  vote / react / del, so the rest is dressed as such: the answered message (it needs its `who`) and one empty row that moves the phone's "seen" mark on. */
async function jobList() {
  const newest = await readDocsRange(PREFIX, { limit: 40 });
  const parentOf = async (id) => newest.find((r) => idOf(r.path) === id) || { path: `${PREFIX}${id}`, data: await getDoc(`${PREFIX}${id}`) };
  const out = [];
  for (const r of newest.filter((x) => typeof x.data?.text === 'string' && Date.now() - tsOf(x.path) < 12 * 3600e3 && Date.now() - tsOf(x.path) > 60000).slice(-8)) {
    if (r.data.re) { const p = await parentOf(r.data.re); if (p.data) out.push({ id: idOf(p.path), t: tsOf(p.path), who: p.data.dev || '', del: true }); }
    out.push(pub(r));
  }
  const old = newest.filter((r) => Date.now() - tsOf(r.path) > 60000).pop(); // not the last minute: its announcement may still be on the way
  if (old) out.push({ id: `${idOf(old.path)}`, t: tsOf(old.path), react: true });
  return out;
}
async function notify({ name, text, q, re, dev, recent }) {
  try {
    const body = `${name}: ${clip(text || '📷 ছবি', 110)}`;
    let asker = '';
    if (re) {
      try {
        const parent = recent.find((r) => r.path === `${PREFIX}${re}`)?.data || await getDoc(`${PREFIX}${re}`);
        if (parent?.dev && parent.dev !== dev) asker = parent.dev;
      } catch (err) { console.error('chat parent read failed', err); }
    }
    const mine = 'আপনার মেসেজের উত্তর এসেছে';
    const title = q ? 'নতুন প্রশ্ন' : 'ফসল নেক্সা লাইভ চ্যাট';
    // Firebase first (one request reaches every phone); the browsers' push needs one request each and may take seconds
    await Promise.all([
      asker ? sendFcm(`u-${asker}`, { title: mine, body, d: dev, to: asker }, '', { ttl: 3 * 86400 }) : null, // the phone joins its own topic when the app opens
      sendChatFcm({ title, body, d: dev, to: asker }, asker ? `u-${asker}` : '')
    ]);
    if (asker) await sendToAll({ kind: 'chat', title: mine, body, url: '/app#rchat', tag: `fn-chat-re-${re}`, budgetMs: 3000, only: (s) => s.d === asker });
    await sendToAll({ kind: 'chat', title, body, url: '/app#rchat', tag: 'fn-chat-m', budgetMs: 6000, only: (s) => !dev || (s.d !== dev && s.d !== asker) });
  } catch (err) { console.error('chat notify failed', err); }
}

const tally = (voters) => { const v = Object.values(voters && typeof voters === 'object' ? voters : {}); return { up: v.filter((x) => x === 1).length, down: v.filter((x) => x === -1).length }; };
const contactOf = (body) => {
  const ph = phoneAny(body.ph);
  const dt = dtOf(body.dt);
  return { ...(ph ? { ph } : {}), ...(dt ? { dt } : {}) };
};
const REACTS = ['👍', '❤', '😂', '😮', '🙏'];
const rxCount = (r) => { const o = {}; for (const v of Object.values(r && typeof r === 'object' ? r : {})) if (REACTS.includes(v)) o[v] = (o[v] || 0) + 1; return o; };
// "📊 দর দিন": a structured rate card {k, p, d}; the text is written by the app too, so it reads fine anywhere
const RC_KINDS = ['broiler', 'sonali', 'color', 'layer', 'egg', 'docb', 'docs', 'docl'];
const RC_RANGE = { broiler: [60, 400], sonali: [100, 600], color: [80, 600], layer: [80, 600], egg: [16, 100], docb: [3, 200], docs: [3, 200], docl: [3, 200] }; // same numbers as RCR in app-src/chat.js
const rcWrong = (v) => { const r = v && typeof v === 'object' ? RC_RANGE[String(v.k || '')] : null; const p = Number(v?.p); return !!r && !(p >= r[0] && p <= r[1]); };
function rcOf(v) {
  if (!v || typeof v !== 'object') return null;
  const k = String(v.k || ''), p = Math.round(Number(v.p) * 100) / 100;
  const d = String(v.d || '').replace(/[^\p{L}\p{M} ]/gu, '').trim().slice(0, 20);
  if (!RC_KINDS.includes(k) || rcWrong(v) || !d) return null;
  return { k, p, d };
}
const pub = (row) => ({ id: idOf(row.path), t: tsOf(row.path), name: row.data.name, text: row.data.text, q: !!row.data.q, re: row.data.re || '', who: row.data.dev || '', mod: !!row.data.mod, ...(row.data.ed ? { ed: true } : {}), ...(row.data.dn ? { dn: 1 } : {}), ph: row.data.ph || '', dt: row.data.dt || '', img: row.data.img || '', ...(row.data.rc ? { rc: row.data.rc } : {}), rx: rxCount(row.data.reacts), c: topicOf(row.data.c), ...(row.data.pt ? { pt: row.data.pt } : {}), ...(row.data.pid ? { pid: row.data.pid } : {}), ...tally(row.data.voters) });

// "ঠিক আছে / ভুল": other people check an answer. One vote per phone per answer (it can be changed or taken back). A vote
// also writes a tiny "vote" row into the same time-ordered list, so phones that only ask for newer rows see the new totals.
const voteHits = new Map();
const voteTooMany = (k, max = 20) => { const now = Date.now(); const a = (voteHits.get(k) || []).filter((t) => now - t < 60000); a.push(now); voteHits.set(k, a); if (voteHits.size > 3000) voteHits.clear(); return a.length > max; };
async function vote(req, res, body) {
  const id = String(body.id || ''); const v = Number(body.v);
  const devRaw = str(body.dev, 40);
  if (!/^m-\d{13}-[a-f0-9]{6}$/.test(id) || ![1, -1, 0].includes(v) || !/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'ভোট নেওয়া যায়নি' });
  const dev = hash(devRaw); const ip = ipHash(ipOf(req));
  const b = await bans();
  if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন মতামত দিতে পারবেন না' });
  if (voteTooMany(`d${dev}`) || voteTooMany(`i${ip}`, 200)) return res.status(429).json({ success: false, error: 'একটু থামুন, অনেক মতামত দেওয়া হয়ে গেছে' });
  const key = `${PREFIX}${id}`;
  const msg = await getDoc(key);
  if (!msg || typeof msg.text !== 'string' || msg.t === 'vote') return res.status(404).json({ success: false, error: 'মেসেজটি আর নেই' });
  if (!msg.re) return res.status(400).json({ success: false, error: 'শুধু উত্তরে ঠিক/ভুল বলা যায়' });
  if (msg.dev === dev) return res.status(400).json({ success: false, error: 'নিজের উত্তরে ঠিক/ভুল বলা যায় না' });
  const voters = { ...(msg.voters && typeof msg.voters === 'object' ? msg.voters : {}) };
  if (v === 0) delete voters[dev]; else voters[dev] = v;
  await putDoc(key, { ...msg, voters });
  const t = tally(voters);
  await putDoc(`${PREFIX}m-${String(Date.now()).padStart(13, '0')}-${randomBytes(3).toString('hex')}`, { t: 'vote', m: id, ...t });
  return res.status(200).json({ success: true, ...t, mine: v, who: dev });
}

// emoji reaction (👍 ❤ 😂 😮 🙏): one per phone per message, tapping the same one again takes it back. Like a vote it also writes a tiny row,
// so phones that only ask for newer rows see the new counts.
async function react(req, res, body) {
  const id = String(body.id || ''); const e = String(body.e || '');
  const devRaw = str(body.dev, 40);
  if (!/^m-\d{13}-[a-f0-9]{6}$/.test(id) || (e && !REACTS.includes(e)) || !/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'পাঠানো যায়নি' });
  const dev = hash(devRaw); const ip = ipHash(ipOf(req));
  const b = await bans();
  if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন এটা করতে পারবেন না' });
  if (voteTooMany(`d${dev}`) || voteTooMany(`i${ip}`, 200)) return res.status(429).json({ success: false, error: 'একটু থামুন' });
  const key = `${PREFIX}${id}`;
  const msg = await getDoc(key);
  if (!msg || typeof msg.text !== 'string' || msg.t === 'vote' || msg.t === 'react') return res.status(404).json({ success: false, error: 'মেসেজটি আর নেই' });
  const reacts = { ...(msg.reacts && typeof msg.reacts === 'object' ? msg.reacts : {}) };
  if (!e || reacts[dev] === e) delete reacts[dev]; else reacts[dev] = e;
  await putDoc(key, { ...msg, reacts });
  const r = rxCount(reacts);
  await putDoc(`${PREFIX}m-${String(Date.now()).padStart(13, '0')}-${randomBytes(3).toString('hex')}`, { t: 'react', m: id, r });
  return res.status(200).json({ success: true, r, mine: reacts[dev] || '', who: dev });
}

// a person may delete their own message (and its picture). A tiny "del" row tells phones that only ask for newer rows to drop it.
async function delOwn(req, res, body) {
  const id = String(body.id || '');
  const devRaw = str(body.dev, 40);
  if (!/^m-\d{13}-[a-f0-9]{6}$/.test(id) || !/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'মোছা যায়নি' });
  const dev = hash(devRaw); const ip = ipHash(ipOf(req));
  if (voteTooMany(`d${dev}`) || voteTooMany(`i${ip}`, 200)) return res.status(429).json({ success: false, error: 'একটু থামুন' });
  const key = `${PREFIX}${id}`;
  const msg = await getDoc(key);
  if (!msg || typeof msg.text !== 'string' || msg.t === 'vote' || msg.t === 'react' || msg.t === 'del') return res.status(404).json({ success: false, error: 'মেসেজটি আর নেই' });
  if (!msg.dev || msg.dev !== dev) return res.status(403).json({ success: false, error: 'শুধু নিজের মেসেজ মোছা যায়' });
  if (msg.img) await delImages([msg.img]);
  await delDocs([key]);
  await putDoc(`${PREFIX}m-${String(Date.now()).padStart(13, '0')}-${randomBytes(3).toString('hex')}`, { t: 'del', m: id });
  return res.status(200).json({ success: true });
}

// a person may edit the text of their own message. The row is updated in place and a tiny "edit" row (field `nt`, no `text`, so it never counts as a
// message) tells phones that only ask for newer rows. Rate cards and picture-only messages cannot be edited.
async function editOwn(req, res, body) {
  const id = String(body.id || ''); const text = str(body.text, MAX_TEXT);
  const devRaw = str(body.dev, 40);
  if (!/^m-\d{13}-[a-f0-9]{6}$/.test(id) || !/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'এডিট করা যায়নি' });
  if (!text) return res.status(400).json({ success: false, error: 'কিছু লিখুন' });
  if (LINK_RE.test(text)) return res.status(400).json({ success: false, error: 'এখানে লিংক বা ওয়েবসাইটের ঠিকানা দেওয়া যাবে না' });
  const dev = hash(devRaw); const ip = ipHash(ipOf(req));
  const b = await bans();
  if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন এটা করতে পারবেন না' });
  if (voteTooMany(`d${dev}`) || voteTooMany(`i${ip}`, 200)) return res.status(429).json({ success: false, error: 'একটু থামুন' });
  const key = `${PREFIX}${id}`;
  const msg = await getDoc(key);
  if (!msg || typeof msg.text !== 'string' || msg.t === 'vote' || msg.t === 'react' || msg.t === 'del' || msg.t === 'edit') return res.status(404).json({ success: false, error: 'মেসেজটি আর নেই' });
  if (!msg.dev || msg.dev !== dev) return res.status(403).json({ success: false, error: 'শুধু নিজের মেসেজ এডিট করা যায়' });
  if (msg.rc || !msg.text) return res.status(400).json({ success: false, error: 'এই মেসেজ এডিট করা যায় না' });
  if (msg.text === text) return res.status(200).json({ success: true, text, ed: !!msg.ed });
  await putDoc(key, { ...msg, text, ed: true });
  await putDoc(`${PREFIX}m-${String(Date.now()).padStart(13, '0')}-${randomBytes(3).toString('hex')}`, { t: 'edit', m: id, nt: text });
  return res.status(200).json({ success: true, text, ed: true });
}

// "শেষ করুন": the asker (own phone) or an admin takes a question off "উত্তর বাকি" for everybody. It travels as an "edit" row with the unchanged text plus
// `dn`, so app pages opened before this feature do not take it for a message.
async function closeQ(req, res, body) {
  const id = String(body.id || ''); const devRaw = str(body.dev, 40);
  if (!/^m-\d{13}-[a-f0-9]{6}$/.test(id) || !/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'এখন হলো না' });
  const dev = hash(devRaw);
  if (voteTooMany(`d${dev}`) || voteTooMany(`i${ipHash(ipOf(req))}`, 200)) return res.status(429).json({ success: false, error: 'একটু থামুন' });
  const key = `${PREFIX}${id}`;
  const msg = await getDoc(key);
  if (!msg || typeof msg.text !== 'string' || msg.re || msg.mod) return res.status(404).json({ success: false, error: 'প্রশ্নটি আর নেই' });
  if (!(msg.dev && msg.dev === dev) && !(await isAdminPhone(body.gid, body.gauth))) return res.status(403).json({ success: false, error: 'শুধু নিজের প্রশ্ন শেষ করা যায়' });
  if (!msg.dn) {
    await putDoc(key, { ...msg, dn: 1 });
    await putDoc(`${PREFIX}m-${String(Date.now()).padStart(13, '0')}-${randomBytes(3).toString('hex')}`, { t: 'edit', m: id, nt: msg.text, dn: 1 });
  }
  return res.status(200).json({ success: true });
}

// "দেখেছেন": each phone keeps ONE small doc (overwritten, never grows) saying up to which message it has shown on screen. A message counts as seen by
// every other phone whose mark is at or after it. Supabase only; no Blob; the app sends at most one mark per 8 s and only when the newest message changed.
const SEEN_PREFIX = 'chatseen/';
async function seenMark(req, res, body) {
  const id = String(body.id || '');
  const devRaw = str(body.dev, 40);
  if (!/^m-\d{13}-[a-f0-9]{6}$/.test(id) || !/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false });
  const dev = hash(devRaw); const ip = ipHash(ipOf(req));
  const b = await bans();
  if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(200).json({ success: true });
  if (voteTooMany(`d${dev}`) || voteTooMany(`i${ip}`, 200)) return res.status(429).json({ success: false });
  let n = str(body.name, 30);
  if (RESERVED_NAME.test(n) || LINK_RE.test(n)) n = '';
  await putDoc(`${SEEN_PREFIX}${dev}.json`, { id, n, t: Date.now() });
  if (Math.random() < 0.03) { // now and then forget marks of phones that were quiet for a week
    readDocs(SEEN_PREFIX, 600).then((rows) => delDocs(rows.filter((r) => Date.now() - (Date.parse(r.updatedAt) || 0) > KEEP_DAYS * 864e5).map((r) => r.path))).catch(() => {});
  }
  return res.status(200).json({ success: true });
}

export default async function chatHandler(req, res) {
  noStore(res);
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, items: [] });
  try {
    if (req.method === 'GET') {
      if (req.query?.presence) {
        // who was seen in the app lately: the app's own usage pings (appuse/<id>.json, already written, no new writes), keyed by the same one-way mark the messages carry
        const now = Date.now();
        const rows = await readDocs('appuse/', 600);
        res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=15');
        const list = rows.map((r) => {
          const id = String(r.path || '').replace(/^appuse\//, '').replace(/\.json$/, '');
          const age = Math.round((now - (Date.parse(r.updatedAt) || 0)) / 1000);
          return /^[a-z0-9]{16,40}$/.test(id) && age >= 0 && age < 7 * 86400 ? [hash(id), age] : null;
        }).filter(Boolean);
        return res.status(200).json({ success: true, enabled: true, list });
      }
      if (req.query?.seen) {
        const rows = await readDocs(SEEN_PREFIX, 600); // throws when it cannot be read: a failed read is never shown as "nobody saw it"
        res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=10');
        const list = rows.map((r) => {
          const w = String(r.path || '').replace(SEEN_PREFIX, '').replace(/\.json$/, '');
          const age = Date.now() - (Date.parse(r.updatedAt) || 0);
          return /^[a-f0-9]{8}$/.test(w) && /^m-\d{13}-[a-f0-9]{6}$/.test(r.data?.id || '') && age < KEEP_DAYS * 864e5 ? { w, id: r.data.id, n: str(r.data.n, 30) } : null;
        }).filter(Boolean);
        return res.status(200).json({ success: true, enabled: true, list });
      }
      if (req.query?.meta) {
        const rows = await readDocsRange(PREFIX, { limit: 80 });
        res.setHeader('Cache-Control', 'public, s-maxage=10');
        const list = rows.filter((r) => r.data && r.data.t !== 'vote' && r.data.t !== 'react' && r.data.t !== 'del' && r.data.t !== 'edit' && typeof r.data.text === 'string').slice(-60).map((r) => ({ id: idOf(r.path), w: r.data.dev || '' }));
        // an ETag lets the Android fast mode (every 30 s) get an empty "304 not modified" while nothing is new
        const etag = `"${createHash('sha1').update(JSON.stringify(list)).digest('hex').slice(0, 16)}"`;
        res.setHeader('ETag', etag);
        if (req.headers?.['if-none-match'] === etag) return res.status(304).end();
        const nw = rows.filter((r) => typeof r.data?.text === 'string' && r.data.t !== 'edit').pop(); // the banner inside the app (chatWatch in app-src/newmark.js)
        return res.status(200).json({ success: true, enabled: true, list, ...(nw ? { last: { id: idOf(nw.path), n: clip(nw.data.name || '', 30), x: clip(nw.data.text || '📷 ছবি', 90), w: nw.data.dev || '' } } : {}) });
      }
      if (req.query?.job) {
        const items = await jobList();
        res.setHeader('Cache-Control', 'public, s-maxage=60');
        return res.status(200).json({ success: true, enabled: true, items });
      }
      // older messages for the phone's own search (app-src/chatsearch.js): one page of 200 rows before a key, at most 7 days back. What is searched never comes here.
      if (req.query?.before !== undefined) {
        const before = String(req.query.before || '');
        if (!/^m-\d{13}(-[a-f0-9]{6})?$/.test(before)) return res.status(400).json({ success: false, error: 'bad page' });
        const min = Date.now() - KEEP_DAYS * 864e5;
        const page = await readDocsRange(PREFIX, { before: `${PREFIX}${before}`, limit: 200 });
        const items = page.filter((r) => r.data && !['del', 'edit', 'react', 'vote'].includes(r.data.t) && typeof r.data.text === 'string' && tsOf(r.path) >= min)
          .map((r) => { const { ph, rx, ...m } = pub(r); return m; });
        const next = page.length === 200 && tsOf(page[0].path) >= min ? idOf(page[0].path) : '';
        res.setHeader('Cache-Control', 'public, s-maxage=60');
        return res.status(200).json({ success: true, enabled: true, items, next });
      }
      const admin = !!req.query?.admin;
      if (admin && !(await requireAdmin(req, res))) return;
      const after = /^m-\d{13}-[a-f0-9]{6}$/.test(String(req.query?.after || '')) ? `${PREFIX}${req.query.after}` : '';
      const rows = await readDocsRange(PREFIX, { after, limit: admin ? 300 : after ? 150 : 120 });
      if (!admin) res.setHeader('Cache-Control', 'public, s-maxage=2');
      const items = [];
      for (const r of rows) {
        if (!r.data) continue;
        if (r.data.t === 'del') { if (!admin) items.push({ id: idOf(r.path), t: tsOf(r.path), del: true, m: r.data.m }); continue; }
        if (r.data.t === 'edit') { if (!admin) items.push({ id: idOf(r.path), t: tsOf(r.path), edit: true, ...(r.data.dn ? { dn: 1 } : {}), m: r.data.m, text: String(r.data.nt || '').slice(0, MAX_TEXT) }); continue; }
        if (r.data.t === 'react') { if (!admin) items.push({ id: idOf(r.path), t: tsOf(r.path), react: true, m: r.data.m, r: r.data.r || {} }); continue; }
        if (r.data.t === 'vote') { if (!admin) items.push({ id: idOf(r.path), t: tsOf(r.path), vote: true, m: r.data.m, up: r.data.up | 0, down: r.data.down | 0 }); continue; }
        if (typeof r.data.text === 'string') items.push(admin ? { ...pub(r), dev: r.data.dev, ip: r.data.ip } : pub(r));
      }
      let pin = null;
      if (admin || !after) { // the notice is sent with a full load only (a poll for newer rows stays tiny)
        try { const d = await getDoc(PIN_PATH); if (d && typeof d.text === 'string' && d.text) pin = { text: d.text, t: Number(d.t) || 0 }; } catch (err) { console.error('chat pin read failed', err); }
      }
      return res.status(200).json({ success: true, enabled: true, items, pin });
    }

    if (req.method === 'POST') {
      const body = parseBody(req) || {};
      if (body.action === 'ban' || body.action === 'unban') {
        if (!(await requireAdmin(req, res))) return;
        const dev = String(body.dev || ''); const ip = String(body.ip || '');
        if (!/^[a-f0-9]{8}$/.test(dev) && !/^[a-f0-9]{8}$/.test(ip)) return res.status(400).json({ success: false, error: 'dev or ip required' });
        const cur = (await getDoc(BAN_PATH)) || {};
        const set = (list, v) => (v ? (body.action === 'ban' ? [...new Set([...(list || []), v])] : (list || []).filter((x) => x !== v)) : list || []);
        await putDoc(BAN_PATH, { devs: set(cur.devs, /^[a-f0-9]{8}$/.test(dev) ? dev : ''), ips: set(cur.ips, /^[a-f0-9]{8}$/.test(ip) ? ip : '') });
        banCache.at = 0;
        return res.status(200).json({ success: true });
      }
      if (body.action === 'seen') return seenMark(req, res, body);
      if (body.action === 'vote') return vote(req, res, body);
      if (body.action === 'react') return react(req, res, body);
      if (body.action === 'del') return delOwn(req, res, body);
      if (body.action === 'edit') return editOwn(req, res, body);
      if (body.action === 'done') return closeQ(req, res, body);
      if (body.action === 'admin_post' || body.action === 'pin') {
        if (!(await requireAdmin(req, res))) return;
        const text = String(body.text || '').replace(/[ \t]+/g, ' ').trim().slice(0, body.action === 'pin' ? 600 : 500);
        if (body.action === 'pin') {
          await putDoc(PIN_PATH, { text, t: Date.now() }); // empty text = nothing pinned
          return res.status(200).json({ success: true, pinned: !!text });
        }
        if (!text) return res.status(400).json({ success: false, error: 'কিছু লিখুন' });
        const key = `${PREFIX}m-${String(Date.now()).padStart(13, '0')}-${randomBytes(3).toString('hex')}`;
        await putDoc(key, { name: 'অ্যাডমিন', text, q: false, re: '', dev: '', ip: '', mod: true, c: topicOf(body.c) });
        const job = notify({ name: 'অ্যাডমিন', text, q: false, re: '', dev: '', recent: [] });
        if (typeof req.waitUntil === 'function') req.waitUntil(job); else await job;
        return res.status(201).json({ success: true, id: idOf(key) });
      }
      if (body.website) return res.status(200).json({ success: true }); // honeypot
      const text = str(body.text, MAX_TEXT);
      if (rcWrong(body.rc)) return res.status(400).json({ success: false, error: 'দামটা ঠিক মনে হচ্ছে না, আবার দেখে লিখুন' });
      const name = str(body.name, 30);
      const img = body.img ? decodeImage(body.img) : null;
      if (img?.error) return res.status(400).json({ success: false, error: img.error });
      const devRaw = str(body.dev, 40);
      if (!text && !img) return res.status(400).json({ success: false, error: 'কিছু লিখুন' });
      if (!name) return res.status(400).json({ success: false, error: 'আপনার নাম লিখুন' });
      if (!/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'অ্যাপটি নতুন করে খুলুন' });
      if (RESERVED_NAME.test(name)) return res.status(400).json({ success: false, error: 'এই নামটি ব্যবহার করা যাবে না, অন্য নাম লিখুন' });
      if (LINK_RE.test(text) || LINK_RE.test(name)) return res.status(400).json({ success: false, error: 'এখানে লিংক বা ওয়েবসাইটের ঠিকানা দেওয়া যাবে না' });
      const dev = hash(devRaw); const ip = ipHash(ipOf(req));
      // the three reads are independent: run them together instead of one after another (faster send)
      const profileJob = (body.gid && body.gauth) ? authProfileLite(body.gid, body.gauth).catch((err) => { console.error('chat profile check failed', err); return null; }) : Promise.resolve(null);
      const [b, recent] = await Promise.all([bans(), readDocsRange(PREFIX, { limit: 40 })]);
      if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন মেসেজ পাঠাতে পারবেন না' });
      const now = Date.now();
      // the phone sends again when the first answer got lost: same cid = same message, answer with the saved one (never twice)
      const cid = /^[a-f0-9]{16}$/.test(String(body.cid || '')) ? String(body.cid) : '';
      const again = cid && recent.find((r) => r.data?.cid === cid && r.data.dev === dev);
      if (again) return res.status(200).json({ success: true, id: idOf(again.path), who: dev });
      const mine = recent.filter((r) => r.data && r.data.dev === dev);
      const net = recent.filter((r) => r.data && r.data.ip === ip); // whole network: far looser, many phones share one address
      if (mine.filter((r) => now - tsOf(r.path) < 60000).length >= 4 || net.filter((r) => now - tsOf(r.path) < 60000).length >= 20) return res.status(429).json({ success: false, error: 'একটু থামুন, এক মিনিটে অনেক মেসেজ হয়ে গেছে' });
      if (mine.filter((r) => now - tsOf(r.path) < 600000).length >= 15) return res.status(429).json({ success: false, error: 'অনেক মেসেজ হয়ে গেছে, কিছুক্ষণ পরে লিখুন' });
      if (text && mine.some((r) => r.data.text === text && now - tsOf(r.path) < 300000)) return res.status(400).json({ success: false, error: 'এই মেসেজ আপনি একটু আগেই পাঠিয়েছেন' });
      if (img && mine.filter((r) => r.data.img && now - tsOf(r.path) < 864e5).length >= 10) return res.status(429).json({ success: false, error: 'আজ অনেক ছবি দেওয়া হয়ে গেছে, কাল আবার দিন' });
      const re = /^m-\d{13}-[a-f0-9]{6}$/.test(String(body.re || '')) ? String(body.re) : '';
      let url = '';
      if (img) {
        try { url = await putImage(`community/c.${EXT[img.type]}`, img.buf, img.type, 'community'); }
        catch (err) { console.error('chat image failed', err); return res.status(502).json({ success: false, error: 'ছবি দেওয়া যায়নি, আবার চেষ্টা করুন বা ছবি ছাড়া লিখুন' }); }
      }
      // a logged-in app profile (id + the phone's own token, checked on the server) adds its type tag and its one-way public id,
      // so others can see "ডিলার / পাইকার / খামারি" and write a private message; one extra read, no extra write
      let who = {}; let pfDoc = null;
      {
        try { const pf = await profileJob; if (pf) { pfDoc = pf; const pt = await tagOf(body.gid, pf.k, ['farmer', 'dealer', 'paikar', 'company']); who = { ...(pt ? { pt } : {}), pid: pubId(body.gid) }; } } catch (err) { console.error('chat profile check failed', err); }
      }
      // the id is made right before saving (after the slow picture upload): phones ask only for ids newer than the last one they saw,
      // so an id with an older time would never reach a phone that had already seen a later message
      const key = `${PREFIX}m-${String(Date.now()).padStart(13, '0')}-${randomBytes(3).toString('hex')}`;
      try { await putDoc(key, { name, text, q: body.q === true, re, dev, ip, ...(cid ? { cid } : {}), c: topicOf(body.c), img: url, ...(rcOf(body.rc) ? { rc: rcOf(body.rc) } : {}), ...contactOf(body), ...who }); }
      catch (err) { if (url) await delImages([url]); throw err; }
      const awardJob = pfDoc ? award(pfDoc, body.gid, rcOf(body.rc) ? 'rc' : re ? 'answer' : 'msg').catch(() => {}) : null; // leaderboard points (never throws), done after the answer
      if (Math.random() < 0.05) { // now and then, forget old messages together with their pictures
        readDocsBefore(PREFIX, `${PREFIX}m-${String(now - KEEP_DAYS * 864e5).padStart(13, '0')}`, 100).then(async (old) => { await delImages(old.map((r) => r.data?.img).filter(Boolean)); await delDocs(old.map((r) => r.path)); }).catch(() => {});
      }
      // the push is sent after the answer (Cloudflare waitUntil), so sending feels instant; elsewhere it is still awaited
      const pushJob = notify({ name, text, q: body.q === true, re, dev, recent }); // never throws
      if (typeof req.waitUntil === 'function') { req.waitUntil(pushJob); if (awardJob) req.waitUntil(awardJob); } else { await pushJob; if (awardJob) await awardJob; }
      return res.status(201).json({ success: true, id: idOf(key), who: dev });
    }

    if (req.method === 'DELETE') {
      if (!(await requireAdmin(req, res))) return;
      const body = parseBody(req) || {};
      const ids = (Array.isArray(body.ids) ? body.ids : []).map((i) => `${PREFIX}${i}`).filter((p) => ID_RE.test(p)).slice(0, 100);
      if (!ids.length) return res.status(400).json({ success: false, error: 'valid ids required' });
      const gone = await Promise.all(ids.map((p) => getDoc(p).catch(() => null)));
      await delImages(gone.map((d) => d?.img).filter(Boolean));
      await delDocs(ids);
      return res.status(200).json({ success: true, deleted: ids.length });
    }
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('Rate chat error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}
