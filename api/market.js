import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { putImage, delImages, isSupabase, getDoc, readDocsRange } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { readFresh, writeFresh } from './_fresh.js';
import { allow } from './_budget.js';
import { pubId, senderId } from './_dirlib.js';
import { askNumber, dropPicture, interestedIn } from './_piccom.js';
import { later, notifyNew } from './_activity.js';
import { devHash } from './_push.js';
import { DISTRICTS } from '../src/data/districts.js';

// Seller marketplace: NO login. Anyone posts a listing with name, mobile number and location. The
// seller is identified by the mobile number; the browser that posted keeps a private edit key per
// listing so the poster can mark it sold / renew / delete it later.
//
//   GET  ?                         (public) -> live listings (CDN cached)
//   POST {action:'post'}           (public) -> new listing, returns {id, editKey}
//   POST {action:'mine'}           (public) -> status of my listings, given [{id, key}] from this browser
//   POST {action:'update'}         (public, needs the listing's editKey) -> sold, renew, delete
//   POST {action:'rate'}           (public) -> buyer star rating
//   POST {action:'report'}         (public) -> report an ad; 3 different devices hide it (admin can still see/delete it)
//   GET  ?kind=buy                 (public) -> "কিনতে চাই" ads (the default list is sell ads only, so the website is unchanged)
//   GET  ?admin=1                  (admin)  -> every listing
//   POST {action:'admin'}          (admin)  -> delete, ban, verified tick, rating reset (no approval: ads go live at once)
//
// Storage is Vercel Blob. The free plan has only ~2,000 write/list operations a month shared with the
// whole site, so there is exactly ONE blob for all listings and ONE small blob per account. A listing
// costs one write; browsing costs nothing (CDN cache).
const LISTINGS_PATH = 'market/listings.json';
const USER_PREFIX = 'market/u/';
const LISTING_TTL_MS = 30 * 24 * 3600 * 1000;
// chick ads from the app's own form (`cb` = breed): a week, one per breed and seller a day, only with a login
const CHICK_TTL_MS = 7 * 24 * 3600 * 1000;
const CHICKS = { broiler: 'ব্রয়লার', color: 'কালার বার্ড', sonali: 'সোনালী', layer: 'লেয়ার', cock: 'কক', fayoumi: 'ফাওমি', desi: 'দেশি', duck: 'হাঁস', quail: 'কোয়েল', other: 'অন্যান্য' };
const MAX_CHICK_IMAGES = 5;
// one post can offer several breeds: `bs` [{b breed, q pieces, p price (0 = ask), c company}] (only stored for 2+; cb/quantity/price then hold the first breed, the total and the lowest price)
const chickName = (keys) => `${keys.slice(0, 3).map((k) => CHICKS[k]).join(', ')}${keys.length > 3 ? ` ও আরও ${(keys.length - 3).toLocaleString('bn-BD')} জাতের` : ''}`;
// `ez` = the easy post: only a text and pictures; `tg` = the breeds found in the text or tapped (may be empty), no pieces or price
const breedsOf = (it) => (it.ez ? (it.tg?.length ? it.tg : ['other']) : Array.isArray(it.bs) ? it.bs.map((x) => x.b) : it.cb ? [it.cb] : []);
function readBreeds(raw) {
  const out = [];
  for (const r of raw.slice(0, 10)) {
    const b = String(r?.b || '');
    if (!Object.hasOwn(CHICKS, b) || out.some((x) => x.b === b)) return { error: 'বাচ্চার জাত ঠিক করে বেছে নিন' };
    const q = Number(r.q), p = Math.round(Number(r.p || 0) * 100) / 100;
    if (!Number.isInteger(q) || q < 1 || q > 1000000) return { error: `${CHICKS[b]}: কত পিস তা লিখুন` };
    if (!Number.isFinite(p) || p < 0 || p > 1000) return { error: `${CHICKS[b]}: দাম ঠিক করে লিখুন` };
    out.push({ b, q, p, c: str(r.c, 30) });
  }
  return { list: out };
}
const ttlOf = (it) => (it.cb ? CHICK_TTL_MS : LISTING_TTL_MS);
const KEEP_MS = 30 * 24 * 3600 * 1000; // old listings are dropped after this
const MAX_ACTIVE_PER_SELLER = 5; // per phone number
const MAX_ACTIVE_PER_IP = 60; // one address = a whole mobile network, only against floods
const MAX_POSTS_PER_IP_DAY = 40;
const MAX_MINE = 20;
const MAX_IMAGES = 1; // pictures per listing (phone photos are shrunk in the browser first)
const MAX_IMAGE_BYTES = 450 * 1024;
const IMG_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_ITEMS = 600;
const MAX_RATED_SELLERS = 500;
const MAX_VOTERS = 100; // per seller
const MIN_FORM_MS = 2500;
const REPORT_HIDE_AT = 3; // distinct devices that must report an ad before it is hidden (admin still sees it)

