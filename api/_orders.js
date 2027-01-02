// "বাচ্চা অর্ডার দিন" of the app (owner, 31 Dec 2026): /api/gallery?ord=1 (no new function, Supabase only, Vercel Blob is never used).
// Orders are PRIVATE: only the person who ordered (profile token) and the admin ever read them, there is no public GET.
//   POST {action:'new', gid, gauth, cid, items:[{b,q,g,c}], day, ph, dt, ad, note} | {action:'mine', gid, gauth} | {action:'cancel', gid, gauth, id}
//   GET  (admin) &admin=1 -> { items, today }     POST (admin) &admin=1 {action:'st', id, st:'new'|'ok'|'done'|'no'} | {action:'del', id} | {action:'ban', id} | {action:'unban', b}
// One row per order chickord/<16 of the public profile id>/o-<cid>.json {items,day,n,ph,dt,ad,note,st,t,u}; `cid` comes from the phone, so a repeated send is the same order.
import { createHash } from 'node:crypto';
import { getDoc, getDocFields, putDoc, claimDoc, readDocs, countDocs, delDocs, isSupabase } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { authProfileLite, pubId, clean, dtOf } from './_dirlib.js';
import { phoneAny } from './_phone.js';
import { googleAdmins } from './_adminGoogle.js';
import { later, notifyProfile } from './_activity.js';

const PRE = 'chickord/';
export const ORDER_BREEDS = { broiler: 'ব্রয়লার', layer: 'লেয়ার', cock: 'কক', color: 'কালার', classic: 'সোনালী ক্লাসিক', hybrid: 'সোনালী হাইব্রিড', desi: 'দেশি' }; // = ORB in app-src/order.js and the admin panel
const nameOf = (b) => ORDER_BREEDS[b] || (b === 'sonali' ? 'সোনালী' : 'বাচ্চা'); // plain সোনালী: only in orders from before 1 Jan 2027
const GRADES = { A: 'এ গ্রেড', M: 'মিডিয়াম', 'B+': 'বি প্লাস' }; // = ORGR in app-src/order.js and the admin panel
const MIN_Q = 100; const MAX_Q = 500000; const MAX_DAYS = 90; const MAX_OPEN = 5;
// against fake orders (owner, 31 Dec 2026): until the first delivery one open order (no limit on its pieces)
export const BAN = 'chickord-ban.json'; // { list: [{ i: 16 of the public profile id, p: one-way mark of the number, n, e: last 2 digits, t }] }; the number itself is not kept
export const phMark = (ph) => createHash('sha256').update(`fn-ord-ph:${ph}`).digest('hex').slice(0, 24);
export const readBans = async () => { const d = await getDoc(BAN); return Array.isArray(d?.list) ? d.list : []; };
// the number alone blocks only people who never took a delivery: somebody may have typed a real customer's number into a fake order
export const isBanned = (bans, i, ph, served) => bans.some((x) => x.i === i || (!served && x.p === phMark(ph)));
const total = (o) => o.items.reduce((s, x) => s + x.q, 0);
const STATES = ['new', 'ok', 'done', 'no'];
const bn = (n) => Number(n).toLocaleString('bn-BD');
const dhakaDay = (ms = Date.now()) => new Date(ms + 6 * 3600e3).toISOString().slice(0, 10);
const dayText = (d) => new Date(`${d}T12:00:00+06:00`).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' });
const isDay = (d) => typeof d === 'string' && /^20\d\d-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().slice(0, 10) === d;
export const own = (gid) => pubId(gid).slice(2);
const idOf = (path) => path.slice(PRE.length, -5).replace('/o-', '-');
const pathOf = (id) => { const m = /^([a-f0-9]{16})-([a-f0-9]{16})$/.exec(String(id || '')); return m ? `${PRE}${m[1]}/o-${m[2]}.json` : ''; };
const lines = (items) => items.map((x) => `${nameOf(x.b)} ${bn(x.q)} পিস${x.g || x.c ? ` (${[GRADES[x.g], x.c].filter(Boolean).join(', ')})` : ''}`).join(', ');
const row = (r) => { const { items, day, n, ph, dt, ad, note, st, t } = r.data; return { id: idOf(r.path), items, day, n, ph, dt, ad, note, st, t }; };
const byNew = (a, b) => b.t - a.t;
const mineOf = async (gid) => (await readDocs(`${PRE}${own(gid)}/`, 100)).filter((r) => r.data).map(row).sort(byNew);

