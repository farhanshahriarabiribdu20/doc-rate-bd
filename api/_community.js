// Community board (shown as "খামারি পোস্ট"): farmers, dealers and others post a question or a story (with one picture if they like), others
// answer and say "ঠিক আছে / ভুল". EVERYTHING OLDER THAN 30 DAYS DISAPPEARS (owner, 26 Dec 2026; 7 days before that): the lists never show older rows,
// and the rows plus their pictures are really deleted by a clean-up (daily cron + now and then on a post). Only with
// STORE=supabase (small rows + pictures in the Supabase Storage bucket `images`; Vercel Blob is never used, so no budget kind).
// Reached as /api/rate-submissions?cm=1.
// TWO BOARDS with the same code (owner, 2 Jan 2027): "খামারি পোস্ট" (rows p-…) and "ডিলার ও পাইকার পোস্ট" (rows t-…, &b=t on GET, b:'t' on a new post).
// The first letter of an id says which board it belongs to. On the second one only dealers, paikars and the admin write posts; everybody reads and comments.
//   GET  (public)         newest 200 rows of the last 30 days (edge cached 15 s); `next` = there is more, asked for with &before=<next>
//   POST (public)         {name, text, c, re, img (data URL), dev, website} -> one post, or an answer when `re` is a post id
//                         {action:'vote', id, v:1|-1|0, dev} -> check an answer
//   GET  (admin) &admin=1 same list with the hidden device marks     DELETE (admin) {ids:[...]}
//   POST (admin) {action:'ban'|'unban', dev, ip} | {action:'admin_post', text, c, re}
import { phoneAny } from './_phone.js';
import { createHash, randomBytes } from 'node:crypto';
import { award } from './_points.js';
import { authProfile, pubId, dtOf } from './_dirlib.js';
import { dirTypeOf } from './_dir.js';
import { tagOf } from './_adminGoogle.js';
import { getDoc, putDoc, delDocs, readDocsRange, readDocsBefore, putImage, delImages, isSupabase } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { devHash } from './_push.js';
import { later, notifyNew, notifyOne } from './_activity.js';

const PREFIX = 'community/';
const BAN_PATH = 'community-ban.json';
export const KEEP_DAYS = 30;
const TOPICS = ['rate', 'dis', 'feed', 'sell', 'other'];
const topicOf = (v) => (TOPICS.includes(v) ? v : 'other');
const RESERVED_NAME = /admin|moderator|fosholnexa|ফসলনেক্সা|অ্যাডমিন|এডমিন|এ্যাডমিন|অ্যাডমীন|মডারেটর/i;
const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|xyz|info|bd|me|top|click|link)\b)/i;
const ID_RE = /^[pt]-\d{13}-[a-f0-9]{6}$/;
const BOARDS = ['p', 't'];
const boardOf = (v) => (v === 't' ? 't' : 'p');
const MAX_POST = 600;
const MAX_REPLY = 300;
const MAX_IMG_BYTES = 450 * 1024; // the app shrinks a picture to ~100-200 KB before sending
export const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '');
const hash = devHash;
const ipHash = (s) => createHash('sha256').update(`fn-community:${s}`).digest('hex').slice(0, 8);
const ipOf = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();
const tsOf = (path) => Number(/[pt]-(\d{13})-/.exec(path || '')?.[1]) || 0;
const idOf = (path) => path.slice(PREFIX.length);
const keyAt = (ms, b = 'p') => `${PREFIX}${b}-${String(Math.max(0, ms)).padStart(13, '0')}`;
const tally = (voters) => { const v = Object.values(voters && typeof voters === 'object' ? voters : {}); return { up: v.filter((x) => x === 1).length, down: v.filter((x) => x === -1).length }; };
const contactOf = (body) => {
  const ph = phoneAny(body.ph);
  const dt = dtOf(body.dt);
  return { ...(ph ? { ph } : {}), ...(dt ? { dt } : {}) };
};
const KINDS = ['q', 'd', 'b', 'w', 's']; // question / discussion / batch report; dealers' board: wants to buy / sells (the app's post types); '' = plain post
const kindOf = (v) => (KINDS.includes(v) ? v : '');
const pub = (row) => ({ ...(row.data.pid ? { pid: row.data.pid } : {}), k: kindOf(row.data.k), pt: row.data.pt || '', lk: Object.keys(row.data.likes || {}).length, vn: row.data.vn || 0, id: idOf(row.path), t: tsOf(row.path), name: row.data.name, text: row.data.text, c: topicOf(row.data.c), re: row.data.re || '', img: row.data.img || '', who: row.data.dev || '', mod: !!row.data.mod, ph: row.data.ph || '', dt: row.data.dt || '', ...tally(row.data.voters) });