const PRODUCTS = ['broiler', 'sonali', 'color', 'layer_hen', 'egg', 'duck', 'quail', 'quailegg', 'doc', 'feed', 'litter', 'crop', 'veg', 'fruit', 'cow', 'goat', 'fish', 'milk', 'seed', 'equip', 'other'];
export const AD_LABEL = { broiler: 'ব্রয়লার মুরগি', sonali: 'সোনালী মুরগি', color: 'কালার মুরগি', layer_hen: 'লেয়ার মুরগি', egg: 'ডিম', duck: 'হাঁস', quail: 'কোয়েল পাখি', quailegg: 'কোয়েলের ডিম', doc: 'বাচ্চা', feed: 'ফিড', litter: 'লিটার', crop: 'ধান/চাল/ডাল', veg: 'সবজি', fruit: 'ফল', cow: 'গরু', goat: 'ছাগল', fish: 'মাছ', milk: 'দুধ', seed: 'সার/বীজ', equip: 'সরঞ্জাম', other: 'অন্যান্য' };
const UNITS = ['kg', 'pcs', 'hali', 'dozen', 'bag', 'mon', 'litre'];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const strMulti = (v, max) => (typeof v === 'string' ? v.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '');

const secret = () => process.env.MARKET_SECRET || process.env.ADMIN_PASSWORD || '';
const hmac = (data) => createHmac('sha256', secret()).update(data).digest();
const b64 = (buf) => Buffer.from(buf).toString('base64url');

const hashKey = (key) => hmac(`edit:${key}`).toString('hex').slice(0, 32);

const emptyStore = () => ({ settings: { requireApproval: false }, banned: [], verified: [], ratings: {}, items: [] });

// Older / copied listings may miss a field. Without this an ad looked "চালু" in admin but the public list skipped it
// (the public list needs status === 'live' and a numeric expiresAt in the future).
const KNOWN = ['live', 'sold', 'hidden'];
function normalizeItem(it) {
  const createdAt = Number(it.createdAt) || Date.now();
  const expiresAt = Number(it.expiresAt);
  return {
    ...it,
    createdAt,
    status: KNOWN.includes(it.status) ? it.status : 'live', // 'pending' (old approval mode) and unknown values go live
    expiresAt: Number.isFinite(expiresAt) && expiresAt > 0 ? expiresAt : createdAt + LISTING_TTL_MS
  };
}

async function readStore() {
  const data = await readFresh(LISTINGS_PATH);
  const base = emptyStore();
  if (!data || typeof data !== 'object') return base;
  return {
    v: Number(data.v) || 0,
    settings: { requireApproval: false }, // ads are published at once; the admin can only delete / block
    banned: Array.isArray(data.banned) ? data.banned.filter((x) => typeof x === 'string').slice(0, 500) : [],
    verified: Array.isArray(data.verified) ? data.verified.filter((x) => typeof x === 'string').slice(0, 500) : [],
    ratings: data.ratings && typeof data.ratings === 'object' && !Array.isArray(data.ratings) ? data.ratings : {},
    items: (Array.isArray(data.items) ? data.items : []).filter((it) => it && it.id).map(normalizeItem)
  };
}

/**
 * Read -> change -> write -> read back. If another request overwrote ours in between (blob has no
 * transactions) the change is applied again, up to 3 tries.
 */
async function mutateStore(change, verify, kind = 'ad') {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const store = await readStore();
    const outcome = change(store);
    if (outcome && outcome.error) return outcome;
    const { v: prevV, ...data } = store;
    await writeFresh(LISTINGS_PATH, data, prevV, kind);
    const check = await readStore();
    if (verify(check)) return { ...(outcome || {}), store: check };
    await wait(150 + Math.random() * 250);
  }
  return { error: 'সার্ভার ব্যস্ত, আবার চেষ্টা করুন', status: 503 };
}

// ---------- listings ----------
const isActive = (it) => it.status === 'pending' || it.status === 'live';
const isLive = (it, now) => it.status === 'live' && it.expiresAt > now;
/** Why a listing is NOT on the public site ('' = it is shown). Same rule as the public GET. */
const hiddenReason = (it, now, store) => {
  if (store && store.banned.includes(it.userId)) return 'banned';
  if (Array.isArray(it.rep) && it.rep.length >= REPORT_HIDE_AT) return 'reported';
  if (it.status === 'hidden') return 'hidden';
  if (it.status === 'sold') return 'sold';
  if (it.status !== 'live') return 'status';
  if (!(it.expiresAt > now)) return 'expired';
  return '';
};

function prune(store, now) {
  const before = store.items;
  store.items = before
    .filter((it) => now - (it.createdAt || 0) < KEEP_MS)
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, MAX_ITEMS);
  const kept = new Set(store.items);
  return before.filter((it) => !kept.has(it)).flatMap((it) => it.imgs || []);
}