async function tellAdmin(o) {
  const body = `${o.n} (${o.dt}): ${lines(o.items)}, ${dayText(o.day)}`;
  const jobs = (await googleAdmins().catch(() => [])).map((a) => notifyProfile(pubId(a.id), { title: '🐥 নতুন বাচ্চার অর্ডার', body, id: 'order', open: 'admorder' }));
  const token = process.env.TELEGRAM_BOT_TOKEN; const chat = process.env.TELEGRAM_ADMIN_CHAT_ID; // the owner's own chat, never the public channel
  if (token && chat) jobs.push(fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: `🐥 নতুন বাচ্চার অর্ডার\n${body}\n📞 ${o.ph}\n📍 ${o.ad}, ${o.dt}`, disable_web_page_preview: true }), signal: AbortSignal.timeout(8000) }));
  await Promise.allSettled(jobs);
}

async function create(req, res, b) {
  const bad = (error, code = 400) => res.status(code).json({ success: false, error });
  if (!/^[a-f0-9]{16}$/.test(b.cid || '')) return bad('আবার চেষ্টা করুন');
  const items = (Array.isArray(b.items) ? b.items : []).map((x) => ({ b: String(x?.b || ''), q: Number(x?.q), g: String(x?.g || ''), c: clean(x?.c, 40) }));
  if (items.some((x) => x.b === 'sonali')) return bad('অ্যাপটি পুরো বন্ধ করে আবার খুলুন, বাচ্চার তালিকা নতুন হয়েছে');
  if (!items.length || items.some((x) => !Object.hasOwn(ORDER_BREEDS, x.b)) || new Set(items.map((x) => x.b)).size !== items.length) return bad('কোন বাচ্চা নেবেন তা বেছে নিন');
  const few = items.find((x) => !Number.isInteger(x.q) || x.q < MIN_Q || x.q > MAX_Q);
  if (few) return bad(few.q > MAX_Q ? `${ORDER_BREEDS[few.b]}: পরিমাণ ঠিক করে লিখুন` : `${ORDER_BREEDS[few.b]}: কমপক্ষে ${bn(MIN_Q)} পিস অর্ডার দিতে হবে`);
  const noG = items.find((x) => !Object.hasOwn(GRADES, x.g)); if (noG) return bad(`${ORDER_BREEDS[noG.b]}: কোন গ্রেড তা বেছে নিন`);
  const noC = items.find((x) => x.c.length < 2); if (noC) return bad(`${ORDER_BREEDS[noC.b]}: কোন কোম্পানির বাচ্চা তা বেছে নিন বা লিখুন`);
  if (!isDay(b.day) || b.day <= dhakaDay() || b.day > dhakaDay(Date.now() + MAX_DAYS * 86400e3)) return bad('কত তারিখে বাচ্চা নেবেন তা বেছে নিন');
  const ph = phoneAny(b.ph); if (!ph) return bad('সঠিক মোবাইল নম্বর দিন');
  const dt = dtOf(b.dt); if (!dt) return bad('জেলা বেছে নিন');
  const ad = clean(b.ad, 100); if (ad.length < 2) return bad('এলাকা বা ঠিকানা লিখুন');
  const [pf, age, bans] = await Promise.all([authProfileLite(b.gid, b.gauth), getDocFields(`pf/${b.gid}.json`, ['c']), readBans()]);
  const mine = await mineOf(b.gid);
  if (isBanned(bans, own(b.gid), ph, mine.some((x) => x.st === 'done'))) return bad('আপনার অর্ডার নেওয়া যাচ্ছে না। দরকার হলে 01790220686 নম্বরে ফোন করুন।', 403);
  const path = `${PRE}${own(b.gid)}/o-${b.cid}.json`;
  if (!mine.some((x) => x.id === idOf(path))) {
    const open = mine.filter((x) => x.day >= dhakaDay() && (x.st === 'new' || x.st === 'ok')).length;
    if (!mine.some((x) => x.st === 'done')) {
      if (open) return bad('আপনার একটি অর্ডার চলছে। প্রথম ডেলিভারি নেওয়ার পর একসাথে কয়েকটি অর্ডার দিতে পারবেন।', 429);
    }
    if (open >= MAX_OPEN) return bad(`একসাথে সর্বোচ্চ ${bn(MAX_OPEN)}টি অর্ডার রাখা যায়। আগের একটি শেষ হলে আবার দিন।`, 429);
    const now = Date.now();
    const o = { items, day: b.day, n: clean(pf.n, 40) || 'নাম নেই', ph, dt, ad, note: clean(b.note, 300), st: 'new', t: now, u: now, pc: Number(age?.c) || 0 };
    if (await claimDoc(path, o)) { mine.unshift(row({ path, data: o })); await later(req, () => tellAdmin(o)); }
  }
  return res.status(200).json({ success: true, items: mine });
}

