// Paid books (owner, 2 Jan 2027): /api/gallery?pb=1 (no new function, Supabase only, Vercel Blob is never used).
// The PDF lies in a PRIVATE bucket (paidPdf* in _store.js). Its address is never in any public answer: a buyer gets a link that dies after 10 minutes, after the server has checked his payment.
// Payment = bKash / Nagad / Rocket by hand: the buyer sends the money, gives the transaction number, the admin compares it with his own account and confirms. Nothing unlocks by itself.
//   public list: `paid` in GET ?books=1 (switched on, without the PDF), see paidPublic()
//   POST {action:'mine'|'get'|'new', gid, gauth, ...}: own payments + where to pay | link to a bought book {b} | a payment {b, p, m, tx, from}
//   GET/POST &admin=1: everything; {action:'sign'} | {action:'img', image} | {action:'pay', pay} | {action:'save', book} | {action:'del', id} | {action:'st', id, st} | {action:'drop', id}
// Docs: paidbooks.json {pay, books:[{id,title,author,desc,cover,price,pages,smp:[pictures],file,kb,on,createdAt}]}; one row per person and book pbord/<16 of the public profile id>/<book id>.json {b,t1 title,p,m,tx,from,n,ph,st,t,u}
import { randomBytes } from 'node:crypto';
import { getDoc, getDocFields, putDoc, readDocs, queryFields, delDocs, putImage, delImages, isSupabase, signPaidUpload, signPaidDownload, delPaidFile } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { authProfileLite, pubId, clean } from './_dirlib.js';
import { googleAdmins } from './_adminGoogle.js';
import { later, notifyProfile } from './_activity.js';
import { announce } from './_news.js';
import { dropPicture } from './_piccom.js';

const DOC = 'paidbooks.json';
const PRE = 'pbord/';
const ID = /^b-[a-z0-9]{6,12}-[a-f0-9]{6}$/; // same form as the free books: likes and comments accept it
const WAYS = { bkash: 'বিকাশ', nagad: 'নগদ', rocket: 'রকেট' }; // = PBW in app-src/paidbook.js and the admin panel
const KINDS = ['send', 'pay']; // send money to a personal number / payment to a merchant number
const MAX_BOOKS = 20; const MAX_SMP = 3; const MAX_IMG = 1_500_000;
const own = (gid) => pubId(gid).slice(2);
const pathOf = (who, b) => `${PRE}${who}/${b}.json`;
const bn = (n) => Number(n).toLocaleString('bn-BD');
const digits = (v) => String(v ?? '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\D/g, '');
const int = (v, max) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(Math.round(n), max)) : 0; };

/** THROWS when it cannot be read, so a failed read is never saved back as an empty list. */
async function load() {
  const d = await getDoc(DOC);
  return { pay: d?.pay && typeof d.pay === 'object' ? d.pay : {}, books: Array.isArray(d?.books) ? d.books : [] };
}
const payOpen = (pay) => Object.keys(WAYS).some((k) => pay[k]?.no);
const row = (r) => { const { b, t1, p, m, tx, from, n, ph, st, t } = r.data; return { id: `${r.path.slice(PRE.length, PRE.length + 16)}/${b}`, b, title: t1, p, m, tx, from, n, ph, st, t }; };
const mineOf = async (gid) => (await readDocs(`${PRE}${own(gid)}/`, 100)).filter((r) => r.data).map(row).map(({ b, p, m, tx, st, t }) => ({ b, p, m, tx, st, t }));

async function tellAdmin(o) {
  const body = `${o.n}: ${o.t1}, ৳${bn(o.p)}, ${WAYS[o.m]}`; // never the transaction number: the topic is no secret, somebody could claim the payment
  const jobs = (await googleAdmins().catch(() => [])).map((a) => notifyProfile(pubId(a.id), { title: '📕 বইয়ের পেমেন্ট এসেছে', body, id: 'pbook', open: 'admbook' }));
  const token = process.env.TELEGRAM_BOT_TOKEN; const chat = process.env.TELEGRAM_ADMIN_CHAT_ID; // the owner's own chat, never the public channel
  if (token && chat) jobs.push(fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: `📕 বইয়ের পেমেন্ট এসেছে\n${body} ${o.tx}\nযে নম্বর থেকে: ${o.from}`, disable_web_page_preview: true }), signal: AbortSignal.timeout(6000) }));
  await Promise.allSettled(jobs);
}