// Pictures live in their own blobs; they are removed when their listing goes away. A leftover blob is harmless.
const dropImages = delImages;

function magicOk(buf, type) {
  if (type === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8;
  if (type === 'image/png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  return buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
}

/** Checks the pictures (data URLs) sent with a listing; returns decoded buffers or an error. */
function decodeImages(raw, max) {
  const list = Array.isArray(raw) ? raw.slice(0, max) : [];
  const out = [];
  for (const d of list) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof d === 'string' ? d : '');
    if (!m) return { error: 'শুধু JPG, PNG বা WebP ছবি দিন' };
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > MAX_IMAGE_BYTES) return { error: 'ছবি খুব বড়, ছোট ছবি দিন' };
    if (!magicOk(buf, m[1])) return { error: 'ছবির ফাইলটি সঠিক নয়' };
    out.push({ buf, type: m[1] });
  }
  return { images: out };
}

// "✓ Google যাচাইকৃত": the poster is logged in with a Google profile (api/_profile.js, no-PIN kind) whose saved mobile number is
// the ad's number. The browser sends its profile id + auth token; they are checked against the stored profile, nothing is trusted from the client.
const googleSeller = async (body, phone) => {
  try {
    const id = String(body.gid || ''), auth = String(body.gauth || '');
    if (!/^g-[a-f0-9]{32}$/.test(id) || !/^[a-f0-9]{64}$/.test(auth) || !isSupabase()) return false;
    const doc = await getDoc(`pf/${id}.json`);
    if (!doc || !doc.gauth || doc.ph !== phone) return false;
    const a = Buffer.from(String(doc.gauth)), b = Buffer.from(auth);
    return a.length === b.length && timingSafeEqual(a, b) ? pubId(id) : false; // the public id: the picture beside the name
  } catch { return false; }
};

const publicItem = (it) => ({
  id: it.id, kind: it.kind === 'buy' ? 'buy' : 'sell', sellerName: it.sellerName, phone: it.phone, product: it.product, customName: it.customName || '', age: it.age || 0, ageUnit: it.ageUnit || 'day', quantity: it.quantity, unit: it.unit,
  price: it.price, location: it.location, district: it.district || '', details: it.details, imgs: it.imgs || [], ...(it.cb ? { cb: it.cb, cc: it.cc || '', cd: it.cd || '', ...(Array.isArray(it.bs) ? { bs: it.bs } : {}), ...(it.ez ? { ez: 1, tg: it.tg || [] } : {}) } : {}), createdAt: it.createdAt, expiresAt: it.expiresAt, gv: it.gv ? 1 : 0, ...(it.pi ? { pid: it.pi } : {})
});

// Seller trust info shown next to a listing: admin-granted "verified" tick and buyers' star rating.
const trustOf = (store, userId) => {
  const r = store.ratings[userId];
  return { verified: store.verified.includes(userId), rating: r && r.count > 0 ? { avg: Math.round((r.sum / r.count) * 10) / 10, count: r.count } : null };
};

const mineItem = (it, now) => ({
  ...publicItem(it), status: it.status === 'live' && it.expiresAt <= now ? 'expired' : it.status
});

const adminItem = (it, now, store) => ({ ...mineItem(it, now), userId: it.userId, hiddenReason: hiddenReason(it, now, store), ...(store ? trustOf(store, it.userId) : {}) });

function validateEasy(input) {
  const details = strMulti(input.details, 500);
  if (details.length < 5) return { error: 'কী বাচ্চা, কত পিস, কত দাম তা লিখুন' };
  if (/https?:\/\/|www\./i.test(details)) return { error: 'লেখায় লিংক দেওয়া যাবে না' };
  const district = DISTRICTS.includes(input.district) ? input.district : '';
  if (!district) return { error: 'জেলা বাছাই করুন' };
  const tg = [...new Set(Array.isArray(input.tg) ? input.tg : [])].filter((b) => typeof b === 'string' && b !== 'other' && Object.hasOwn(CHICKS, b)).slice(0, 9);
  return { value: { kind: 'sell', product: 'doc', customName: tg.length ? `${chickName(tg)} বাচ্চা` : 'বাচ্চা', age: 0, ageUnit: 'day', unit: 'pcs', quantity: 0, price: 0, location: str(input.location, 80), district, details, cb: tg[0] || 'other', cc: '', cd: '', ez: 1, tg } };
}