/** What is known about each buyer, also used for the medicine orders (api/_medshop.js). `total` = the size of one order. */
export function withHistory(list, bans, total) {
  const who = {}; const phones = {};
  for (const o of list) {
    const i = o.id.slice(0, 16); const w = (who[i] ||= { done: 0, no: 0, max: 0 });
    if (o.st === 'done') { w.done += 1; w.max = Math.max(w.max, total(o)); } else if (o.st === 'no') w.no += 1;
    (phones[o.ph] ||= new Set()).add(i);
  }
  return list.map((o) => {
    const i = o.id.slice(0, 16); const h = who[i]; const fl = [];
    if (phones[o.ph].size > 1) fl.push(`একই নম্বর ${bn(phones[o.ph].size)}টি প্রোফাইলে`);
    if (h.no >= 2 && h.no > h.done) fl.push(`আগে ${bn(h.no)}টি অর্ডার বাতিল`);
    if (o.st !== 'done' && h.max && total(o) > h.max * 3) fl.push('আগের চেয়ে অনেক বেশি পরিমাণ');
    if (o.pc && o.t - o.pc < 86400e3) fl.push('প্রোফাইল খোলার দিনই অর্ডার');
    return { ...o, h, fl, bl: isBanned(bans, i, o.ph, h.done > 0) };
  });
}
/** Every order with what is known about the buyer: `h` {done, no, max pieces delivered}, `pc` = profile made at, `fl` = reasons to look twice, `bl` = blocked. */
async function adminList() {
  const [rows, bans] = await Promise.all([readDocs(PRE, 2000), readBans()]);
  const list = rows.filter((r) => r.data).map((r) => ({ ...row(r), pc: Number(r.data.pc) || 0 }));
  return { success: true, enabled: true, today: dhakaDay(), items: withHistory(list, bans, total).sort(byNew), bans: bans.map(({ i, n, e, t }) => ({ i, n, e, t })) };
}

