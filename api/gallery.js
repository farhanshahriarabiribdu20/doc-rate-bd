import { dropPicture } from './_piccom.js';
import { OWN_BOOKS } from './_ownBooks.js';
import { paidBooksHandler, paidPublic } from './_paidbooks.js';
import { putImage, delImages, signBookUpload, delBookFile } from './_store.js';
import { readFresh, writeFresh } from './_fresh.js';
import { videosHandler } from './_videos.js';
import { quizHandler } from './_quiz.js';
import { ordersHandler, orderTotal } from './_orders.js';
import { medHandler } from './_medshop.js';
import { readHist, saveHist } from './_readyHist.js';
import { randomBytes } from 'node:crypto';
import { noStore, parseBody, requireAdmin, sanitizeFeeds } from './_lib.js';
import { allow } from './_budget.js';
import { getKeys, subscribe, stats as pushStats } from './_push.js';
import { readNews, setAuto, announce, announceRate, openOf, priceLine, stable } from './_news.js';

const FEED_PATH = 'feed-prices.json';

// ?feed=1: feed (poultry food) price list. GET public / POST admin {feeds:[...]} replaces the list.
async function feedHandler(req, res) {
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
    const data = await readFresh(FEED_PATH);
    return res.status(200).json({ success: true, feeds: Array.isArray(data?.feeds) ? data.feeds : [], updatedAt: Number(data?.v) || 0 });
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (!(await requireAdmin(req, res))) return;
  const prev = await readFresh(FEED_PATH);
  const feeds = sanitizeFeeds(parseBody(req)?.feeds, prev?.feeds);
  if (!feeds) return res.status(400).json({ success: false, error: 'feeds array is required' });
  await writeFresh(FEED_PATH, { feeds }, prev?.v);
  if (stable(feeds) !== stable(prev?.feeds || [])) await announce({ k: 'feed', title: '🌾 ফিডের দাম হালনাগাদ হয়েছে', body: 'আজকের ফিডের নতুন দাম দেখুন', url: '/?tab=doc' });
  return res.status(200).json({ success: true, feeds });
}