export function magicOk(buf, type) {
  if (type === 'image/jpeg') return buf.length > 4 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (type === 'image/png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  return buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
}
export function decodeImage(d) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof d === 'string' ? d : '');
  if (!m) return { error: 'শুধু JPG, PNG বা WebP ছবি দিন' };
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > MAX_IMG_BYTES) return { error: 'ছবি খুব বড়, ছোট ছবি দিন' };
  if (!magicOk(buf, m[1])) return { error: 'ছবির ফাইলটি সঠিক নয়' };
  return { buf, type: m[1] };
}

let banCache = { at: 0, devs: [], ips: [] };
async function bans() {
  if (Date.now() - banCache.at < 30000) return banCache;
  const d = (await getDoc(BAN_PATH)) || {};
  banCache = { at: Date.now(), devs: Array.isArray(d.devs) ? d.devs : [], ips: Array.isArray(d.ips) ? d.ips : [] };
  return banCache;
}

/** Deletes every post/answer older than KEEP_DAYS together with its picture. Safe to call often; returns how many rows went. Never throws. */
export async function purgeCommunity(maxBatches = 5) {
  if (!isSupabase()) return 0;
  let gone = 0;
  try {
    for (const b of BOARDS) {
      const cutoff = keyAt(Date.now() - KEEP_DAYS * 864e5, b);
      for (let i = 0; i < maxBatches; i += 1) {
        const rows = await readDocsBefore(`${PREFIX}${b}-`, cutoff, 100);
        if (!rows.length) break;
        await delImages(rows.map((r) => r.data?.img).filter(Boolean));
        await delDocs(rows.map((r) => r.path));
        gone += rows.length;
        if (rows.length < 100) break;
      }
    }
  } catch (err) { console.error('community purge failed', err); }
  return gone;
}

/** Every row from `id` on (an answer is always newer than its post), however busy the month was. */
async function rowsFrom(id) {
  const out = [];
  const board = `${PREFIX}${id[0]}-`;
  let after = `${PREFIX}${id.slice(0, 15)}`; // "p-" + 13-digit time: sorts just before the row itself
  for (let i = 0; i < 40; i += 1) {
    const rows = await readDocsRange(board, { after, limit: 200 });
    out.push(...rows);
    if (rows.length < 200) break;
    after = rows[rows.length - 1].path;
  }
  return out;
}

const voteHits = new Map();
const voteTooMany = (k, max = 20) => { const now = Date.now(); const a = (voteHits.get(k) || []).filter((t) => now - t < 60000); a.push(now); voteHits.set(k, a); if (voteHits.size > 3000) voteHits.clear(); return a.length > max; };
async function vote(req, res, body) {
  const id = String(body.id || ''); const v = Number(body.v);
  const devRaw = clean(body.dev, 40);
  if (!ID_RE.test(id) || ![1, -1, 0].includes(v) || !/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'মতামত নেওয়া যায়নি' });
  const dev = hash(devRaw); const ip = ipHash(ipOf(req));
  const b = await bans();
  if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন মতামত দিতে পারবেন না' });
  if (voteTooMany(`d${dev}`) || voteTooMany(`i${ip}`, 200)) return res.status(429).json({ success: false, error: 'একটু থামুন, অনেক মতামত দেওয়া হয়ে গেছে' });
  const key = `${PREFIX}${id}`;
  const row = await getDoc(key);
  if (!row || typeof row.text !== 'string' || tsOf(key) < Date.now() - KEEP_DAYS * 864e5) return res.status(404).json({ success: false, error: 'লেখাটি আর নেই' });
  if (!row.re) return res.status(400).json({ success: false, error: 'শুধু উত্তরে ঠিক/ভুল বলা যায়' });
  if (row.dev === dev) return res.status(400).json({ success: false, error: 'নিজের উত্তরে ঠিক/ভুল বলা যায় না' });
  const voters = { ...(row.voters && typeof row.voters === 'object' ? row.voters : {}) };
  if (v === 0) delete voters[dev]; else voters[dev] = v;
  await putDoc(key, { ...row, voters });
  return res.status(200).json({ success: true, ...tally(voters), mine: v, who: dev });
}

