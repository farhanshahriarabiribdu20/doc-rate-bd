// The channel's videos inside the app, sorted by topic: /api/gallery?vids=1 (no new function).
// List = api/_videoSeed.js + what the channel's public feed brought later (`videos-auto.json`) + the admin's changes (`videos-admin.json`): two documents,
// so a new upload found by a visitor's request can never overwrite what the admin is saving. The feed (newest 15) is asked at most once per 15 min and
// instance, behind the edge cache; a feed that does not answer changes nothing. Writes: 1 per new upload (Supabase only), 1 per admin change. No API key.
import { getDoc, putDoc, isSupabase } from './_store.js';
import { parseBody, requireAdmin } from './_lib.js';
import { VIDEO_SEED } from './_videoSeed.js';

const CHANNEL = 'UC5ywVjrq4J0ySx-bkalhqRg';
const AUTO = 'videos-auto.json';
const ADMIN = 'videos-admin.json';
const MAX = 400;
export const TOPICS = ['chick', 'grow', 'dis', 'winter', 'market', 'farm'];
const okId = (v) => typeof v === 'string' && /^[\w-]{11}$/.test(v);

/** Topic from the title, first match wins; the admin can change it. */
export function topicOf(t) {
  if (/শীত|ঠান্ডা|কুয়াশা/.test(t)) return 'winter';
  if (/শেড|জীবাণু|অর্ডার/.test(t) && !/রক্ত|আমাশয়|রোগ/.test(t)) return 'farm';
  if (/চাহিদা|বাজার|দাম|রেট|দর[ েক|!?]|বেচ|পাইকার/.test(t) && !/রোগ|মরল|মারা|মরছে/.test(t)) return 'market';
  if (/ব্রুড|নাভি|ক্রপ|(দুর্বল|নতুন|ভালো) বাচ্চা|প্রথম সপ্তাহ/.test(t)) return 'chick';
  if (/রোগ|অসুস্থ|আমাশয়|মরা |মরল|মরছে|মারা|ডাক্তার|ওষুধ|ঔষধ|টিকা|ভ্যাকসিন|রানীক্ষেত|গামবোরো|কাশি/.test(t)) return 'dis';
  if (/ওজন|ফিড|খাবার|এফসিআর|FCR|পানি/.test(t)) return 'grow';
  if (/বাচ্চা/.test(t)) return 'chick';
  return 'farm';
}
// "আজকের পাইকারি রেট | ২০ ডিসেম্বর": old prices must not stay in the list
const isDaily = (t) => /আজকের (পাইকারি )?(রেট|দর|বাজারদর) ?\||পাইকারি (রেট|বাজার)/.test(t);
const clean = (t) => String(t || '').replace(/&(amp|lt|gt|quot|#39|apos);/g, (m, k) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'" }[k]))
  .replace(/[#@][\w]+/g, '').replace(/\|?\s*(FosholNexa( BD)?|ফসল নেক্সা)\s*$/i, '').replace(/\s+/g, ' ').replace(/[\s|]+$/, '').trim().slice(0, 160);

let asked = 0;
async function feed() {
  if (Date.now() - asked < 15 * 60e3) return [];
  asked = Date.now();
  try {
    const r = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL}`, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) { console.error('video feed', r.status); return []; }
    const xml = await r.text();
    return xml.split('<entry>').slice(1).map((e) => {
      const g = (re) => (re.exec(e) || [])[1] || '';
      const t = clean(g(/<title>([\s\S]*?)<\/title>/));
      return { i: g(/<yt:videoId>([\w-]{11})<\/yt:videoId>/), t, d: Date.parse(g(/<published>([^<]+)</)) || 0, s: /\/shorts\//.test(g(/<link rel="alternate" href="([^"]+)"/)) ? 1 : 0, c: topicOf(t), ...(isDaily(t) ? { q: 1 } : {}) };
    }).filter((v) => okId(v.i) && v.t && v.d);
  } catch (err) { console.error('video feed failed', err?.name || err); return []; }
}

const SEED = VIDEO_SEED.map(([i, d, c, s, t]) => ({ i, t, d: Date.parse(`${d}T12:00:00+06:00`), c, s }));
// not listed, so the feed must not bring them back: a double upload, the welcome clip, day prices of 15 / 17 / 20 Dec
const SKIP = new Set(['rVVKoAjiZ10', '80M__W1Ju6A', 'izurn1QcFTc', 'GYhL-R2e8IQ', 'I_6BjCc2NnQ']);
const arr = (v) => (Array.isArray(v) ? v.filter((x) => x && okId(x.i)) : []);

/** Every video, newest first, with the admin's changes. A failed read throws (never "no videos"). */
async function all(admin) {
  const [a, m, fresh] = await Promise.all([getDoc(AUTO), getDoc(ADMIN), feed()]);
  const auto = arr(a?.items);
  const have = new Set([...SEED, ...auto].map((v) => v.i));
  const add = fresh.filter((v) => !have.has(v.i) && !SKIP.has(v.i));
  if (add.length && isSupabase()) await putDoc(AUTO, { items: [...add, ...auto].slice(0, MAX) }).catch((e) => console.error('videos save', e));
  const own = arr(m?.items);
  const edits = m?.x && typeof m.x === 'object' ? m.x : {};
  const seen = new Set();
  return [...own, ...add, ...auto, ...SEED].filter((v) => !seen.has(v.i) && seen.add(v.i))
    .map((v) => { const e = edits[v.i] || {}; return { ...v, ...(TOPICS.includes(e.c) ? { c: e.c } : {}), ...(e.h ? { h: 1 } : {}) }; })
    .filter((v) => admin || (!v.h && !(v.q && Date.now() - v.d > 2 * 86400e3)))
    .sort((x, y) => y.d - x.d);
}

const idOf = (u) => (/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})(?![\w-])/.exec(String(u || '')) || [])[1] || '';

export async function videosHandler(req, res) {
  if (req.method === 'GET' && !req.query?.admin) {
    const videos = await all(false);
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
    return res.status(200).json({ success: true, videos: videos.map(({ i, t, d, c, s }) => ({ i, t, d, c, s: s ? 1 : 0 })) });
  }
  if (!(await requireAdmin(req, res))) return;
  if (req.method === 'GET') return res.status(200).json({ success: true, videos: await all(true) });
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  const b = parseBody(req) || {};
  const m = (await getDoc(ADMIN)) || {};
  const items = arr(m.items);
  const x = m.x && typeof m.x === 'object' ? { ...m.x } : {};
  if (b.action === 'set') {
    if (!okId(b.id)) return res.status(400).json({ success: false, error: 'ভিডিও পাওয়া যায়নি' });
    const e = { ...x[b.id] };
    if (TOPICS.includes(b.c)) e.c = b.c;
    if (b.h !== undefined) { if (b.h) e.h = 1; else delete e.h; }
    x[b.id] = e;
    await putDoc(ADMIN, { items, x });
  } else if (b.action === 'add') {
    const id = idOf(b.url);
    if (!id) return res.status(400).json({ success: false, error: 'YouTube ভিডিওর লিংক দিন' });
    if ((await all(true)).some((v) => v.i === id)) return res.status(409).json({ success: false, error: 'এই ভিডিও আগে থেকেই আছে' });
    let t = clean(b.title);
    if (!t) {
      try {
        const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: AbortSignal.timeout(5000) });
        if (r.ok) t = clean((await r.json()).title);
      } catch { /* the admin types the title */ }
    }
    if (!t) return res.status(400).json({ success: false, code: 'TITLE', error: 'শিরোনাম আনা যায়নি, নিজে লিখে দিন' });
    await putDoc(ADMIN, { items: [{ i: id, t, d: Date.now(), c: topicOf(t), s: /\/shorts\//.test(b.url) ? 1 : 0 }, ...items].slice(0, MAX), x });
  } else return res.status(400).json({ success: false, error: 'unknown action' });
  return res.status(200).json({ success: true, videos: await all(true) });
}