function validateListing(input) {
  if (input.ez && input.product === 'doc' && input.kind !== 'buy') return validateEasy(input);
  let body = input;
  let bs = null;
  if (input.product === 'doc' && input.kind !== 'buy' && Array.isArray(input.bs) && input.bs.length) {
    const r = readBreeds(input.bs);
    if (r.error) return r;
    const prices = r.list.map((x) => x.p).filter((x) => x > 0);
    const same = r.list.every((x) => x.c === r.list[0].c);
    if (r.list.length > 1) bs = r.list;
    body = { ...input, unit: 'pcs', cb: r.list[0].b, cc: same ? r.list[0].c : '', quantity: r.list.reduce((n, x) => n + x.q, 0), price: prices.length ? Math.min(...prices) : 0 };
  }
  const product = PRODUCTS.includes(body.product) ? body.product : null;
  if (!product) return { error: 'পণ্যের ধরন বাছাই করুন' };
  const unit = UNITS.includes(body.unit) ? body.unit : null;
  if (!unit) return { error: 'একক বাছাই করুন' };
  const quantity = Math.round(Number(body.quantity) * 100) / 100;
  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 1000000) return { error: 'পরিমাণ সঠিক দিন' };
  const rawPrice = body.price === '' || body.price === null || body.price === undefined ? 0 : Number(body.price);
  if (!Number.isFinite(rawPrice) || rawPrice < 0 || rawPrice > 100000) return { error: 'দাম সঠিক দিন' };
  const price = Math.round(rawPrice * 100) / 100; // 0 = "দর আলোচনা সাপেক্ষে"
  const location = str(body.location, 80);
  if (location.length < 2) return { error: 'এলাকা/ঠিকানা লিখুন' };
  const district = DISTRICTS.includes(body.district) ? body.district : '';
  if (!district) return { error: 'জেলা বাছাই করুন' };
  const cb = product === 'doc' && body.kind !== 'buy' && Object.hasOwn(CHICKS, String(body.cb || '')) ? body.cb : '';
  const cc = cb ? str(body.cc, 30) : '';
  const cd = cb && /^20\d\d-\d\d-\d\d$/.test(String(body.cd || '')) ? body.cd : '';
  // the name every other list (website, older layouts) shows
  const customName = bs ? `${chickName(bs.map((x) => x.b))} বাচ্চা` : cb ? `${cb === 'other' ? '' : `${CHICKS[cb]} `}বাচ্চা${cc ? ` · ${cc}` : ''}` : product === 'other' ? str(body.customName, 40) : '';
  const ageNum = body.age === '' || body.age === null || body.age === undefined ? 0 : Math.round(Number(body.age));
  if (!Number.isFinite(ageNum) || ageNum < 0 || ageNum > 3650) return { error: 'বয়স সঠিক দিন' };
  const ageUnit = ['day', 'week', 'month'].includes(body.ageUnit) ? body.ageUnit : 'day';
  const details = strMulti(body.details, cb ? 500 : 300);
  const kind = body.kind === 'buy' ? 'buy' : 'sell';
  return { value: { kind, product, customName, age: ageNum, ageUnit, unit, quantity, price, location, district, details, ...(cb ? { cb, cc, cd, ...(bs ? { bs } : {}) } : {}) } };
}