async function buy(req, res, b) {
  const bad = (error, code = 400, extra = {}) => res.status(code).json({ success: false, error, ...extra });
  const { pay, books } = await load();
  const x = books.find((y) => y.id === b.b && y.on);
  if (!x) return bad('বইটি এখন পাওয়া যাচ্ছে না', 404);
  const path = pathOf(own(b.gid), x.id);
  const old = await getDoc(path);
  if (old && old.st !== 'no') return res.status(200).json({ success: true, items: await mineOf(b.gid), pay }); // sent twice, or already bought
  if (!Object.hasOwn(WAYS, b.m) || !pay[b.m]?.no) return bad('কোন মাধ্যমে টাকা পাঠিয়েছেন তা বেছে নিন');
  if (Number(b.p) !== x.price) return bad('বইয়ের দাম বদলেছে, পাতাটি আবার খুলুন', 409);
  const tx = String(b.tx || '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z0-9]{6,20}$/.test(tx)) return bad('ট্রানজেকশন আইডি (TrxID) ঠিক করে লিখুন');
  const from = digits(b.from).replace(/^88(?=01)/, '');
  if (!/^01[3-9]\d{8,9}$/.test(from)) return bad('যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি লিখুন');
  const same = await queryFields(PRE, ['st'], { where: `data->>tx=eq.${encodeURIComponent(tx)}`, limit: 20 });
  if (same.some((r) => r.data.st === 'ok')) return bad('এই ট্রানজেকশন আইডি দিয়ে আগেই বই নেওয়া হয়েছে', 409);
  const pf = await getDocFields(`pf/${b.gid}.json`, ['n', 'ph']);
  const o = { b: x.id, t1: x.title, p: x.price, m: b.m, tx, from, n: clean(pf?.n, 40) || 'নাম নেই', ph: pf?.ph || '', st: 'new', t: Date.now(), u: Date.now() };
  await putDoc(path, o);
  await later(req, () => tellAdmin(o));
  return res.status(200).json({ success: true, items: await mineOf(b.gid), pay });
}

// how many bought each book: counted from the confirmed payments, one minute in memory
let sold = { at: 0, c: {} };
async function soldOf() {
  if (Date.now() - sold.at < 60000) return sold.c;
  const c = {};
  for (const r of await queryFields(PRE, ['b'], { where: 'data->>st=eq.ok', limit: 1000 })) c[r.data.b] = (c[r.data.b] || 0) + 1;
  sold = { at: Date.now(), c };
  return c;
}

/** The public list: books that are switched on, never the PDF's name. undefined = could not be read (the phones keep what they have). */
export async function paidPublic() {
  if (!isSupabase()) return undefined;
  try {
    const { books } = await load(); const on = books.filter((x) => x.on);
    const c = on.length ? await soldOf().catch(() => ({})) : {};
    return on.map(({ file, on: o, said, ...x }) => ({ ...x, sold: c[x.id] || 0 }));
  } catch (err) { console.error('paid books read failed', err); return undefined; }
}

async function adminAll() {
  const [d, rows] = await Promise.all([load(), readDocs(PRE, 2000)]);
  const list = rows.filter((r) => r.data).map(row).sort((a, b) => b.t - a.t);
  const seen = {}; list.forEach((o) => { (seen[o.tx] ||= []).push(o.id); });
  return { success: true, enabled: true, ...d, orders: list.map((o) => ({ ...o, dup: seen[o.tx].length > 1 })) };
}

async function addImage(b) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.image || ''));
  const buf = m ? Buffer.from(m[1], 'base64') : null;
  if (!buf || buf[0] !== 0xff || buf[1] !== 0xd8) return { error: 'ছবিটি পড়া যায়নি' };
  if (buf.length > MAX_IMG) return { error: 'ছবিটি খুব বড়' };
  return { img: await putImage('pbook/p.jpg', buf, 'image/jpeg') };
}
const isPic = (u) => typeof u === 'string' && /^https?:\/\/[^\s"'<>]+\/storage\/v1\/object\/public\/images\/pbook\/[\w.-]+$/.test(u);

async function saveBook(b) {
  const x = b.book || {}; const d = await load();
  const old = x.id ? d.books.find((y) => y.id === x.id) : null;
  if (x.id && !old) return { error: 'বইটি পাওয়া যায়নি' };
  if (!old && d.books.length >= MAX_BOOKS) return { error: `সর্বোচ্চ ${bn(MAX_BOOKS)}টি বই রাখা যায়` };
  const pdf = typeof x.file === 'string' && /^paid-[a-z0-9]+-[a-f0-9]{16}\.pdf$/.test(x.file) ? x.file : old?.file || '';
  const next = {
    id: old?.id || `b-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`, title: clean(x.title, 120), author: clean(x.author, 80), desc: typeof x.desc === 'string' ? x.desc.trim().slice(0, 1500) : '',
    price: int(digits(x.price), 100000), pages: int(x.pages, 5000), cover: isPic(x.cover) ? x.cover : '', smp: (Array.isArray(x.smp) ? x.smp : []).filter(isPic).slice(0, MAX_SMP), file: pdf, kb: int(x.kb, 60000), on: !!x.on, createdAt: old?.createdAt || Date.now(), said: old?.said || 0
  };
  if (!next.title) return { error: 'বইয়ের নাম লিখুন' };
  if (next.on) {
    if (!next.file) return { error: 'বইয়ের PDF দিন' };
    if (!next.price) return { error: 'বইয়ের দাম লিখুন' };
    if (!next.smp.length) return { error: 'কমপক্ষে ১টি নমুনা পৃষ্ঠা দিন' };
    if (!payOpen(d.pay)) return { error: 'আগে "টাকা নেওয়ার নম্বর" সেভ করুন, নইলে কেউ কিনতে পারবে না' };
  }
  const tell = next.on && !next.said; if (tell) next.said = Date.now();
  if (tell) next.createdAt = Date.now(); // "নতুন" counts from the day it came out
  await putDoc(DOC, { ...d, books: old ? d.books.map((y) => (y.id === old.id ? next : y)) : [next, ...d.books] });
  if (old) {
    const keep = [next.cover, ...next.smp]; const gone = [old.cover, ...old.smp].filter((u) => u && !keep.includes(u));
    if (gone.length) await delImages(gone);
    if (old.file && old.file !== next.file) await delPaidFile(old.file);
  }
  if (tell) await announce({ k: 'book', title: '📕 নতুন বই এসেছে', body: next.title, url: '/?tab=books', immediate: true });
  return {};
}

export async function paidBooksHandler(req, res) {
  noStore(res);
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, books: [] });
  const b = req.method === 'POST' ? parseBody(req) || {} : {};
  if (req.query?.admin) {
    if (!(await requireAdmin(req, res))) return undefined;
    if (req.method === 'POST') {
      const bad = (error, code = 400) => res.status(code).json({ success: false, error });
      if (b.action === 'sign') return res.status(200).json({ success: true, ...(await signPaidUpload()) });
      if (b.action === 'img') { const r = await addImage(b); return res.status(r.error ? 400 : 200).json({ success: !r.error, ...r }); }
      if (b.action === 'pay') {
        const d = await load(); const pay = {};
        for (const k of Object.keys(WAYS)) {
          const no = digits(b.pay?.[k]?.no).replace(/^88(?=01)/, '');
          if (no && !/^01[3-9]\d{8,9}$/.test(no)) return bad(`${WAYS[k]} নম্বরটি ঠিক নয়`);
          if (no) pay[k] = { no, t: KINDS.includes(b.pay[k].t) ? b.pay[k].t : 'send' };
        }
        if (!payOpen(pay) && d.books.some((x) => x.on)) return bad('বই বিক্রি চালু আছে, কমপক্ষে একটি নম্বর রাখুন');
        await putDoc(DOC, { ...d, pay });
      } else if (b.action === 'save') { const r = await saveBook(b); if (r.error) return bad(r.error); } else if (b.action === 'del') {
        const d = await load(); const x = d.books.find((y) => y.id === b.id);
        if (!x) return bad('বইটি পাওয়া যায়নি', 404);
        const buyers = (await queryFields(PRE, ['b', 'st'], { where: `data->>b=eq.${x.id}`, limit: 1000 })).filter((r) => r.data.st !== 'no').length;
        if (buyers) return bad(`এই বই ${bn(buyers)} জন কিনেছেন বা টাকা দিয়েছেন। মুছলে তাঁরা আর ডাউনলোড করতে পারবেন না, তাই "বিক্রি বন্ধ" করে রাখুন।`, 409);
        await putDoc(DOC, { ...d, books: d.books.filter((y) => y.id !== x.id) });
        await delPaidFile(x.file); await delImages([x.cover, ...x.smp].filter(Boolean)); await dropPicture(x.id);
      } else if (b.action === 'st' || b.action === 'drop') {
        const m = /^([a-f0-9]{16})\/(b-[a-z0-9]{6,12}-[a-f0-9]{6})$/.exec(String(b.id || ''));
        const path = m ? pathOf(m[1], m[2]) : ''; const o = path ? await getDoc(path) : null;
        if (!o) return bad('পেমেন্টটি পাওয়া যায়নি', 404);
        if (b.action === 'drop') { if (o.st !== 'no') return bad('আগে বাতিল করুন'); await delDocs([path]); } else {
          if (!['new', 'ok', 'no'].includes(b.st)) return bad('unknown state');
          if (b.st !== o.st) {
            await putDoc(path, { ...o, st: b.st, u: Date.now() }); sold.at = 0;
            const t = { ok: ['✅ পেমেন্ট নিশ্চিত হয়েছে', `"${o.t1}" বইটি এখন ডাউনলোড করতে পারবেন`], no: ['পেমেন্ট মেলেনি', `"${o.t1}" বইয়ের ট্রানজেকশন আইডি মেলেনি। ঠিক আইডি আবার দিন।`] }[b.st];
            if (t) await later(req, () => notifyProfile(`p-${m[1]}`, { title: t[0], body: t[1], id: 'pbook', open: 'paidbooks' }));
          }
        }
      } else return bad('unknown action');
    }
    return res.status(200).json(await adminAll());
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (!(await authProfileLite(b.gid, b.gauth))) return res.status(401).json({ success: false, code: 'LOGIN', error: 'আগে প্রোফাইলে লগইন করুন' });
  if (b.action === 'new') return buy(req, res, b);
  if (b.action === 'get') {
    const o = ID.test(b.b || '') ? await getDoc(pathOf(own(b.gid), b.b)) : null;
    if (o?.st !== 'ok') return res.status(403).json({ success: false, error: 'পেমেন্ট নিশ্চিত হলে বইটি ডাউনলোড করতে পারবেন' });
    const x = (await load()).books.find((y) => y.id === b.b); // also a book that is no longer sold
    if (!x?.file) return res.status(404).json({ success: false, error: 'বইটি পাওয়া যায়নি' });
    return res.status(200).json({ success: true, url: await signPaidDownload(x.file) });
  }
  if (b.action !== 'mine') return res.status(400).json({ success: false, error: 'unknown action' });
  const [items, d] = await Promise.all([mineOf(b.gid), load()]);
  // what he bought stays in his list when the book is no longer sold
  return res.status(200).json({ success: true, items, pay: d.pay, had: d.books.filter((x) => !x.on && items.some((o) => o.b === x.id && o.st === 'ok')).map(({ file, on, said, ...x }) => x) });
}

/** The account was deleted: its payments go too. Never throws. */
export async function dropPaid(profileId) {
  try { const l = await readDocs(`${PRE}${own(profileId)}/`, 200); if (l.length) await delDocs(l.map((r) => r.path)); } catch (err) { console.error('book payments delete failed', err); }
}
