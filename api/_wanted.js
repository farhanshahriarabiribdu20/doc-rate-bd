// "কিনতে চাই" posts (owner, 12 Dec 2026): a farmer/dealer says what he wants to buy (like a Facebook post); the users who have the
// product answer with a comment (quantity, price, a few words) and the poster contacts them in the app. A post stays 15 DAYS
// (or until the poster says "পেয়ে গেছি", then it takes no more answers). Only with STORE=supabase (small rows + one optional
// picture in the Supabase Storage bucket `images`); Vercel Blob is never used, so no budget kind. Reached as /api/rate-submissions?wt=1.
//   GET  (public)   posts + answers of the last 15 days (edge cached 15 s)
//   POST (public)   {name, text, pr, cn, q, u, pc, dt, ph, img, dev, website}  -> a post;  {..., re:<post id>} -> an answer (q, pc optional)
//                   {action:'close'|'del'|'report', id, dev}
//   DELETE (admin)  {ids:[...]}  (a deleted post takes its answers and picture with it)
import { phoneAny } from './_phone.js';
import { createHash, randomBytes } from 'node:crypto';
import { award } from './_points.js';
import { AD_LABEL } from './market.js';
import { authProfile, pubId } from './_dirlib.js';
import { tagOf } from './_adminGoogle.js';
import { getDoc, putDoc, delDocs, readDocsRange, readDocsBefore, putImage, delImages, isSupabase } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { devHash } from './_push.js';
import { later, notifyNew, notifyOne } from './_activity.js';
import { decodeImage, EXT } from './_community.js';

const PREFIX = 'wanted/';
export const KEEP_DAYS = 15;
const PRODUCTS = ['broiler', 'sonali', 'color', 'layer_hen', 'egg', 'duck', 'quail', 'quailegg', 'doc', 'feed', 'litter', 'crop', 'veg', 'fruit', 'cow', 'goat', 'fish', 'milk', 'seed', 'equip', 'other'];
const UNITS = ['kg', 'pcs', 'hali', 'dozen', 'bag', 'mon', 'litre'];
const RESERVED_NAME = /admin|moderator|fosholnexa|ফসলনেক্সা|অ্যাডমিন|এডমিন|এ্যাডমিন|অ্যাডমীন|মডারেটর/i;
const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|xyz|info|bd|me|top|click|link)\b)/i;
const ID_RE = /^w-\d{13}-[a-f0-9]{6}$/;
const MAX_TEXT = 300;

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '');
const ipHash = (s) => createHash('sha256').update(`fn-community:${s}`).digest('hex').slice(0, 8); // same marks as the community, so one ban covers both
const ipOf = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();
const tsOf = (path) => Number(/w-(\d{13})-/.exec(path || '')?.[1]) || 0;
const idOf = (path) => path.slice(PREFIX.length);
const keyAt = (ms) => `${PREFIX}w-${String(Math.max(0, ms)).padStart(13, '0')}`;
const num = (v, min, max) => { const n = Number(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) && n >= min && n <= max ? Math.round(n * 100) / 100 : null; };
const contactOf = (body) => {
  const ph = phoneAny(body.ph);
  const dt = String(body.dt || '').replace(/[^\p{L}\p{M} ]/gu, '').trim().slice(0, 20);
  return { ...(ph ? { ph } : {}), ...(dt ? { dt } : {}) };
};
const pub = (row) => {
  const d = row.data;
  return {
    id: idOf(row.path), t: tsOf(row.path), name: d.name, text: d.text || '', re: d.re || '', pr: d.pr || '', cn: d.cn || '', q: d.q || 0, u: d.u || '', pc: d.pc || 0,
    img: d.img || '', pt: d.pt || '', pid: d.pid || '', who: d.dev || '', ph: d.ph || '', dt: d.dt || '', cl: d.closed ? 1 : 0
  };
};

