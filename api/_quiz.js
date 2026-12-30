// "আজকের প্রশ্ন" on the app's Home (owner, 30 Dec 2026): /api/gallery?quiz=1 (no new function, Supabase only, Vercel Blob is never used).
// The admin writes questions with 2-4 options and marks the right one; each has a day, the newest one whose day has come is shown.
//   GET  (public, edge cached 60 s) -> { q: { id, q, o:[...], tot } | null }   the right answer is never in it
//   POST (public) {action:'answer', id, c, dev, gid?, gauth?} -> { c, a, x, n:[per option], pts }   one answer per person (profile, else phone); asking again gives the first answer back
//   GET  (admin) &admin=1 -> { items, live, off }
//   POST (admin) {action:'save', id?, q, o, a, x, d?} | {action:'now'|'del', id} | {action:'off', v}
// Doc quiz.json { items:[{ id, q, o, a, x, d:'YYYY-MM-DD', t, r? }], off? }; one small row per answer quizans/<id>-<mark>.json { c, t }.
// A week after its day a question's totals are kept in `r` and its answer rows are deleted (daily cron). A failed read throws, nothing is written back.
import { randomBytes } from 'node:crypto';
import { getDoc, putDoc, claimDoc, countDocs, listDocs, delDocs, isSupabase } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { authProfile, pubId } from './_dirlib.js';
import { devHash } from './_push.js';
import { award } from './_points.js';

const PATH = 'quiz.json';
const ANS = 'quizans/';
const MAX = 200;
const dhakaDay = (ms = Date.now()) => new Date(ms + 6 * 3600e3).toISOString().slice(0, 10);
const isDay = (d) => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
const okId = (v) => typeof v === 'string' && /^q[a-z0-9]{8,14}$/.test(v);
const clean = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const read = async () => { const d = (await getDoc(PATH)) || {}; return { items: Array.isArray(d.items) ? d.items : [], off: d.off ? 1 : 0 }; };
const byNew = (a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : b.t - a.t);
const liveOf = (doc) => (doc.off ? null : doc.items.filter((x) => x.d <= dhakaDay()).sort(byNew)[0] || null);
const totals = (it) => (it.r ? Promise.resolve(it.r) : Promise.all(it.o.map((_, i) => countDocs(`${ANS}${it.id}-`, { c: i }))));

const hits = new Map();
const tooMany = (k, max) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 60000); a.push(now); if (hits.size > 3000) hits.clear(); hits.set(k, a); return a.length > max; };

async function answer(req, res, b) {
  const dev = devHash(b.dev);
  if (!dev) return res.status(400).json({ success: false, error: 'আবার চেষ্টা করুন' });
  const ip = String(req.headers?.['x-forwarded-for'] || 'x').split(',')[0].trim();
  if (tooMany(dev, 10) || tooMany(`ip${ip}`, 200)) return res.status(429).json({ success: false, error: 'একটু পরে আবার চেষ্টা করুন' });
  const it = liveOf(await read());
  if (!it || it.id !== b.id) return res.status(410).json({ success: false, code: 'OVER', error: 'এই প্রশ্নের সময় শেষ' });
  const c = Number(b.c);
  if (!Number.isInteger(c) || c < 0 || c >= it.o.length) return res.status(400).json({ success: false, error: 'একটা উত্তর বেছে নিন' });
  const pf = b.gid && b.gauth ? await authProfile(b.gid, b.gauth) : null;
  const path = `${ANS}${it.id}-${pf ? pubId(b.gid).slice(2) : dev}.json`;
  const first = await claimDoc(path, { c, t: Date.now() });
  const mine = first ? c : Number((await getDoc(path))?.c ?? c);
  const pts = first && pf && c === it.a ? await award(pf, b.gid, 'quiz') : 0;
  return res.status(200).json({ success: true, c: mine, a: it.a, x: it.x || '', n: await totals(it), pts });
}

/** What the admin sees: every question, newest day first, with the totals of the 12 newest that were shown. */
async function adminList(doc) {
  const items = [...doc.items].sort(byNew);
  const live = liveOf(doc);
  const shown = items.filter((x) => x.d <= dhakaDay()).slice(0, 12);
  const n = new Map(await Promise.all(shown.map(async (x) => [x.id, await totals(x)])));
  return { success: true, enabled: true, today: dhakaDay(), off: doc.off, live: live?.id || '', items: items.map(({ r, ...x }) => ({ ...x, n: n.get(x.id) || r || null })) };
}