export async function ordersHandler(req, res) {
  noStore(res);
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, items: [] });
  const b = req.method === 'POST' ? parseBody(req) || {} : {};
  if (req.query?.admin) {
    if (!(await requireAdmin(req, res))) return undefined;
    if (req.method === 'POST' && b.action === 'unban') {
      const list = await readBans();
      await putDoc(BAN, { list: list.filter((x) => x.i !== b.b) });
      return res.status(200).json(await adminList());
    }
    if (req.method === 'POST') {
      const path = pathOf(b.id); const o = path ? await getDoc(path) : null;
      if (!o) return res.status(404).json({ success: false, error: 'অর্ডারটি পাওয়া যায়নি' });
      if (b.action === 'ban') {
        const i = b.id.slice(0, 16);
        const list = (await readBans()).filter((x) => x.i !== i);
        await putDoc(BAN, { list: [{ i, p: phMark(o.ph), n: o.n, e: o.ph.slice(-2), t: Date.now() }, ...list].slice(0, 500) });
        for (const r of await readDocs(`${PRE}${i}/`, 100)) if (r.data?.st === 'new') await putDoc(r.path, { ...r.data, st: 'no', u: Date.now() }); // what still waits is cancelled, without a notification
      } else if (b.action === 'del') await delDocs([path]);
      else if (b.action === 'st' && STATES.includes(b.st)) {
        if (o.st !== b.st) {
          await putDoc(path, { ...o, st: b.st, u: Date.now() });
          const t = { ok: '✅ আপনার বাচ্চার অর্ডার নিশ্চিত হয়েছে', no: 'আপনার বাচ্চার অর্ডার বাতিল হয়েছে' }[b.st];
          if (t) await later(req, () => notifyProfile(`p-${b.id.slice(0, 16)}`, { title: t, body: `${lines(o.items)}, ${dayText(o.day)}`, id: 'order', open: 'order' }));
        }
      } else return res.status(400).json({ success: false, error: 'unknown action' });
    } else if (req.method !== 'GET') return res.status(405).json({ success: false, error: 'Method not allowed' });
    return res.status(200).json(await adminList());
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (!(await authProfileLite(b.gid, b.gauth))) return res.status(401).json({ success: false, code: 'LOGIN', error: 'আগে প্রোফাইলে লগইন করুন' });
  if (b.action === 'new') return create(req, res, b);
  if (b.action === 'cancel') {
    const path = pathOf(b.id);
    const o = path && b.id.startsWith(own(b.gid)) ? await getDoc(path) : null;
    if (!o) return res.status(404).json({ success: false, error: 'অর্ডারটি পাওয়া যায়নি' });
    if (o.st === 'ok' || o.st === 'done') return res.status(409).json({ success: false, error: 'অর্ডার নিশ্চিত হয়ে গেছে। বাতিল করতে ফোন করুন।' });
    if (o.st === 'new') await putDoc(path, { ...o, st: 'no', u: Date.now() });
  } else if (b.action !== 'mine') return res.status(400).json({ success: false, error: 'unknown action' });
  return res.status(200).json({ success: true, enabled: true, items: await mineOf(b.gid) });
}

// The public total on Home ("এ পর্যন্ত মোট N টি অর্ডার", owner, 2 Jan 2027): real orders only, cancelled ones and those the admin deleted are not counted.
// PAST {n} = orders whose rows were cleaned up (180 days, account deleted): a number only, so the total does not fall. One minute in memory. THROWS when it cannot be read.
const PAST = 'chickord-past.json';
let sum = { at: 0, n: 0 };
export async function orderTotal() {
  if (!isSupabase()) return 0;
  if (Date.now() - sum.at < 60000) return sum.n;
  const [all, no, past] = await Promise.all([countDocs(PRE), countDocs(PRE, { st: 'no' }), getDoc(PAST)]);
  sum = { at: Date.now(), n: Math.max(0, all - no) + (Number(past?.n) || 0) };
  return sum.n;
}
async function dropRows(l) {
  await delDocs(l.map((r) => r.path));
  const n = l.filter((r) => r.data && r.data.st !== 'no').length;
  if (n) await putDoc(PAST, { n: (Number((await getDoc(PAST))?.n) || 0) + n });
}

/** The account was deleted: its orders (name, number, address) go too. Never throws. */
export async function dropOrders(profileId) {
  try { const l = await readDocs(`${PRE}${own(profileId)}/`, 500); if (l.length) await dropRows(l); } catch (err) { console.error('orders delete failed', err); }
}
/** Daily: orders whose day is more than 180 days ago. Never throws. */
export async function purgeOrders() {
  if (!isSupabase()) return;
  try { const end = dhakaDay(Date.now() - 180 * 86400e3); const l = (await readDocs(PRE, 5000)).filter((r) => r.data?.day < end); if (l.length) await dropRows(l.slice(0, 200)); } catch (err) { console.error('orders clean-up failed', err); }
}