let banCache = { at: 0, devs: [], ips: [] };
async function bans() {
  if (Date.now() - banCache.at < 30000) return banCache;
  const d = (await getDoc('community-ban.json')) || {};
  banCache = { at: Date.now(), devs: Array.isArray(d.devs) ? d.devs : [], ips: Array.isArray(d.ips) ? d.ips : [] };
  return banCache;
}

/** Deletes every post/answer older than 15 days together with its picture. Never throws; returns how many rows went. */
export async function purgeWanted(maxBatches = 5) {
  if (!isSupabase()) return 0;
  let gone = 0;
  try {
    const cutoff = keyAt(Date.now() - KEEP_DAYS * 864e5);
    for (let i = 0; i < maxBatches; i += 1) {
      const rows = await readDocsBefore(PREFIX, cutoff, 100);
      if (!rows.length) break;
      await delImages(rows.map((r) => r.data?.img).filter(Boolean));
      await delDocs(rows.map((r) => r.path));
      gone += rows.length;
      if (rows.length < 100) break;
    }
  } catch (err) { console.error('wanted purge failed', err); }
  return gone;
}

const hits = new Map();
const tooMany = (k, n) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 60000); a.push(now); hits.set(k, a); if (hits.size > 3000) hits.clear(); return a.length > n; };

async function act(req, res, body) {
  const devRaw = clean(body.dev, 40);
  if (!/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'অ্যাপটি নতুন করে খুলুন' });
  const dev = devHash(devRaw); const ip = ipHash(ipOf(req));
  const b = await bans();
  if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন এটা করতে পারবেন না' });
  if (tooMany(`a${dev}`, 20) || tooMany(`a${ip}`, 200)) return res.status(429).json({ success: false, error: 'একটু থামুন' });
  const id = String(body.id || '');
  if (!ID_RE.test(id)) return res.status(400).json({ success: false, error: 'পাওয়া যায়নি' });
  const key = `${PREFIX}${id}`;
  const row = await getDoc(key);
  if (!row || typeof row.name !== 'string' || tsOf(key) < Date.now() - KEEP_DAYS * 864e5) return res.status(404).json({ success: false, error: 'পোস্টটি আর নেই' });
  if (body.action === 'report') {
    if (row.dev === dev) return res.status(400).json({ success: false, error: 'নিজের লেখা রিপোর্ট করা যায় না' });
    await putDoc(key, { ...row, rep: { ...(row.rep && typeof row.rep === 'object' ? row.rep : {}), [dev]: 1 } });
    return res.status(200).json({ success: true });
  }
  if (!row.dev || row.dev !== dev) return res.status(403).json({ success: false, error: 'শুধু নিজের লেখায় এটা করা যায়' });
  if (body.action === 'close') {
    if (row.re) return res.status(400).json({ success: false, error: 'শুধু পোস্ট বন্ধ করা যায়' });
    await putDoc(key, { ...row, closed: true });
    return res.status(200).json({ success: true });
  }
  if (body.action === 'del') {
    const all = row.re ? [] : (await readDocsRange(PREFIX, { limit: 200 })).filter((r) => r.data?.re === id);
    await delImages([row.img, ...all.map((r) => r.data?.img)].filter(Boolean));
    await delDocs([key, ...all.map((r) => r.path)]);
    return res.status(200).json({ success: true });
  }
  return res.status(400).json({ success: false, error: 'অজানা কাজ' });
}