export async function quizHandler(req, res) {
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, q: null });
  if (req.method === 'GET' && !req.query?.admin) {
    const it = liveOf(await read());
    const tot = it ? await countDocs(`${ANS}${it.id}-`) : 0;
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    return res.status(200).json({ success: true, q: it ? { id: it.id, q: it.q, o: it.o, tot } : null });
  }
  noStore(res);
  const b = req.method === 'POST' ? parseBody(req) || {} : {};
  if (req.method === 'POST' && b.action === 'answer') return answer(req, res, b);
  if (!(await requireAdmin(req, res))) return;
  if (req.method === 'GET') return res.status(200).json(await adminList(await read()));
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  const doc = await read();
  const bad = (error) => res.status(400).json({ success: false, error });
  const old = b.id ? doc.items.find((x) => x.id === b.id) : null;
  if (b.id && (!okId(b.id) || !old)) return bad('প্রশ্নটি পাওয়া যায়নি');
  if (b.action === 'save') {
    const q = clean(b.q, 200);
    const o = (Array.isArray(b.o) ? b.o : []).map((v) => clean(v, 80));
    const a = Number(b.a);
    if (q.length < 5) return bad('প্রশ্নটি লিখুন');
    if (o.length < 2 || o.length > 4 || o.some((v) => !v)) return bad('২ থেকে ৪টা অপশন লিখুন');
    if (new Set(o).size !== o.length) return bad('দুটি অপশন একই হয়ে গেছে');
    if (b.a === null || b.a === '' || !Number.isInteger(a) || a < 0 || a >= o.length) return bad('কোনটা সঠিক উত্তর তা বেছে নিন');
    if (b.d && !isDay(b.d)) return bad('তারিখটি ঠিক নেই');
    if (old && old.o.length !== o.length && (old.r || (await countDocs(`${ANS}${old.id}-`)))) return bad('উত্তর পড়ে গেছে, তাই অপশনের সংখ্যা বদলানো যাবে না');
    let d = b.d || old?.d || '';
    if (!d) { const used = new Set(doc.items.map((x) => x.d)); let ms = Date.now(); while (used.has(dhakaDay(ms))) ms += 86400e3; d = dhakaDay(ms); } // the next free day
    const it = { id: old?.id || `q${Date.now().toString(36)}${randomBytes(2).toString('hex')}`, q, o, a, x: clean(b.x, 400), d, t: old && old.d === d ? old.t : Date.now(), ...(old?.r ? { r: old.r } : {}) };
    doc.items = old ? doc.items.map((x) => (x.id === old.id ? it : x)) : [it, ...doc.items].sort(byNew).slice(0, MAX);
  } else if (b.action === 'now' && old) {
    const { r, ...x } = old; // shown again: people may answer again
    doc.items = doc.items.map((y) => (y.id === old.id ? { ...x, d: dhakaDay(), t: Date.now() } : y));
  } else if (b.action === 'del' && old) {
    doc.items = doc.items.filter((x) => x.id !== old.id);
  } else if (b.action === 'off') doc.off = b.v ? 1 : 0;
  else return bad('unknown action');
  await putDoc(PATH, { items: doc.items, ...(doc.off ? { off: 1 } : {}) });
  if (b.action === 'del') { try { await delDocs(await listDocs(`${ANS}${old.id}-`)); } catch (err) { console.error('quiz answers delete failed', err); } }
  return res.status(200).json(await adminList(doc));
}

/** Daily: totals of questions older than a week are kept in the question, their answer rows go. Never throws. */
export async function purgeQuiz() {
  if (!isSupabase()) return;
  try {
    const doc = await read();
    const live = liveOf(doc)?.id;
    const old = doc.items.filter((x) => !x.r && x.id !== live && x.d < dhakaDay(Date.now() - 7 * 86400e3)).slice(0, 5);
    if (!old.length) return;
    for (const x of old) x.r = await totals(x);
    await putDoc(PATH, { items: doc.items, ...(doc.off ? { off: 1 } : {}) });
    for (const x of old) await delDocs(await listDocs(`${ANS}${x.id}-`));
  } catch (err) { console.error('quiz clean-up failed', err); }
}