// ---- Facebook-style extras (owner, 11 Dec 2026): like, view count, delete own post, report ----
async function liveRow(res, id) {
  const key = `${PREFIX}${id}`;
  const row = await getDoc(key);
  if (!row || typeof row.text !== 'string' || tsOf(key) < Date.now() - KEEP_DAYS * 864e5) { res.status(404).json({ success: false, error: 'লেখাটি আর নেই' }); return null; }
  return { key, row };
}
async function social(req, res, body) {
  const devRaw = clean(body.dev, 40);
  if (!/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'অ্যাপটি নতুন করে খুলুন' });
  const dev = hash(devRaw); const ip = ipHash(ipOf(req));
  const b = await bans();
  if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন এটা করতে পারবেন না' });
  if (voteTooMany(`s${dev}`) || voteTooMany(`s${ip}`, 200)) return res.status(429).json({ success: false, error: 'একটু থামুন' });
  if (body.action === 'view') {
    const ids = (Array.isArray(body.ids) ? body.ids : []).filter((i) => ID_RE.test(String(i))).slice(0, 8);
    for (const id of ids) {
      const key = `${PREFIX}${id}`; const row = await getDoc(key);
      if (row && typeof row.text === 'string' && !row.re) await putDoc(key, { ...row, vn: (row.vn || 0) + 1 });
    }
    return res.status(200).json({ success: true });
  }
  const id = String(body.id || '');
  if (!ID_RE.test(id)) return res.status(400).json({ success: false, error: 'পাওয়া যায়নি' });
  const got = await liveRow(res, id); if (!got) return;
  const { key, row } = got;
  if (body.action === 'like') {
    const likes = { ...(row.likes && typeof row.likes === 'object' ? row.likes : {}) };
    if (Number(body.v) === 1) likes[dev] = 1; else delete likes[dev];
    await putDoc(key, { ...row, likes });
    return res.status(200).json({ success: true, lk: Object.keys(likes).length, who: dev });
  }
  if (body.action === 'report') {
    if (row.dev === dev) return res.status(400).json({ success: false, error: 'নিজের লেখা রিপোর্ট করা যায় না' });
    const rep = { ...(row.rep && typeof row.rep === 'object' ? row.rep : {}), [dev]: 1 };
    await putDoc(key, { ...row, rep });
    return res.status(200).json({ success: true });
  }
  if (body.action === 'del') {
    if (!row.dev || row.dev !== dev) return res.status(403).json({ success: false, error: 'শুধু নিজের লেখা মোছা যায়' });
    const all = row.re ? [] : (await rowsFrom(id)).filter((r) => r.data?.re === id);
    await delImages([row.img, ...all.map((r) => r.data?.img)].filter(Boolean));
    await delDocs([key, ...all.map((r) => r.path)]);
    return res.status(200).json({ success: true });
  }
  return res.status(400).json({ success: false, error: 'অজানা কাজ' });
}