export default async function wantedHandler(req, res) {
  noStore(res);
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, items: [] });
  try {
    if (req.method === 'GET') {
      const oldest = Date.now() - KEEP_DAYS * 864e5;
      const rows = (await readDocsRange(PREFIX, { limit: 200 })).filter((r) => r.data && typeof r.data.name === 'string' && tsOf(r.path) >= oldest && Object.keys(r.data.rep || {}).length < 3);
      const posts = new Set(rows.filter((r) => !r.data.re).map((r) => idOf(r.path)));
      res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=20');
      if (Math.random() < 0.03) await purgeWanted(1); // a cache miss now and then also tidies up
      return res.status(200).json({ success: true, enabled: true, keepDays: KEEP_DAYS, items: rows.filter((r) => !r.data.re || posts.has(r.data.re)).map(pub) });
    }

    if (req.method === 'POST') {
      const body = parseBody(req) || {};
      if (['close', 'del', 'report'].includes(body.action)) return act(req, res, body);
      if (body.website) return res.status(200).json({ success: true }); // honeypot
      const re = ID_RE.test(String(body.re || '')) ? String(body.re) : '';
      const text = clean(body.text, MAX_TEXT);
      const name = clean(body.name, 30).replace(/\n/g, ' ');
      const devRaw = clean(body.dev, 40);
      if (!name) return res.status(400).json({ success: false, error: 'আপনার নাম লিখুন' });
      if (!/^[a-z0-9]{16,40}$/.test(devRaw)) return res.status(400).json({ success: false, error: 'অ্যাপটি নতুন করে খুলুন' });
      if (RESERVED_NAME.test(name)) return res.status(400).json({ success: false, error: 'এই নামটি ব্যবহার করা যাবে না, অন্য নাম লিখুন' });
      const custom = clean(body.cn, 40).replace(/\n/g, ' ');
      if (LINK_RE.test(text) || LINK_RE.test(name) || LINK_RE.test(custom)) return res.status(400).json({ success: false, error: 'এখানে লিংক বা ওয়েবসাইটের ঠিকানা দেওয়া যাবে না' });
      const contact = contactOf(body);
      let fields;
      if (re) {
        if (text.length < 3) return res.status(400).json({ success: false, error: 'কিছু লিখুন (অন্তত ৩ অক্ষর)' });
        const q = body.q === '' || body.q == null ? 0 : num(body.q, 0, 1e7);
        const pc = body.pc === '' || body.pc == null ? 0 : num(body.pc, 0, 1e7);
        if (q === null || pc === null) return res.status(400).json({ success: false, error: 'পরিমাণ ও দামে শুধু সংখ্যা লিখুন' });
        fields = { q, pc };
      } else {
        if (!PRODUCTS.includes(body.pr)) return res.status(400).json({ success: false, error: 'কী কিনতে চান বেছে নিন' });
        const q = num(body.q, 1, 1e7);
        const pc = body.pc === '' || body.pc == null ? 0 : num(body.pc, 0, 1e7);
        if (q === null) return res.status(400).json({ success: false, error: 'পরিমাণ লিখুন' });
        if (pc === null) return res.status(400).json({ success: false, error: 'দামে শুধু সংখ্যা লিখুন' });
        if (!UNITS.includes(body.u)) return res.status(400).json({ success: false, error: 'একক বেছে নিন' });
        if (!contact.dt) return res.status(400).json({ success: false, error: 'জেলা বেছে নিন' });
        if (body.pr === 'other' && custom.length < 2) return res.status(400).json({ success: false, error: 'পণ্যের নাম লিখুন' });
        fields = { pr: body.pr, q, u: body.u, pc, ...(body.pr === 'other' ? { cn: custom } : {}) };
      }
      const dev = devHash(devRaw); const ip = ipHash(ipOf(req));
      const b = await bans();
      if (b.devs.includes(dev) || b.ips.includes(ip)) return res.status(403).json({ success: false, error: 'আপনি এখন লিখতে পারবেন না' });
      const img = !re && body.img ? decodeImage(body.img) : null;
      if (img?.error) return res.status(400).json({ success: false, error: img.error });
      const now = Date.now();
      const recent = await readDocsRange(PREFIX, { limit: 200 });
      const mine = recent.filter((r) => r.data && r.data.dev === dev);
      const net = recent.filter((r) => r.data && r.data.ip === ip); // whole network: far looser, many phones share one address
      if (mine.filter((r) => now - tsOf(r.path) < 60000).length >= 3 || net.filter((r) => now - tsOf(r.path) < 60000).length >= 15) return res.status(429).json({ success: false, error: 'একটু থামুন, এক মিনিটে অনেক লেখা হয়ে গেছে' });
      if (mine.filter((r) => now - tsOf(r.path) < 600000).length >= 12) return res.status(429).json({ success: false, error: 'অনেক লেখা হয়ে গেছে, কিছুক্ষণ পরে লিখুন' });
      if (!re && mine.filter((r) => !r.data.re && now - tsOf(r.path) < 864e5).length >= 5) return res.status(429).json({ success: false, error: 'আজ অনেক পোস্ট হয়ে গেছে, কাল আবার দিন' });
      if (text && mine.some((r) => r.data.text === text && now - tsOf(r.path) < 300000)) return res.status(400).json({ success: false, error: 'এই লেখা আপনি একটু আগেই পাঠিয়েছেন' });
      let owner = '';
      if (re) {
        const parent = await getDoc(`${PREFIX}${re}`);
        if (!parent || typeof parent.name !== 'string' || parent.re || tsOf(`${PREFIX}${re}`) < now - KEEP_DAYS * 864e5) return res.status(404).json({ success: false, error: 'পোস্টটি আর নেই' });
        if (parent.closed) return res.status(400).json({ success: false, error: 'এই পোস্টে আর উত্তর নেওয়া হচ্ছে না, ওনি পেয়ে গেছেন' });
        owner = parent.dev;
        if (parent.dev === dev) return res.status(400).json({ success: false, error: 'নিজের পোস্টে নিজে উত্তর দেওয়া যায় না' });
        if (recent.filter((r) => r.data?.re === re && r.data.dev === dev).length >= 3) return res.status(400).json({ success: false, error: 'এই পোস্টে আপনি আগেই উত্তর দিয়েছেন' });
      }
      const pf = body.gid && body.gauth ? await authProfile(body.gid, body.gauth) : null;
      let url = '';
      if (img) {
        try { url = await putImage(`wanted/c.${EXT[img.type]}`, img.buf, img.type, 'wanted'); }
        catch (err) { console.error('wanted image failed', err); return res.status(502).json({ success: false, error: 'ছবি দেওয়া যায়নি, আবার চেষ্টা করুন বা ছবি ছাড়া লিখুন' }); }
      }
      const key = `${keyAt(now)}-${randomBytes(3).toString('hex')}`;
      try {
        await putDoc(key, {
          name, text, re, img: url, dev, ip, ...contact, ...fields,
          ...(pf ? { pt: await tagOf(body.gid, pf.k), pid: pubId(body.gid) } : {})
        });
      } catch (err) { if (url) await delImages([url]); throw err; }
      if (pf) await award(pf, body.gid, re ? 'answer' : 'post'); // leaderboard points (never throws)
      await later(req, () => (re
        ? notifyOne(owner, { title: 'আপনার "কিনতে চাই" পোস্টে উত্তর এসেছে', body: `${name}${text ? `: ${text}` : ' দাম জানিয়েছেন'}`, open: 'wanted', id: `wt-${re}` })
        : notifyNew('wanted', { title: '🛒 একজন কিনতে চান', body: [body.pr === 'other' ? custom : AD_LABEL[body.pr], contact.dt].filter(Boolean).join(' · '), dev })));
      if (Math.random() < 0.1) await purgeWanted(1);
      return res.status(201).json({ success: true, id: idOf(key), who: dev });
    }

    if (req.method === 'DELETE') {
      if (!(await requireAdmin(req, res))) return;
      const body = parseBody(req) || {};
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter((i) => ID_RE.test(String(i))).slice(0, 100);
      if (!ids.length) return res.status(400).json({ success: false, error: 'valid ids required' });
      const all = await readDocsRange(PREFIX, { limit: 200 });
      const gone = all.filter((r) => ids.includes(idOf(r.path)) || ids.includes(r.data?.re));
      const paths = [...new Set([...ids.map((i) => `${PREFIX}${i}`), ...gone.map((r) => r.path)])];
      await delImages(gone.map((r) => r.data?.img).filter(Boolean));
      await delDocs(paths);
      return res.status(200).json({ success: true, deleted: paths.length });
    }
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('Wanted error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}