// ---------- posting (no account) ----------
const USER_RE = /^[a-z0-9_]{3,20}$/;
const PHONE_RE = /^(?:\+?88)?(01[3-9]\d{8})$/;
const bnDigits = (s) => String(s || '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const clientIp = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || '').split(',')[0].trim() || 'unknown';

async function postListing(body, req, res) {
  if (body.website) return res.status(200).json({ success: true, id: '', editKey: '', status: 'live' }); // honeypot: pretend it worked
  const elapsed = Number(body.formMs);
  if (Number.isFinite(elapsed) && elapsed < MIN_FORM_MS) return res.status(429).json({ success: false, error: 'একটু ধীরে, আবার চেষ্টা করুন' });

  const name = str(body.name, 60);
  if (name.length < 2) return res.status(400).json({ success: false, error: 'আপনার নাম / ফার্মের নাম দিন' });
  const phoneMatch = PHONE_RE.exec(bnDigits(str(body.phone, 20)).replace(/[\s-]/g, ''));
  if (!phoneMatch) return res.status(400).json({ success: false, error: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)' });
  const phone = phoneMatch[1];
  const parsed = validateListing(body);
  if (parsed.error) return res.status(400).json({ success: false, error: parsed.error });
  const chick = !!parsed.value.cb;
  const who = body.gid && body.gauth ? await senderId(body.gid, body.gauth) : ''; // the seller's public id: he is told about comments and interest
  if (chick && !who) return res.status(401).json({ success: false, error: 'বাচ্চার পোস্ট দিতে আগে Google দিয়ে লগইন করুন' });
  const pics = decodeImages(body.images, chick ? MAX_CHICK_IMAGES : MAX_IMAGES);
  if (pics.error) return res.status(400).json({ success: false, error: pics.error });
  // a selling ad needs a picture (owner, 8 Dec 2026); 'wanted' ads have none
  if (parsed.kind !== 'buy' && body.kind !== 'buy' && !pics.images.length) return res.status(400).json({ success: false, error: 'ছবি দিন — ছবি ছাড়া বিজ্ঞাপন জমা হবে না' });

  const gate = await allow('ad');
  if (!gate.ok) return res.status(429).json({ success: false, error: gate.error });

  const gv = await googleSeller(body, phone);
  const now = Date.now();
  const userId = phone; // seller identity = mobile number (also the key for ban / verified / rating)
  const ih = hmac(`ip:${clientIp(req)}`).toString('hex').slice(0, 16);
  const id = `ml-${now.toString(36)}-${randomBytes(3).toString('hex')}`;
  const editKey = randomBytes(12).toString('base64url');

  // Upload the pictures first (one blob write each); they are removed again if the listing is refused.
  let imgs = [];
  if (pics.images.length) {
    const put = await Promise.allSettled(pics.images.map((p, i) => putImage(`market/img/${id}-${i}.${IMG_TYPES[p.type]}`, p.buf, p.type, 'ad')));
    imgs = put.filter((r) => r.status === 'fulfilled').map((r) => r.value);
    if (imgs.length < put.length) {
      await dropImages(imgs); // the ones that did arrive must not stay behind
      return res.status(503).json({ success: false, error: 'ছবি আপলোড হয়নি, আবার চেষ্টা করুন' });
    }
  }
  let dropped = [];
  const outcome = await mutateStore((store) => {
    if (store.banned.includes(userId)) return { error: 'এই নম্বর থেকে বিজ্ঞাপন দেওয়া বন্ধ করা আছে', status: 403 };
    const activeOf = (fn) => store.items.filter((it) => fn(it) && isActive(it) && it.expiresAt > now).length;
    if (activeOf((it) => it.userId === userId) >= MAX_ACTIVE_PER_SELLER) return { error: `এই নম্বরে একসাথে সর্বোচ্চ ${MAX_ACTIVE_PER_SELLER}টি বিজ্ঞাপন চালু রাখা যায়। আগেরটি বিক্রি/মুছে নতুন দিন`, status: 400 };
    if (activeOf((it) => it.ih === ih) >= MAX_ACTIVE_PER_IP) return { error: 'আপনার ডিভাইস থেকে অনেক বিজ্ঞাপন চালু আছে। আগেরগুলো বিক্রি/মুছে নতুন দিন', status: 429 };
    if (store.items.filter((it) => it.ih === ih && now - it.createdAt < 24 * 3600 * 1000).length >= MAX_POSTS_PER_IP_DAY) return { error: 'আজকের জন্য বিজ্ঞাপন দেওয়ার সীমা শেষ, কাল আবার চেষ্টা করুন', status: 429 };
    const dup = chick && breedsOf(parsed.value).find((b) => store.items.some((it) => breedsOf(it).includes(b) && (it.pr === who || it.userId === userId) && isActive(it) && now - it.createdAt < 24 * 3600 * 1000));
    if (dup) return { error: `আজ ${dup === 'other' ? '' : `${CHICKS[dup]} `}বাচ্চার একটা পোস্ট দেওয়া আছে। ওটা মুছে নতুন দিন, বা কাল আবার দিন`, status: 429 };
    const status = 'live';
    store.items.unshift({
      id, userId, sellerName: name, phone, ...parsed.value, imgs, status, ih, ...(gv ? { gv: true, pi: gv } : {}), ...(who ? { pr: who, ...(chick ? { pi: who } : {}) } : {}), mk: hashKey(editKey), createdAt: now, expiresAt: now + ttlOf(parsed.value)
    });
    dropped = prune(store, now);
    return { status };
  }, (check) => check.items.some((it) => it.id === id));
  if (dropped.length) await dropImages(dropped);
  if (outcome.error) {
    await dropImages(imgs);
    return res.status(outcome.status || 400).json({ success: false, error: outcome.error });
  }
  // Android app: a new ad is told to everybody under the shared limits of _activity.js (never at night, never to the seller's own phone)
  if (outcome.status === 'live' && chick) {
    const v = parsed.value;
    await later(req, () => notifyNew('chick', { title: `🐥 ${v.ez && !v.tg.length ? '' : `${chickName(breedsOf(v))} `}বাচ্চা বিক্রি হবে`, body: [v.ez ? '' : `${v.quantity.toLocaleString('bn-BD')} পিস`, v.price ? `৳${v.price.toLocaleString('bn-BD')}${v.bs ? ' থেকে' : ''}` : '', v.district].filter(Boolean).join(' · '), dev: /^[a-z0-9]{16,40}$/.test(body.dev || '') ? devHash(body.dev) : '' }));
  } else if (outcome.status === 'live') {
    await later(req, () => notifyNew('sell', { title: parsed.value.kind === 'buy' ? '🛒 কেউ কিনতে চায়' : '🛒 কেনা-বেচায় নতুন বিজ্ঞাপন', body: [AD_LABEL[parsed.value?.product] || '', str(body.district, 30)].filter(Boolean).join(' · ') || 'নতুন বিজ্ঞাপন এসেছে', dev: /^[a-z0-9]{16,40}$/.test(body.dev || '') ? devHash(body.dev) : '' }));
  }
  return res.status(200).json({ success: true, id, editKey, status: outcome.status });
}

const keyOk = (it, key) => {
  if (!it.mk || typeof key !== 'string' || key.length > 60) return false;
  const a = Buffer.from(it.mk);
  const b = Buffer.from(hashKey(key));
  return a.length === b.length && timingSafeEqual(a, b);
};

async function reportAd(body, req, res) {
  const id = str(body.id, 40);
  if (!id) return res.status(400).json({ success: false, error: 'অনুরোধ সঠিক নয়' });
  const gate = await allow('adreport');
  if (!gate.ok) return res.status(429).json({ success: false, error: gate.error });
  const voter = hmac(`rep:${clientIp(req)}:${str(body.dev, 40)}`).toString('hex').slice(0, 16);
  const outcome = await mutateStore((store) => {
    const it = store.items.find((x) => x.id === id);
    if (!it) return { error: 'বিজ্ঞাপনটি পাওয়া যায়নি', status: 404 };
    const rep = Array.isArray(it.rep) ? it.rep : [];
    if (rep.includes(voter)) return { already: true };
    it.rep = [...rep, voter].slice(-10);
    return {};
  }, (check) => { const it = check.items.find((x) => x.id === id); return !it || (Array.isArray(it.rep) && it.rep.includes(voter)); }, 'adreport');
  if (outcome.error) return res.status(outcome.status || 400).json({ success: false, error: outcome.error });
  return res.status(200).json({ success: true });
}

async function mineAction(body, res) {
  const now = Date.now();
  const refs = Array.isArray(body.refs) ? body.refs.slice(0, MAX_MINE) : [];
  const store = await readStore();
  const items = [];
  for (const r of refs) {
    const it = store.items.find((x) => x.id === str(r?.id, 40));
    if (it && keyOk(it, r.key)) items.push(mineItem(it, now));
  }
  return res.status(200).json({ success: true, items, requireApproval: store.settings.requireApproval });
}

/** Who tapped "আগ্রহী" on an ad: names only for the phone that posted it (it holds the ad's secret key). */
async function interestedAction(body, req, res) {
  const it = (await readStore()).items.find((x) => x.id === str(body.id, 40));
  if (!it || !keyOk(it, body.key)) return res.status(404).json({ success: false, error: 'বিজ্ঞাপনটি পাওয়া যায়নি' });
  if (body.ask) { // "নম্বর চান"
    if (!(await askNumber(req, it, String(body.ask)))) return res.status(404).json({ success: false, error: 'তিনি আর আগ্রহী নন' });
  }
  return res.status(200).json({ success: true, items: await interestedIn(it.id) });
}

async function updateAction(body, res) {
  const now = Date.now();
  const id = str(body.id, 40);
  const op = body.op;
  const key = body.key;
  if (!['sold', 'delete', 'renew'].includes(op) || !id) return res.status(400).json({ success: false, error: 'অনুরোধ সঠিক নয়' });
  const gate = await allow('adedit');
  if (!gate.ok) return res.status(429).json({ success: false, error: gate.error });
  let removedImgs = [];
  const outcome = await mutateStore((store) => {
    const idx = store.items.findIndex((it) => it.id === id);
    if (idx < 0 || !keyOk(store.items[idx], key)) return { error: 'বিজ্ঞাপনটি পাওয়া যায়নি', status: 404 };
    const it = store.items[idx];
    if (op === 'delete') { removedImgs = it.imgs || []; store.items.splice(idx, 1); }
    else if (op === 'sold') it.status = 'sold';
    else if (op === 'renew') {
      if (it.status === 'sold' || it.status === 'hidden') return { error: 'এই বিজ্ঞাপন নবায়ন করা যাবে না', status: 400 };
      it.expiresAt = now + ttlOf(it);
    }
    return {};
  }, (check) => {
    const it = check.items.find((x) => x.id === id);
    if (op === 'delete') return !it;
    if (op === 'sold') return !it || it.status === 'sold';
    return !it || it.expiresAt >= now + ttlOf(it) - 1000;
  }, 'adedit');
  if (outcome.error) return res.status(outcome.status || 400).json({ success: false, error: outcome.error });
  if (removedImgs.length) await dropImages(removedImgs);
  if (op === 'delete') await dropPicture(id); // its comments (never throws)
  return res.status(200).json({ success: true });
}

// ---------- admin ----------
async function adminAction(body, res) {
  const now = Date.now();
  const op = body.op;
  const id = str(body.id, 40);
  const userId = str(body.userId, 30).toLowerCase();
  let removedImgs = [];

  const outcome = await mutateStore((store) => {
    if (op === 'delete') {
      const idx = store.items.findIndex((it) => it.id === id);
      if (idx < 0) return { error: 'বিজ্ঞাপনটি পাওয়া যায়নি', status: 404 };
      removedImgs = store.items[idx].imgs || [];
      store.items.splice(idx, 1);
      return {};
    }
    if (op === 'edit') {
      const it = store.items.find((x) => x.id === id);
      if (!it) return { error: 'বিজ্ঞাপনটি পাওয়া যায়নি', status: 404 };
      const f = body.fields || {};
      const sellerName = str(f.sellerName, 60);
      if (sellerName.length < 2) return { error: 'বিক্রেতার নাম দিন', status: 400 };
      const parsed = validateListing({ ...f, ez: it.ez, tg: it.tg, district: DISTRICTS.includes(f.district) ? f.district : it.district });
      if (parsed.error) return { error: parsed.error, status: 400 };
      if (it.cb && !it.ez && parsed.value.product === 'doc') delete parsed.value.customName; // the admin form does not know the breed
      else if (it.cb && !parsed.value.ez) { delete it.ez; delete it.tg; delete it.cb; delete it.cc; delete it.cd; delete it.bs; }
      if (it.bs) { delete parsed.value.quantity; delete parsed.value.price; delete parsed.value.unit; } // several breeds: the numbers belong to each breed
      Object.assign(it, parsed.value, { sellerName });
      return {};
    }
    if (op === 'ban' || op === 'unban') {
      if (!USER_RE.test(userId)) return { error: 'userId দিন', status: 400 };
      const set = new Set(store.banned);
      if (op === 'ban') {
        set.add(userId);
        store.items.forEach((it) => { if (it.userId === userId && isActive(it)) it.status = 'hidden'; });
      } else {
        set.delete(userId);
        store.items.forEach((it) => { if (it.userId === userId && it.status === 'hidden') it.status = 'live'; }); // ban hid them, unban brings them back
      }
      store.banned = [...set].slice(0, 500);
      return {};
    }
    if (op === 'relive') { // admin puts an ad back on the site: live again for another LISTING_TTL_MS
      const it = store.items.find((x) => x.id === id);
      if (!it) return { error: 'বিজ্ঞাপনটি পাওয়া যায়নি', status: 404 };
      if (store.banned.includes(it.userId)) return { error: 'বিক্রেতা ব্লক করা আছে, আগে ব্লক খুলুন', status: 400 };
      it.status = 'live';
      it.expiresAt = now + LISTING_TTL_MS;
      return {};
    }
    if (op === 'verify' || op === 'unverify') {
      if (!USER_RE.test(userId)) return { error: 'userId দিন', status: 400 };
      const set = new Set(store.verified);
      if (op === 'verify') set.add(userId); else set.delete(userId);
      store.verified = [...set].slice(0, 500);
      return {};
    }
    if (op === 'resetRating') {
      if (!USER_RE.test(userId)) return { error: 'userId দিন', status: 400 };
      delete store.ratings[userId];
      return {};
    }
    return { error: 'unknown op', status: 400 };
  }, (check) => {
    if (op === 'delete') return !check.items.some((it) => it.id === id);
    if (op === 'edit') return true;
    if (op === 'relive') return check.items.some((it) => it.id === id && it.status === 'live' && it.expiresAt > now);
    if (op === 'ban') return check.banned.includes(userId);
    if (op === 'unban') return !check.banned.includes(userId);
    if (op === 'verify') return check.verified.includes(userId);
    if (op === 'unverify') return !check.verified.includes(userId);
    if (op === 'resetRating') return !check.ratings[userId];
    return true;
  }, 'admin');
  if (outcome.error) return res.status(outcome.status || 400).json({ success: false, error: outcome.error });
  if (removedImgs.length) await dropImages(removedImgs);
  if (op === 'delete') await dropPicture(id); // its comments (never throws)
  const s = outcome.store;
  return res.status(200).json({ success: true, items: s.items.map((it) => adminItem(it, now, s)), banned: s.banned, requireApproval: s.settings.requireApproval });
}

// ---------- buyer rating ----------
// Buyers have no accounts, so one vote per person is approximated by a hash of (IP + seller). It is not
// fraud-proof, which is why the admin can reset a seller's rating. One rating costs one blob write.
async function rateSeller(body, req, res) {
  const id = str(body.id, 40);
  const stars = Math.round(Number(body.stars));
  if (!id || !(stars >= 1 && stars <= 5)) return res.status(400).json({ success: false, error: 'রেটিং ১ থেকে ৫ এর মধ্যে দিন' });
  const now = Date.now();
  const ip = clientIp(req);
  const gate = await allow('adrate');
  if (!gate.ok) return res.status(429).json({ success: false, error: gate.error });
  let voter = '';
  const outcome = await mutateStore((store) => {
    const it = store.items.find((x) => x.id === id && isLive(x, now));
    if (!it) return { error: 'বিজ্ঞাপনটি পাওয়া যায়নি', status: 404 };
    voter = hmac(`voter:${ip}|${it.userId}`).toString('hex').slice(0, 16);
    const r = store.ratings[it.userId] || { sum: 0, count: 0, voters: [] };
    if (r.voters.includes(voter)) return { error: 'আপনি এই বিক্রেতাকে আগেই রেটিং দিয়েছেন', status: 409 };
    if (r.voters.length >= MAX_VOTERS) return { error: 'এই বিক্রেতার রেটিং সীমা পূর্ণ', status: 400 };
    if (!store.ratings[it.userId] && Object.keys(store.ratings).length >= MAX_RATED_SELLERS) return { error: 'এখন রেটিং নেওয়া যাচ্ছে না', status: 503 };
    store.ratings[it.userId] = { sum: r.sum + stars, count: r.count + 1, voters: [...r.voters, voter] };
    return { userId: it.userId };
  }, (check) => Object.values(check.ratings).some((r) => r.voters.includes(voter)), 'adrate');
  if (outcome.error) return res.status(outcome.status || 400).json({ success: false, error: outcome.error });
  return res.status(200).json({ success: true, ...trustOf(outcome.store, outcome.userId) });
}

/** Times of the newest things for the app's red "নতুন" marks (app-src/newmark.js): one shared answer instead of one request per section. A part that cannot be read is left out. */
async function newestOf() {
  if (!isSupabase()) return {};
  const at = (rows) => Math.max(0, ...rows.filter((r) => r.data && !r.data.re && !(Object.keys(r.data.rep || {}).length >= 3)).map((r) => Number(/-(\d{13})-/.exec(r.path)?.[1]) || 0));
  const jobs = {
    quick: async () => Number((await getDoc('ready-quick.json'))?.t) || 0,
    pic: async () => Math.max(0, ...((await getDoc('gallery/index.json'))?.images || []).filter((i) => i?.target !== 'doc').map((i) => Number(i.createdAt) || 0)),
    comm: async () => at(await readDocsRange('community/p-', { limit: 30 })),
    tpost: async () => at(await readDocsRange('community/t-', { limit: 30 })),
    wanted: async () => at(await readDocsRange('wanted/w-', { limit: 30 })),
    dir: async () => Math.max(0, ...((await getDoc('dir.json'))?.items || []).map((i) => Number(i?.u) || 0))
  };
  const out = {};
  await Promise.all(Object.entries(jobs).map(async ([k, f]) => { try { out[k] = await f(); } catch (err) { console.error('newest', k, err); } }));
  return out;
}

export default async function handler(req, res) {
  noStore(res);
  try {
    if (!secret()) {
      return res.status(503).json({ success: false, code: 'NOT_CONFIGURED', error: 'ADMIN_PASSWORD (or MARKET_SECRET) environment variable is not set on the server' });
    }
    const now = Date.now();

    if (req.method === 'GET') {
      if (req.query?.admin) {
        if (!(await requireAdmin(req, res))) return;
        const store = await readStore();
        return res.status(200).json({ success: true, items: store.items.map((it) => adminItem(it, now, store)), banned: store.banned, requireApproval: store.settings.requireApproval });
      }
      if (req.query?.latest) {
        // tiny answer for the "new" blink on the market tab: just the newest visible ad's time
        const [store, more] = await Promise.all([readStore(), newestOf()]);
        const latest = Math.max(0, ...store.items.filter((it) => !hiddenReason(it, now, store)).map((it) => Number(it.createdAt) || 0));
        res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
        return res.status(200).json({ success: true, latest, more });
      }
      const store = await readStore();
      const wantKind = req.query?.kind === 'buy' ? 'buy' : 'sell';
      const items = store.items.filter((it) => !hiddenReason(it, now, store) && (it.kind === 'buy' ? 'buy' : 'sell') === wantKind).map((it) => ({ ...publicItem(it), ...trustOf(store, it.userId) }));
      // a new ad must show quickly: short CDN life, no long stale period (reads are free on Supabase, a Blob read is a counted "simple" op)
      res.setHeader('Cache-Control', isSupabase() ? 'public, s-maxage=20, stale-while-revalidate=20' : 'public, s-maxage=90, stale-while-revalidate=60');
      return res.status(200).json({ success: true, items });
    }

    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
    const body = parseBody(req);
    if (!body || typeof body !== 'object') return res.status(400).json({ success: false, error: 'Invalid JSON body' });
    const action = body.action;

    if (action === 'post') return await postListing(body, req, res);
    if (action === 'mine') return await mineAction(body, res);
    if (action === 'interested') return await interestedAction(body, req, res);
    if (action === 'update') return await updateAction(body, res);
    if (action === 'report') return await reportAd(body, req, res);
    if (action === 'rate') return await rateSeller(body, req, res);
    if (action === 'admin') {
      if (!(await requireAdmin(req, res))) return;
      return await adminAction(body, res);
    }
    return res.status(400).json({ success: false, error: 'unknown action' });
  } catch (err) {
    console.error('market error', err);
    return res.status(500).json({ success: false, error: 'সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন' });
  }
}