// ?chick=1: today's chick (DOC) price per breed, typed by the admin in one small box (no company list).
// GET public (edge cached 30 s) -> { r:{broiler,color,sonali,layer}, p:{same, the last earlier day}, d:'YYYY-MM-DD' (Dhaka), t:ms }
// POST admin {rates:{...}} -> one write; the stored 'p' is the newest value from an earlier Dhaka day, so the app can show up/down arrows.
const CHICK_PATH = 'chick-rates.json';
const CHICK_KEYS = ['broiler', 'color', 'sonali', 'layer', 'cock'];
const dhakaDay = (ms = Date.now()) => new Date(ms + 6 * 3600e3).toISOString().slice(0, 10);
const pickRates = (o) => { const r = {}; for (const k of CHICK_KEYS) { const n = Number(o?.[k]); if (Number.isFinite(n) && n > 0 && n <= 5000) r[k] = Math.round(n * 100) / 100; } return r; };
// The notice board on the app's Home, typed by the admin. It travels with this GET (Home polls it anyway), so no extra requests.
// Doc {text,t}; POST admin {note:'...'} -> one write, empty text = the board is hidden.
const NOTE_PATH = 'app-note.json';
const noteClean = (v) => String(v || '').split(/\r?\n/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n').slice(0, 600);
async function chickHandler(req, res) {
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
    // a note that could not be read is left out (never sent as empty): the app then keeps the one it has
    // (the same for `on`, the number of chick orders so far)
    const [data, note, on] = await Promise.all([readFresh(CHICK_PATH), readFresh(NOTE_PATH).catch(() => undefined), orderTotal().catch(() => undefined)]);
    return res.status(200).json({ success: true, r: data?.r || {}, p: data?.p || {}, d: data?.d || '', t: Number(data?.t) || 0, off: data?.off || '', ...(note === undefined ? {} : { note: note?.text || '' }), ...(on === undefined ? {} : { on }) });
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (!(await requireAdmin(req, res))) return;
  const body = parseBody(req);
  if (typeof body?.note === 'string') {
    const text = noteClean(body.note), prev = await readFresh(NOTE_PATH);
    if (text !== (prev?.text || '')) await writeFresh(NOTE_PATH, { text, t: Date.now() }, prev?.v);
    return res.status(200).json({ success: true, note: text });
  }
  // "no chicks are sold today": off = that Dhaka day, so it ends by itself at midnight. The prices stay stored; saving a price also ends it.
  if (typeof body?.off === 'boolean') {
    const was = await readFresh(CHICK_PATH), off = body.off ? dhakaDay() : '';
    if ((was?.off || '') !== off) await writeFresh(CHICK_PATH, { r: was?.r || {}, p: was?.p || {}, d: was?.d || '', t: Number(was?.t) || 0, off }, was?.v);
    return res.status(200).json({ success: true, off });
  }
  const r = pickRates(body?.rates);
  if (!Object.keys(r).length) return res.status(400).json({ success: false, error: 'অন্তত একটা দর লিখুন' });
  const prev = await readFresh(CHICK_PATH);
  const today = dhakaDay();
  // keep the earlier day's values as the comparison; on the same day keep the comparison already stored
  const p = prev?.d && prev.d < today ? (prev.r || {}) : (prev?.p || {});
  await writeFresh(CHICK_PATH, { r, p, d: today, t: Date.now() }, prev?.v);
  if (prev?.d !== today || stable(r) !== stable(prev?.r)) await announceRate('doc', { body: priceLine(r) });
  return res.status(200).json({ success: true, r, p, d: today });
}

// ?rq=1: today's ready-bird and egg price (country average), typed by the admin in five small boxes when there is no time for the mokam list.
// Doc {r, p: the previous day's values, d: Dhaka day, t}. One write per save, none for visitors.
export const QUICK_PATH = 'ready-quick.json';
const QUICK_RANGE = { broiler: [30, 600], sonali: [30, 700], colorBird: [30, 700], eggBrown: [1, 30], eggWhite: [1, 30] };
async function readyQuickHandler(req, res) {
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
    // h = the graph's prices; unreadable = left out of the answer, never shown as "none"
    const [data, h] = await Promise.all([readFresh(QUICK_PATH), readHist().catch(() => undefined)]);
    return res.status(200).json({ success: true, r: data?.r || {}, p: data?.p || {}, d: data?.d || '', t: Number(data?.t) || 0, h });
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (!(await requireAdmin(req, res))) return;
  const body = parseBody(req);
  if (body?.action === 'hist') { // the graph under the ready picture; no notification
    const out = await saveHist(body);
    return out.error ? res.status(400).json({ success: false, error: out.error }) : res.status(200).json({ success: true, h: out.h });
  }
  const given = body?.rates || {};
  const r = {};
  for (const [k, [min, max]] of Object.entries(QUICK_RANGE)) {
    if (given[k] === undefined || given[k] === null || String(given[k]).trim() === '') continue;
    const n = Number(given[k]);
    if (!Number.isFinite(n) || n < min || n > max) return res.status(400).json({ success: false, error: `${k.startsWith('egg') ? 'ডিমের' : 'মুরগির'} দর ${min}–${max} টাকার মধ্যে হতে হবে` });
    r[k] = Math.round(n * 100) / 100;
  }
  if (!Object.keys(r).length) return res.status(400).json({ success: false, error: 'অন্তত একটা দর লিখুন' });
  const prev = await readFresh(QUICK_PATH);
  const today = dhakaDay();
  const p = prev?.d && prev.d < today ? (prev.r || {}) : (prev?.p || {});
  await writeFresh(QUICK_PATH, { r, p, d: today, t: Date.now() }, prev?.v);
  const line = priceLine(r); // birds only: a save that holds just egg prices sends nothing
  if (line && (prev?.d !== today || line !== priceLine(prev?.r))) await announceRate('ready', { body: line });
  return res.status(200).json({ success: true, r, p, d: today });
}

// Rate pictures (rate charts, price lists, photos) the admin uploads. They show in a gallery above the
// rates on the DOC tab, the Ready tab, or both.
//   GET  (public) -> the gallery list (CDN cached)
//   POST (admin)  -> {action:'add', image:<data URL>, caption, target} | {action:'update', id, caption, target}
//                    | {action:'delete', id}
// Storage cost on the free Vercel Blob plan: an upload is 2 writes (the picture + the list), delete is
// 1 write (removing a blob is free). The browser shrinks every picture before sending it.
const INDEX_PATH = 'gallery/index.json';
const MAX_IMAGES = 40;
const MAX_BYTES = 1_500_000; // book covers
// rate pictures are uploaded in HD (browser keeps them under ~2.8 MB; base64 + JSON stays under Vercel's 4.5 MB body limit)
const GALLERY_MAX_BYTES = 3_000_000;
const TARGETS = ['doc', 'ready', 'all'];
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

async function readIndex() {
  const data = await readFresh(INDEX_PATH);
  return { images: Array.isArray(data?.images) ? data.images : [], v: Number(data?.v) || 0 };
}

const writeIndex = (images, ...prev) => writeFresh(INDEX_PATH, { images }, Math.max(0, ...prev.map((x) => Number(x) || 0)));

const IMG_URL_RE = /^https?:\/\/[^\s"'<>]+\/gallery\/img[^\s"'<>]*$/;

/** The list the admin's browser already has, if it is at least as new as the server's copy. */
function clientCopy(body, server) {
  if (!Array.isArray(body.known) || !(Number(body.knownV) >= server.v)) return null;
  const out = [];
  for (const it of body.known.slice(0, MAX_IMAGES)) {
    if (!it || typeof it !== 'object' || !IMG_URL_RE.test(String(it.url || ''))) return null;
    out.push({
      id: str(it.id, 40), url: String(it.url).slice(0, 500), caption: str(it.caption, 120),
      target: TARGETS.includes(it.target) ? it.target : 'all', createdAt: Number(it.createdAt) || Date.now()
    });
  }
  return out;
}

const matchesMagic = (buf, type) => {
  if (type === 'image/jpeg') return buf[0] === 0xff && buf[1] === 0xd8;
  if (type === 'image/png') return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  if (type === 'image/webp') return buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP';
  return false;
};


// ?books=1: the books the admin published (cover + PDF). GET public / POST admin
//   {action:'sign'}  -> one-time address to upload a PDF straight to Supabase Storage (the browser PUTs the file there)
//   {action:'add', title, author, desc, cover:<data URL, optional>, pdfUrl, pdfName, pdfKb}
//   {action:'update', id, title, author, desc, pdfUrl?, cover?} | {action:'delete', id}
// The PDF address is either our own storage or any https link (e.g. Google Drive). One small doc, written only on change.
const BOOKS_PATH = 'books.json';
const MAX_BOOKS = 20;
const DL_PATH = 'book-downloads.json'; // { counts: { <bookId>: n } }, written once per counted download (a device counts once)
const HTTPS_RE = /^https:\/\/[^\s"'<>]{4,480}$/;

async function booksHandler(req, res) {
  const read = async () => { const d = await readFresh(BOOKS_PATH); return { books: Array.isArray(d?.books) ? d.books : [], v: Number(d?.v) || 0 }; };
  if (req.method === 'GET') {
    const { books, v } = await read();
    let counts = {};
    try { const d = await readFresh(DL_PATH); counts = d?.counts && typeof d.counts === 'object' ? d.counts : {}; } catch { /* a failed read only hides the numbers */ }
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
    return res.status(200).json({ success: true, books: books.map((b) => ({ ...b, downloads: Number(counts[b.id]) || 0 })), own: Object.fromEntries(OWN_BOOKS.map(({ id }) => [id, Number(counts[id]) || 0])), paid: await paidPublic(), v }); // own = readers of books built into the app
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });

  // public: a visitor downloaded a book (the browser sends this once per device and book)
  if (req.query?.dl) {
    const id = str(String(req.query.dl), 40);
    try {
      if (!OWN_BOOKS.some((b) => b.id === id) && !(await read()).books.some((b) => b.id === id)) return res.status(404).json({ success: false });
      const gate = await allow('bookdl');
      if (!gate.ok) return res.status(200).json({ success: true, counted: false });
      const d = await readFresh(DL_PATH);
      const counts = d?.counts && typeof d.counts === 'object' ? { ...d.counts } : {};
      counts[id] = (Number(counts[id]) || 0) + 1;
      await writeFresh(DL_PATH, { counts }, Number(d?.v) || 0, 'bookdl');
      return res.status(200).json({ success: true, counted: true, downloads: counts[id] });
    } catch (err) {
      console.error('book download count error', err);
      return res.status(200).json({ success: true, counted: false });
    }
  }

  if (!(await requireAdmin(req, res))) return;
  const body = parseBody(req);
  if (!body || typeof body !== 'object') return res.status(400).json({ success: false, error: 'Invalid JSON body' });

  if (body.action === 'sign') {
    try { return res.status(200).json({ success: true, ...(await signBookUpload()) }); } catch (err) {
      if (err.message === 'NOT_SUPABASE') return res.status(400).json({ success: false, error: 'PDF সরাসরি আপলোড করতে Supabase স্টোর চালু থাকতে হবে। আপাতত PDF-এর লিংক (যেমন Google Drive) দিন।' });
      console.error('book sign error', err);
      return res.status(500).json({ success: false, error: 'আপলোডের অনুমতি তৈরি হয়নি, আবার চেষ্টা করুন', detail: String(err?.message || err).slice(0, 220) });
    }
  }

  const { books, v } = await read();
  const save = async (next) => { const nv = await writeFresh(BOOKS_PATH, { books: next }, v); return res.status(200).json({ success: true, books: next, v: nv }); };
  const cover = async (dataUrl) => {
    if (!dataUrl) return '';
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl));
    if (!m) throw Object.assign(new Error('bad'), { user: 'কভারে শুধু JPG, PNG বা WebP ছবি দিন' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > MAX_BYTES) throw Object.assign(new Error('big'), { user: 'কভার ছবিটি খুব বড় (সর্বোচ্চ ১.৫ MB)' });
    if (!matchesMagic(buf, m[1])) throw Object.assign(new Error('magic'), { user: 'কভার ছবির ফাইলটি সঠিক নয়' });
    return putImage(`gallery/book.${TYPES[m[1]]}`, buf, m[1], 'gallery');
  };
  const fields = (b) => ({ title: str(b.title, 120), author: str(b.author, 80), desc: typeof b.desc === 'string' ? b.desc.trim().slice(0, 600) : '' });

  try {
    if (body.action === 'add') {
      const f = fields(body);
      if (!f.title) return res.status(400).json({ success: false, error: 'বইয়ের নাম লিখুন' });
      if (!HTTPS_RE.test(String(body.pdfUrl || ''))) return res.status(400).json({ success: false, error: 'PDF আপলোড করুন বা সঠিক লিংক (https://...) দিন' });
      if (books.length >= MAX_BOOKS) return res.status(400).json({ success: false, error: `সর্বোচ্চ ${MAX_BOOKS}টি বই রাখা যায়` });
      const item = { id: `b-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, ...f, cover: await cover(body.cover), pdfUrl: String(body.pdfUrl), pdfKb: Math.max(0, Math.min(Number(body.pdfKb) || 0, 200000)), createdAt: Date.now() };
      const out = await save([item, ...books]);
      await announce({ k: 'book', title: '📚 নতুন বই এসেছে', body: item.title, url: '/?tab=books', immediate: true });
      return out;
    }
    if (body.action === 'update') {
      const id = str(body.id, 40);
      const old = books.find((b) => b.id === id);
      if (!old) return res.status(404).json({ success: false, error: 'বইটি পাওয়া যায়নি' });
      const f = fields(body);
      if (!f.title) return res.status(400).json({ success: false, error: 'বইয়ের নাম লিখুন' });
      const next = { ...old, ...f };
      if (body.pdfUrl && body.pdfUrl !== old.pdfUrl) {
        if (!HTTPS_RE.test(String(body.pdfUrl))) return res.status(400).json({ success: false, error: 'সঠিক PDF লিংক দিন' });
        next.pdfUrl = String(body.pdfUrl);
        next.pdfKb = Math.max(0, Math.min(Number(body.pdfKb) || 0, 200000));
      }
      if (body.cover) next.cover = await cover(body.cover);
      const out = await save(books.map((b) => (b.id === id ? next : b)));
      if (next.pdfUrl !== old.pdfUrl) await delBookFile(old.pdfUrl);
      if (next.cover !== old.cover && old.cover) await delImages([old.cover]);
      return out;
    }
    if (body.action === 'delete') {
      const id = str(body.id, 40);
      const old = books.find((b) => b.id === id);
      if (!old) return res.status(404).json({ success: false, error: 'বইটি পাওয়া যায়নি' });
      const out = await save(books.filter((b) => b.id !== id));
      await delBookFile(old.pdfUrl);
      if (old.cover) await delImages([old.cover]);
      await dropPicture(id); // its likes and comments (never throws)
      return out;
    }
  } catch (err) {
    if (err?.user) return res.status(400).json({ success: false, error: err.user });
    throw err;
  }
  return res.status(400).json({ success: false, error: 'unknown action' });
}

// ?push=1: "new rate" notifications (Web Push).
//   GET  (public)            -> { enabled, publicKey } (the browser needs the key to subscribe)
//   GET  ?count=1 (admin)    -> how many people get notifications
//   POST (public) {action:'subscribe'|'unsubscribe', sub, kinds:['doc','ready']}
//   POST (admin)  {action:'send', kind:'doc'|'ready', body, auto?}  (one kind only; app + web)
async function pushHandler(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || 'x').split(',')[0].trim().slice(0, 64);
  const fail = (r) => res.status(r.status || 400).json({ success: false, error: r.error });
  if (req.method === 'GET') {
    if (req.query?.count) {
      if (!(await requireAdmin(req, res))) return;
      return res.status(200).json({ success: true, ...(await pushStats()) });
    }
    let k = null;
    try { k = await getKeys(); } catch (err) { console.error('push keys error', err); }
    if (k) res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    return res.status(200).json({ success: true, enabled: !!k, publicKey: k ? k.publicKey : '' });
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  const body = parseBody(req);
  if (!body || typeof body !== 'object') return res.status(400).json({ success: false, error: 'Invalid JSON body' });
  if (body.action === 'subscribe' || body.action === 'unsubscribe') {
    const r = await subscribe(body, ip);
    return r.ok ? res.status(200).json({ success: true, total: r.total }) : fail(r);
  }
  if (body.action === 'send') {
    if (!(await requireAdmin(req, res))) return;
    // a rate notification is about ONE kind, never both; the title is set on the server. `auto` = right after a picture upload (2 h rule applies)
    if (!['doc', 'ready'].includes(body.kind)) return res.status(400).json({ success: false, error: 'বাচ্চা না রেডি মুরগি, একটা বেছে নিন' });
    const n = await announceRate(body.kind, { body: body.body, manual: !body.auto });
    if (n.skipped) return res.status(200).json({ success: true, skipped: n.skipped, sent: 0, total: 0, failed: 0 });
    if (!n.ok) return res.status(500).json({ success: false, error: 'পাঠানো যায়নি, আবার চেষ্টা করুন' });
    const r = { ok: true, sent: n.push?.sent || 0, total: n.push?.total || 0, failed: n.push?.failed || 0 };
    return r.ok ? res.status(200).json({ success: true, ...r }) : fail(r);
  }
  return res.status(400).json({ success: false, error: 'unknown action' });
}

// ?news=1: the "what's new" list the Android app polls in the background.
//   GET  (public, edge cached 120 s) -> { items:[...newest first], now }   (no admin data: only titles that were already notified)
//   GET  ?admin=1 (admin)            -> also { auto }
//   POST (admin) {action:'auto', on} | {action:'send', title, body, url}   (own announcement; goes to the app and web subscribers)
async function newsHandler(req, res) {
  if (req.method === 'GET') {
    const n = await readNews();
    if (req.query?.admin) {
      if (!(await requireAdmin(req, res))) return;
      return res.status(200).json({ success: true, auto: n.auto, items: n.items });
    }
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
    return res.status(200).json({ success: true, items: n.items.map((i) => ({ id: i.id, k: openOf(i) || i.k, t: i.t, title: i.title, body: i.body, url: i.url })), now: Date.now() });
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (!(await requireAdmin(req, res))) return;
  const body = parseBody(req) || {};
  if (body.action === 'auto') return res.status(200).json({ success: true, auto: await setAuto(body.on) });
  if (body.action === 'send') {
    const title = String(body.title || '').trim();
    if (!title) return res.status(400).json({ success: false, error: 'শিরোনাম লিখুন' });
    const r = await announce({ k: 'note', title, body: body.body, url: body.url || '/', manual: true });
    if (!r.ok) return res.status(500).json({ success: false, error: 'পাঠানো যায়নি, আবার চেষ্টা করুন' });
    return res.status(200).json({ success: true, item: r.item, sent: r.push?.sent || 0 });
  }
  return res.status(400).json({ success: false, error: 'unknown action' });
}

export default async function handler(req, res) {
  noStore(res);
  try {
    if (req.query?.feed) return await feedHandler(req, res);
    if (req.query?.chick) return await chickHandler(req, res);
    if (req.query?.rq) return await readyQuickHandler(req, res);
    if (req.query?.vids) return await videosHandler(req, res);
    if (req.query?.ord) return await ordersHandler(req, res);
    if (req.query?.med) return await medHandler(req, res);
    if (req.query?.pb) return await paidBooksHandler(req, res);
    if (req.query?.quiz) return await quizHandler(req, res);
    if (req.query?.books) return await booksHandler(req, res);
    if (req.query?.push) return await pushHandler(req, res);
    if (req.query?.news) return await newsHandler(req, res);
    if (req.method === 'GET') {
      const { images, v } = await readIndex();
      res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
      return res.status(200).json({ success: true, images, v });
    }
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
    if (!(await requireAdmin(req, res))) return;

    const body = parseBody(req);
    if (!body || typeof body !== 'object') return res.status(400).json({ success: false, error: 'Invalid JSON body' });
    const server = await readIndex();
    const images = clientCopy(body, server) || server.images;
    const save = async (next) => {
      const v = await writeIndex(next, server.v, body.knownV);
      return res.status(200).json({ success: true, images: next, v });
    };

    if (body.action === 'add') {
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof body.image === 'string' ? body.image : '');
      if (!m) return res.status(400).json({ success: false, error: 'শুধু JPG, PNG বা WebP ছবি দিন' });
      const buf = Buffer.from(m[2], 'base64');
      if (buf.length > GALLERY_MAX_BYTES) return res.status(413).json({ success: false, error: 'ছবিটি খুব বড় (সর্বোচ্চ ৩ MB)' });
      if (!matchesMagic(buf, m[1])) return res.status(400).json({ success: false, error: 'ছবির ফাইলটি সঠিক নয়' });
      if (images.length >= MAX_IMAGES) return res.status(400).json({ success: false, error: `সর্বোচ্চ ${MAX_IMAGES}টি ছবি রাখা যায়, পুরনো কিছু মুছুন` });

      const imageUrl = await putImage(`gallery/img.${TYPES[m[1]]}`, buf, m[1], 'gallery');
      const item = {
        id: `g-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`,
        url: imageUrl,
        caption: str(body.caption, 120),
        target: TARGETS.includes(body.target) ? body.target : 'all',
        createdAt: Date.now()
      };
      return save([item, ...images]);
    }

    if (body.action === 'update') {
      const id = str(body.id, 40);
      const next = images.map((it) => (it.id === id
        ? { ...it, caption: str(body.caption, 120), target: TARGETS.includes(body.target) ? body.target : it.target }
        : it));
      return save(next);
    }

    if (body.action === 'delete') {
      const id = str(body.id, 40);
      const target = images.find((it) => it.id === id);
      if (!target) return res.status(404).json({ success: false, error: 'ছবিটি পাওয়া যায়নি' });
      const next = images.filter((it) => it.id !== id);
      const out = await save(next);
      try { await delImages([target.url]); } catch { /* the list no longer points to it; a leftover blob is harmless */ }
      await dropPicture(id); // its likes and comments (never throws)
      return out;
    }

    return res.status(400).json({ success: false, error: 'unknown action' });
  } catch (err) {
    console.error('gallery error', err);
    // admin-only endpoint for writes: the real cause is shown to the admin so it can be fixed
    return res.status(500).json({ success: false, error: 'সার্ভারে সমস্যা হয়েছে, আবার চেষ্টা করুন', detail: req.method === 'POST' ? String(err?.message || err).slice(0, 220) : undefined });
  }
}