export default async function communityHandler(req, res) {
  noStore(res);
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, items: [] });
  try {
    if (req.method === 'GET') {
      const admin = !!req.query?.admin;
      if (admin && !(await requireAdmin(req, res))) return;
      const oldest = Date.now() - KEEP_DAYS * 864e5;
      const board = boardOf(req.query?.b);
      const before = ID_RE.test(String(req.query?.before || '')) && String(req.query.before)[0] === board ? `${PREFIX}${req.query.before}` : '';
      const page = await readDocsRange(`${PREFIX}${board}-`, { limit: 200, before }); // oldest first
      const next = page.length === 200 && tsOf(page[0].path) >= oldest ? idOf(page[0].path) : '';
      const rows = page.filter((r) => r.data && typeof r.data.text === 'string' && tsOf(r.path) >= oldest);
      if (!admin) res.setHeader('Cache-Control', before ? 'public, s-maxage=60, stale-while-revalidate=60' : 'public, s-maxage=15, stale-while-revalidate=20');
      if (Math.random() < 0.03) await purgeCommunity(1); // a cache miss now and then also tidies up
      return res.status(200).json({ success: true, enabled: true, keepDays: KEEP_DAYS, next, items: rows.filter((r) => admin || Object.keys(r.data.rep || {}).length < 3).map((r) => (admin ? { ...pub(r), dev: r.data.dev, ip: r.data.ip, rp: Object.keys(r.data.rep || {}).length } : pub(r))) });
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
      if (body.action === 'vote') return vote(req, res, body);
      if (['like', 'view', 'report', 'del'].includes(body.action)) return social(req, res, body);
      if (body.action === 'admin_post') {
        if (!(await requireAdmin(req, res))) return;
        const text = clean(body.text, MAX_POST);
        if (!text) return res.status(400).json({ success: false, error: 'কিছু লিখুন' });
        const re = ID_RE.test(String(body.re || '')) ? String(body.re) : '';
        const key = `${keyAt(Date.now(), boardOf(re ? re[0] : body.b))}-${randomBytes(3).toString('hex')}`;
        await putDoc(key, { name: 'অ্যাডমিন', text, c: topicOf(body.c), re, img: '', dev: '', ip: '', mod: true });
        return res.status(201).json({ success: true, id: idOf(key) });
      }

      if (body.website) return res.status(200).json({ success: true }); // honeypot
      const re = ID_RE.test(String(body.re || '')) ? String(body.re) : '';
      const board = boardOf(re ? re[0] : body.b); // an answer stays on the board of its post
      const text = clean(body.text, re ? MAX_REPLY : MAX_POST);
      const name = clean(body.name, 30).replace(/\n/g, ' ');
      const devRaw = clean(body.dev, 40);
      if (text.length < 3) return res.status(400).json({ success: false, error: 'কিছু লিখুন (অন্তত ৩ অক্ষর)' });
      if (!name) return res.status(400).json({ success: false, error: 'আপনার নাম লিখুন' });
      if (!/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'অ্যাপটি নতুন করে খুলুন' });
      if (RESERVED_NAME.test(name)) return res.status(400).json({ success: false, error: 'এই নামটি ব্যবহার করা যাবে না, অন্য নাম লিখুন' });
      if (LINK_RE.test(text) || LINK_RE.test(name)) return res.status(400).json({ success: false, error: 'এখানে লিংক বা ওয়েবসাইটের ঠিকানা দেওয়া যাবে না' });
      const dev = hash(devRaw); const ip = ipHash(ipOf(req));
      const b = await bans();
      if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন লিখতে পারবেন না' });
      const img = body.img ? decodeImage(body.img) : null;
      if (img?.error) return res.status(400).json({ success: false, error: img.error });
      const now = Date.now();
      const recent = await readDocsRange(`${PREFIX}${board}-`, { limit: 200 });
      const mine = recent.filter((r) => r.data && r.data.dev === dev);
      const net = recent.filter((r) => r.data && r.data.ip === ip); // whole network: far looser, many phones share one address
      if (mine.filter((r) => now - tsOf(r.path) < 60000).length >= 3 || net.filter((r) => now - tsOf(r.path) < 60000).length >= 15) return res.status(429).json({ success: false, error: 'একটু থামুন, এক মিনিটে অনেক লেখা হয়ে গেছে' });
      if (mine.filter((r) => now - tsOf(r.path) < 600000).length >= 12) return res.status(429).json({ success: false, error: 'অনেক লেখা হয়ে গেছে, কিছুক্ষণ পরে লিখুন' });
      if (img && mine.filter((r) => r.data.img && now - tsOf(r.path) < 864e5).length >= 10) return res.status(429).json({ success: false, error: 'আজ অনেক ছবি দেওয়া হয়ে গেছে, কাল আবার দিন' });
      if (mine.some((r) => r.data.text === text && now - tsOf(r.path) < 300000)) return res.status(400).json({ success: false, error: 'এই লেখা আপনি একটু আগেই পাঠিয়েছেন' });
      let owner = '';
      if (re) {
        const parent = await getDoc(`${PREFIX}${re}`);
        if (!parent || typeof parent.text !== 'string' || parent.re || tsOf(`${PREFIX}${re}`) < now - KEEP_DAYS * 864e5) return res.status(404).json({ success: false, error: 'পোস্টটি আর নেই' });
        owner = parent.dev !== dev ? parent.dev : '';
      }
      const pf = body.gid && body.gauth ? await authProfile(body.gid, body.gauth) : null;
      let tag = pf ? await tagOf(body.gid, pf.k) : '';
      if (board === 't' && pf && !['admin', 'dealer', 'paikar'].includes(tag)) tag = (await dirTypeOf(body.gid)) || tag; // listed as a dealer / paikar with another profile type
      if (board === 't' && !re && !['admin', 'dealer', 'paikar'].includes(tag)) return res.status(403).json({ success: false, code: 'TRADER', error: pf ? 'এখানে ডিলার ও পাইকাররা পোস্ট দেন। ডিলার ও পাইকারের তালিকায় আগে আপনার নাম যোগ করুন' : 'পোস্ট দিতে আগে লগইন করুন' });
      let url = '';
      if (img) {
        try { url = await putImage(`community/c.${EXT[img.type]}`, img.buf, img.type, 'community'); }
        catch (err) { console.error('community image failed', err); return res.status(502).json({ success: false, error: 'ছবি দেওয়া যায়নি, আবার চেষ্টা করুন বা ছবি ছাড়া লিখুন' }); }
      }
      const key = `${keyAt(now, board)}-${randomBytes(3).toString('hex')}`;
      try { await putDoc(key, { name, text, c: re ? 'other' : topicOf(body.c), re, img: url, dev, ip, ...contactOf(body), ...(re ? {} : { k: kindOf(body.k) }), ...(pf ? { pt: tag, pid: pubId(body.gid) } : {}) }); }
      catch (err) { if (url) await delImages([url]); throw err; }
      if (pf) await award(pf, body.gid, re ? 'answer' : 'post'); // leaderboard points (never throws)
      await later(req, () => (re
        ? owner && notifyOne(owner, { title: 'আপনার পোস্টে উত্তর এসেছে', body: `${name}: ${text}`, open: board === 't' ? 'tpost' : 'comm', id: `cm-${re}` })
        : board === 't' ? notifyNew('tpost', { title: '🚚 নতুন ডিলার ও পাইকার পোস্ট', body: `${name}: ${text}`, dev })
          : notifyNew('comm', { title: '👥 নতুন খামারি পোস্ট', body: `${name}: ${text}`, dev })));
      if (Math.random() < 0.1) await purgeCommunity(1);
      return res.status(201).json({ success: true, id: idOf(key), who: dev });
    }

    if (req.method === 'DELETE') {
      if (!(await requireAdmin(req, res))) return;
      const body = parseBody(req) || {};
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter((i) => ID_RE.test(String(i))).slice(0, 100);
      if (!ids.length) return res.status(400).json({ success: false, error: 'valid ids required' });
      // a deleted post takes its answers with it
      const all = (await Promise.all(BOARDS.map((b) => ids.filter((i) => i[0] === b).sort()[0]).filter(Boolean).map(rowsFrom))).flat();
      const gone = all.filter((r) => ids.includes(idOf(r.path)) || ids.includes(r.data?.re));
      const paths = [...new Set([...ids.map((i) => `${PREFIX}${i}`), ...gone.map((r) => r.path)])];
      await delImages(gone.map((r) => r.data?.img).filter(Boolean));
      await delDocs(paths);
      return res.status(200).json({ success: true, deleted: paths.length });
    }
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('Community error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}
