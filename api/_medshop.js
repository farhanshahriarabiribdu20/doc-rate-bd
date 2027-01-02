// Medicine packages of the app (owner, 2 Jan 2027): /api/gallery?med=1 (no new function, Supabase only, Vercel Blob is never used).
// He keeps no stock: an order comes here, a licensed dealer packs it with his own bill, the owner delivers.
//   GET (public, edge cached) -> { on, items, meds }: packages and single medicines with a price, only while the admin has switched the section on
//   POST {action:'mine'|'new'|'cancel', gid, gauth, ...}: private like the chick orders. Admin phones also get `shop` (with what is not public yet)
//     'new' with add:<id of my waiting order> puts the medicines into that order
//   admin &admin=1: GET -> { shop, items (orders), bans }   POST {action:'shop', on, meds, items} | {action:'img', image, old} | {action:'st', id, st} | {action:'del'|'ban', id} | {action:'unban', b}
// Doc med-shop.json {on, meds:[{id,n,u pack size,co company,k kind,w use,p price of one,img,off 1 = not available now}], items:[{id,n,w,b:[birds],l:[{m medicine id,n,c birds one pack is enough for}]}]}
// orders medord/<16 of the public id>/o-<cid>.json. Prices always come from the doc, never from the phone.
// NO ANTIBIOTICS in a package: the Drugs and Cosmetics Act 2023 forbids their sale without a prescription (abIn() refuses them).
import { createHash } from 'crypto';
import { getDoc, getDocFields, putDoc, claimDoc, readDocs, delDocs, putImage, delImages, isSupabase } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { authProfileLite, pubId, clean, dtOf } from './_dirlib.js';
import { phoneAny } from './_phone.js';
import { googleAdmins, isGoogleAdmin } from './_adminGoogle.js';
import { later, notifyProfile } from './_activity.js';
import { BAN, own, phMark, readBans, isBanned, withHistory } from './_orders.js';
import { DRUGS } from '../src/data/diseases.js';

const PRE = 'medord/'; const SHOP = 'med-shop.json';
const MAX_OPEN = 3; const STATES = ['new', 'ok', 'done', 'no'];
const bn = (n) => Number(n).toLocaleString('bn-BD');
const byNew = (a, b) => b.t - a.t;
// birds a package is for; the farmer picks the bird first. = MEDB in app-src/medshop.js and BIRD in MedAdminPanel.jsx
const BIRDS = { broiler: 'ব্রয়লার', layer: 'লেয়ার', color: 'কালার', sonali: 'সোনালী', cock: 'কক', desi: 'দেশি', fayoumi: 'ফাওমি' };
// only broiler for now (owner, 2 Jan 2027); packages of the other birds stay stored, unseen. = MED_OPEN in app-src/medshop.js and OPEN in MedAdminPanel.jsx
const OPEN = ['broiler'];
const isOpen = (x) => x.b.some((y) => OPEN.includes(y));
// every medicine has its own price (owner, 2 Jan 2027). Packs are not opened: k = whole packs for n birds, the same sums as medK() / medP() in app-src/medshop.js
const packs = (x, n) => x.l.map((y) => ({ n: y.n, k: Math.ceil(n / y.c), p: y.p }));
const priceOf = (x, n) => packs(x, n).reduce((a, y) => a + y.k * y.p, 0);
const MAX_N = 100000;
// every bird has packages of its own, with the days of its own life (owner, 2 Jan 2027). Names and order of the first six are his. Days: BIRD_TYPES in src/utils/farmCalc.js
// (sale day, first egg); কক like সোনালী. Drafts until the admin saves his own list: no prices, so nothing of this is public
const KINDS = ['start', 'batch', 'fcr', 'gut', 'winter', 'shed', 'egg'];
const LISTS = {
  start: ['গ্লুকোজ', 'ইলেকট্রোলাইট', 'ভিটামিন সি', 'মাল্টিভিটামিন', 'জীবাণুনাশক'],
  batch: ['মাল্টিভিটামিন', 'লিভার টনিক', 'প্রোবায়োটিক', 'পানি পরিষ্কারের উপকরণ'],
  fcr: ['অ্যামাইনো অ্যাসিড', 'এনজাইম', 'মাল্টিভিটামিন', 'মিনারেল'],
  gut: ['প্রোবায়োটিক', 'প্রিবায়োটিক', 'এনজাইম', 'অ্যাসিডিফায়ার'],
  winter: ['ভিটামিন এ, ডি৩, ই', 'ভিটামিন সি', 'জীবাণুনাশক'],
  shed: ['ডিটারজেন্ট', 'জীবাণুনাশক', 'ফুটবাথের জীবাণুনাশক', 'চুন'],
  egg: ['ক্যালসিয়াম', 'ভিটামিন ডি৩', 'মাল্টিভিটামিন'],
};
const SAME = { start: 'বাচ্চা আসার প্যাকেজ (১–৭ দিন)', gut: 'হজম ও গাট কেয়ার প্যাকেজ', winter: 'শীতের ঠান্ডা সাপোর্ট প্যাকেজ', shed: 'শেড পরিষ্কার ও জীবাণুনাশক প্যাকেজ' };
const meat = (b, f) => ({ batch: `পুরো ব্যাচের প্যাকেজ (${b} দিন)`, fcr: `ওজন বৃদ্ধি ও FCR প্যাকেজ (${f} দিন)` });
const hens = (b, f, e) => ({ batch: `ডিমে আসার আগ পর্যন্ত প্যাকেজ (${b} দিন)`, fcr: `বাড়ন্ত মুরগির ওজন প্যাকেজ (${f} দিন)`, egg: `ডিম ও খোসার প্যাকেজ (${e} দিন থেকে)` });
const NAMES = {
  broiler: meat('১–৩৫', '১৫–৩০'), layer: hens('১–১৪০', '৪২–১২০', '১৪০'), color: meat('১–৫০', '২০–৪৫'), sonali: meat('১–৬৫', '৩০–৬০'),
  cock: meat('১–৬৫', '৩০–৬০'), desi: meat('১–৯০', '৪৫–৮৫'), fayoumi: hens('১–১৬০', '৪২–১৪০', '১৬০'),
};
const nameFor = (k, b) => NAMES[b][k] || SAME[k];
const DRAFT = Object.keys(BIRDS).flatMap((b) => KINDS.filter((k) => nameFor(k, b)).map((k) => ({ id: `k-${k}${b}`, n: nameFor(k, b), w: '', b: [b], l: LISTS[k] })));
// a list saved earlier the same day (v below 3: one package for several birds) is split into one per bird. Prices, contents and names he typed himself stay; what he had removed stays removed
const WAS = { start: ['বাচ্চা আসার প্যাকেজ', SAME.start], batch: ['পুরো ব্যাচের সাপোর্ট প্যাকেজ', NAMES.broiler.batch], fcr: [NAMES.broiler.fcr], gut: [SAME.gut], winter: ['শীতের প্যাকেজ', SAME.winter], shed: ['শেড পরিষ্কারের প্যাকেজ', SAME.shed], egg: ['লেয়ারের প্যাকেজ'] };
const WAS_W = ['০ থেকে ৭ দিনের বাচ্চার জন্য', 'বাচ্চা থেকে বিক্রি পর্যন্ত', 'শীতের সময়ের জন্য', 'দুই ব্যাচের মাঝখানে', 'ডিম পাড়া মুরগির জন্য'];
// before v 5 the contents were plain names and the price stood on the whole package (sizes `s`, later `r` for 1,000 birds and `m`): the names stay, the prices are typed again per medicine
const each = ({ s, r, m, ...x }) => ({ ...x, l: x.l.map((y) => (typeof y === 'string' ? { n: y, p: 0, c: 0 } : y)) });
const split = (items, v) => {
  const old = (k) => items.find((x) => x.id === (k === 'egg' ? 'k-layer' : `k-${k}`));
  const l = DRAFT.flatMap((d) => {
    const b = d.b[0]; const k = d.id.slice(2, -b.length); const x = old(k);
    if (!x) return v ? [] : ['fcr', 'gut'].includes(k) ? [d] : []; // the first list had no weight and gut package yet
    if (k === 'egg' ? b === 'layer' && x.b?.length && !x.b.includes(b) : x.b?.length && !x.b.includes(b)) return [];
    return [{ ...d, n: WAS[k].includes(x.n) ? d.n : x.n, w: WAS_W.includes(x.w) ? '' : x.w || '', l: x.l }];
  });
  const std = [...KINDS.map((k) => `k-${k}`), 'k-layer'];
  return [...l, ...items.filter((x) => !std.includes(x.id)).map((x) => (x.b?.length ? x : { ...x, b: Object.keys(BIRDS) }))];
};
// one list of medicines (owner, 2 Jan 2027): a package only points to them, so a price, a picture or "not available" counts everywhere.
// Before v 6 name and price stood inside each package; the names of the offered bird's packages become the first list, other birds' names stay as they are
const KIND_KEYS = ['vit', 'liver', 'kidney', 'gut', 'elec', 'dis', 'other']; // = MEDK in app-src/medshop.js and KINDS in MedListEditor.jsx
const label = (d) => d.n + (d.u ? ` ${d.u}` : '');
const link = (items) => {
  const meds = [];
  for (const x of items.filter(isOpen)) for (const y of x.l) if (!meds.some((d) => d.n === y.n)) meds.push({ id: `d-${createHash('sha1').update(y.n).digest('hex').slice(0, 8)}`, n: y.n, u: '', co: '', k: 'other', w: '', p: items.flatMap((z) => z.l).find((z) => z.n === y.n && z.p)?.p || 0, img: '', off: 0 });
  return { meds, items: items.map((x) => ({ ...x, l: x.l.map((y) => ({ m: meds.find((d) => d.n === y.n)?.id || '', n: y.n, c: y.c })) })) };
};
/** What a phone gets: packages with the names and prices filled in; all = also what has no price yet (admin phones). */
const view = (s, all) => {
  const items = s.items.filter(isOpen).map((x) => { const l = x.l.map((y) => { const d = s.meds.find((z) => z.id === y.m); return { n: d ? label(d) : y.n, p: d?.p || 0, c: y.c, ...(d?.off ? { off: 1 } : {}) }; }); return { ...x, l, ...(l.some((y) => y.off) ? { off: 1 } : {}) }; });
  return { on: s.on, items: all ? items : priced(items), meds: all ? s.meds : s.meds.filter((d) => d.p > 0 && !abMed(d)) };
};
const readShop = async () => { const d = await getDoc(SHOP);
  if (!d || !Array.isArray(d.items)) return { on: false, ...link(DRAFT.map(each)) };
  return d.v >= 6 ? { on: !!d.on, meds: d.meds, items: d.items } : { on: !!d.on, ...link((d.v >= 3 ? d.items : split(d.items, d.v)).map(each)) };
};
const priced = (items) => items.filter((x) => x.l.length && x.l.every((y) => y.p > 0 && y.c > 0) && !abIn(x));

const norm = (s) => String(s).normalize('NFC').toLowerCase();
const AB = [...Object.values(DRUGS).filter((d) => d.ab).flatMap((d) => [...d.n.split(' + '), ...d.b.map((b) => b.replace(/\(.*/, '').trim())]),
  'অ্যান্টিবায়োটিক', 'এন্টিবায়োটিক', 'antibiotic', 'কলিস্টিন', 'colistin', 'অ্যাজিথ্রো', 'এজিথ্রো', 'azithro', 'সিপ্রো', 'cipro', 'এনরো', 'enro', 'ফসফোমাইসিন', 'fosfomycin', 'জেন্টামাইসিন', 'gentamicin', 'অক্সিটেট্রা', 'oxytetra', 'টেট্রাসাইক্লিন', 'tetracycline', 'doxycycline', 'amoxicillin', 'tylosin', 'tiamulin', 'tilmicosin', 'florfenicol', 'neomycin', 'lincomycin', 'erythromycin', 'levofloxacin', 'লেভোফ্লক্সাসিন',
  'flox', 'ফ্লক্স', 'mycin', 'মাইসিন', 'সাইক্লিন', 'cycline', 'সিলিন', 'cillin', 'সালফাড', 'সালফাক', 'sulphad', 'sulfad', 'sulphac', 'sulfac', 'sulpha-', 'renamox', 'রেনামক্স', 'renamycin', 'রেনামাইসিন', 'enrocin', 'এনরোসিন', 'renaflor', 'রেনাফ্লোর',
  'gentaren', 'জেন্টারেন', 'neoren', 'নিওরেন', 'lincoren', 'লিনকোরেন', 'renagard', 'রেনাগার্ড', 'mycostop', 'মাইকোস্টপ', 'tilmisin', 'টিলমিসিন', 'renatrim', 'রেনাট্রিম', 'micronid', 'মাইক্রোনিড', 'sultrik', 'সালট্রিক', 'renaquine', 'রেনাকুইন', 'doxivet', 'ডক্সিভেট'].map(norm);
// spelled in another way, or with spaces and signs between the letters: compared once more with the letters only
const bare = (s) => norm(s).replace(/[^\p{L}\p{M}]/gu, '');
const AB2 = [...AB.filter((w) => !w.endsWith('-')).map(bare), 'amox', 'namox', 'মক্স', 'মোক্স', 'মকস', 'মোকস', 'এমক্সি', 'অ্যামক্সি'];
const isAb = (n) => { const t = norm(n || ''); const u = bare(n || ''); return AB.some((w) => w.length > 3 && t.includes(w)) || AB2.some((w) => w.length > 3 && u.includes(w)); };
/** The name that holds an antibiotic, or undefined. */
const abIn = (x) => [...x.l.map((y) => y.n), x.n, x.w].find(isAb);
const abMed = (d) => [d.n, d.u, d.w].some(isAb);

const idOf = (path) => path.slice(PRE.length, -5).replace('/o-', '-');
const pathOf = (id) => { const m = /^([a-f0-9]{16})-([a-f0-9]{16})$/.exec(String(id || '')); return m ? `${PRE}${m[1]}/o-${m[2]}.json` : ''; };
const row = (r) => { const { b, items, sum, dl, n, ph, dt, ad, note, st, t } = r.data; return { id: idOf(r.path), b: b || '', items, sum, dl: dl || 0, n, ph, dt, ad, note, st, t }; };
const mineOf = async (gid) => (await readDocs(`${PRE}${own(gid)}/`, 100)).filter((r) => r.data).map(row).sort(byNew);
const lines = ({ b, items }) => (BIRDS[b] ? `${BIRDS[b]}: ` : '') + items.map((x) => (x.c ? `${x.n} (${bn(x.c)} মুরগি)${x.k > 1 ? ` x ${bn(x.k)}` : ''}` : `${x.n} ${bn(x.k)}টি`)).join(', ');

// delivery charge (owner, 2 Jan 2027), by the district of the order: = medDl() in app-src/medshop.js. Kept on the order as `dl`; `sum` stays the medicines alone; orders from before have none
const charge = (dt) => (dt === 'ঢাকা' ? 65 : 135);
const due = (o) => o.sum + (o.dl || 0);

async function tellAdmin(o, added) { // added = the new total when more came into a waiting order (o.items = only what is new)
  const body = `${o.n} (${o.dt}): ${lines(o)}, ${added ? 'এখন মোট ' : ''}৳${bn(due(o))}${o.dl ? ` (ডেলিভারি ৳${bn(o.dl)} সহ)` : ''}`; const title = added ? '💊 অর্ডারে আরও ওষুধ যোগ হয়েছে' : '💊 নতুন মেডিসিন অর্ডার';
  const jobs = (await googleAdmins().catch(() => [])).map((a) => notifyProfile(pubId(a.id), { title, body, id: 'medorder', open: 'admmed' }));
  const token = process.env.TELEGRAM_BOT_TOKEN; const chat = process.env.TELEGRAM_ADMIN_CHAT_ID; // the owner's own chat, never the public channel
  if (token && chat) jobs.push(fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text: `${title}\n${body}\n📞 ${o.ph}\n📍 ${o.ad}, ${o.dt}`, disable_web_page_preview: true }), signal: AbortSignal.timeout(8000) }));
  await Promise.allSettled(jobs);
}

async function create(req, res, b) {
  const bad = (error, code = 400, more = {}) => res.status(code).json({ success: false, error, ...more });
  if (!/^[a-f0-9]{16}$/.test(b.cid || '')) return bad('আবার চেষ্টা করুন');
  const [pf, age, bans, shop, mine, adm] = await Promise.all([authProfileLite(b.gid, b.gauth), getDocFields(`pf/${b.gid}.json`, ['c']), readBans(), readShop(), mineOf(b.gid), isGoogleAdmin(b.gid)]);
  const path = `${PRE}${own(b.gid)}/o-${b.cid}.json`;
  if (mine.some((x) => x.id === idOf(path))) return res.status(200).json({ success: true, items: mine }); // the same order sent again
  const open = view(shop);
  if (!shop.on && !adm) return bad('এখন মেডিসিন অর্ডার নেওয়া হচ্ছে না', 409);
  const want = Array.isArray(b.items) ? b.items : []; const ones = Array.isArray(b.meds) ? b.meds : [];
  if (want.length + ones.length < 1 || want.length > 12 || ones.length > 40 || [want, ones].some((l) => new Set(l.map((x) => x?.id)).size !== l.length)) return bad('কোন ওষুধ নেবেন তা বেছে নিন');
  if (want.length && !OPEN.includes(b.b)) return bad('কোন মুরগির জন্য তা বেছে নিন');
  const n = Number(b.n); if (want.length && (!Number.isInteger(n) || n < 1 || n > MAX_N)) return bad('কয়টা মুরগি তা ঠিক করে লিখুন');
  if (ones.some((x) => !Number.isInteger(x?.k) || x.k < 1 || x.k > 99)) return bad('কোন ওষুধ কয়টা নেবেন তা ঠিক করে দিন');
  // packages: c = birds, p = the price for them, l = what is in it with the number of packs; single medicines: c 0, p = price of one, k = how many (k above 1 on a package only in old orders)
  const found = want.map((x) => open.items.find((y) => y.id === x?.id && y.b.includes(b.b) && !y.off));
  const one = ones.map((x) => open.meds.find((d) => d.id === x.id && !d.off));
  const fresh = { code: 'SHOP', shop: open };
  if ([...found, ...one].some((x) => !x)) return bad('তালিকা বদলেছে, কোনো ওষুধ এখন নেই। দেখে আবার অর্ডার দিন।', 409, fresh);
  const items = [...found.map((x) => ({ id: x.id, n: x.n, c: n, p: priceOf(x, n), k: 1, l: packs(x, n) })), ...one.map((d, i) => ({ id: d.id, n: label(d), c: 0, p: d.p, k: ones[i].k }))];
  const sum = items.reduce((a, x) => a + x.p * x.k, 0);
  if (sum !== Number(b.sum)) return bad('দাম বদলেছে। নতুন দাম দেখে আবার অর্ডার দিন।', 409, fresh);
  if (b.add) { // more medicines into the order that is still waiting: no address again, no second order
    const to = pathOf(b.add); const o = to && String(b.add).startsWith(own(b.gid)) ? await getDoc(to) : null;
    if (o?.more?.includes(b.cid)) return res.status(200).json({ success: true, items: mine }); // sent again
    if (isBanned(bans, own(b.gid), o?.ph || '', mine.some((x) => x.st === 'done'))) return bad('আপনার অর্ডার নেওয়া যাচ্ছে না। দরকার হলে 01790220686 নম্বরে ফোন করুন।', 403);
    if (!o || o.st !== 'new') return bad('আগের অর্ডারটি আর অপেক্ষায় নেই। দেখে আবার অর্ডার দিন।', 409, { code: 'GONE', items: mine });
    const all = o.items.map((x) => ({ ...x }));
    for (const x of items) { const was = all.find((y) => y.id === x.id && y.c === x.c && y.p === x.p && y.k + x.k <= 99); if (was) was.k += x.k; else all.push(x); }
    if (all.length > 60) return bad('এক অর্ডারে সর্বোচ্চ ৬০ রকম ওষুধ রাখা যায়');
    const next = { ...o, b: o.b || (want.length ? b.b : ''), items: all, sum: o.sum + sum, note: clean([o.note, clean(b.note, 300)].filter(Boolean).join(' · '), 600), more: [...(o.more || []), b.cid].slice(-30), u: Date.now() };
    await putDoc(to, next);
    await later(req, () => tellAdmin({ ...next, items }, next.sum));
    return res.status(200).json({ success: true, items: mine.map((x) => (x.id === b.add ? row({ path: to, data: next }) : x)) });
  }
  const ph = phoneAny(b.ph); if (!ph) return bad('সঠিক মোবাইল নম্বর দিন');
  const dt = dtOf(b.dt); if (!dt) return bad('জেলা বেছে নিন');
  const ad = clean(b.ad, 100); if (ad.length < 2) return bad('এলাকা বা ঠিকানা লিখুন');
  const dl = charge(dt); if (Number(b.dl) !== dl) return bad(`এই ঠিকানায় ডেলিভারি চার্জ ৳${bn(dl)}। অ্যাপটি পুরো বন্ধ করে আবার খুলে অর্ডার দিন।`, 409); // a page from before the charge: he must see it first
  const served = mine.some((x) => x.st === 'done');
  if (isBanned(bans, own(b.gid), ph, served)) return bad('আপনার অর্ডার নেওয়া যাচ্ছে না। দরকার হলে 01790220686 নম্বরে ফোন করুন।', 403);
  const going = mine.filter((x) => x.st === 'new' || x.st === 'ok').length; // the same rule as for chicks: one until the first delivery
  if (!served && going) return bad('আপনার একটি মেডিসিন অর্ডার চলছে। প্রথম ডেলিভারি নেওয়ার পর একসাথে কয়েকটি অর্ডার দিতে পারবেন।', 429);
  if (going >= MAX_OPEN) return bad(`একসাথে সর্বোচ্চ ${bn(MAX_OPEN)}টি অর্ডার রাখা যায়। আগের একটি শেষ হলে আবার দিন।`, 429);
  const now = Date.now();
  const o = { b: want.length ? b.b : '', items, sum, dl, n: clean(pf.n, 40) || 'নাম নেই', ph, dt, ad, note: clean(b.note, 300), st: 'new', t: now, u: now, pc: Number(age?.c) || 0 };
  if (await claimDoc(path, o)) { mine.unshift(row({ path, data: o })); await later(req, () => tellAdmin(o)); }
  return res.status(200).json({ success: true, items: mine });
}

async function adminList() {
  const [rows, bans, shop] = await Promise.all([readDocs(PRE, 2000), readBans(), readShop()]);
  const list = rows.filter((r) => r.data).map((r) => ({ ...row(r), pc: Number(r.data.pc) || 0 }));
  return { success: true, enabled: true, shop, items: withHistory(list, bans, (o) => o.sum).sort(byNew), bans: bans.map(({ i, n, e, t }) => ({ i, n, e, t })) };
}

/** The admin's medicines, checked. Returns { meds } or { error }. */
function readMeds(raw) {
  if (!Array.isArray(raw) || raw.length > 150) return { error: 'সর্বোচ্চ ১৫০টি ওষুধ রাখা যায়' };
  const meds = [];
  for (const r of raw) {
    const d = { id: /^d-[a-z0-9]{6,12}$/.test(r?.id || '') ? r.id : '', n: clean(r?.n, 50), u: clean(r?.u, 20), co: clean(r?.co, 40), k: KIND_KEYS.includes(r?.k) ? r.k : 'other', w: clean(r?.w, 200), p: Math.round(Number(r?.p)) || 0, img: MED_IMG.test(r?.img || '') ? r.img : '', off: r?.off ? 1 : 0 };
    if (!d.id || meds.some((y) => y.id === d.id)) return { error: 'আবার চেষ্টা করুন' };
    if (d.n.length < 2) return { error: 'ওষুধের তালিকা: নাম লিখুন' };
    if (meds.some((y) => label(y) === label(d))) return { error: `ওষুধের তালিকা: "${label(d)}" দুবার আছে` };
    if (d.p < 0 || d.p > 100000) return { error: `${label(d)}: দাম ঠিক করে লিখুন` };
    if (abMed(d)) return { error: `"${label(d)}" অ্যান্টিবায়োটিক। প্রেসক্রিপশন ছাড়া এটা বিক্রি আইনে নিষেধ, তাই তালিকায় রাখা যাবে না।` };
    meds.push(d);
  }
  return { meds };
}

// pictures: one file each, shrunk by the admin's browser; only our own addresses are kept
const MED_IMG = /^https?:\/\/[^\s"'<>]+\/med\/[\w.-]+$/;
const IMG_TYPE = { 'image/jpeg': 'jpg', 'image/webp': 'webp' };
async function addImage(b) {
  const m = /^data:(image\/(?:jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(b.image || '')); const buf = m && Buffer.from(m[2], 'base64');
  const real = buf && (m[1] === 'image/jpeg' ? buf[0] === 0xff && buf[1] === 0xd8 : buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP');
  if (!real || buf.length > 450000) return { error: 'ছবিটি নেওয়া যায়নি, অন্য ছবি দিন' };
  const img = await putImage(`med/m.${IMG_TYPE[m[1]]}`, buf, m[1], 'gallery');
  const s = await readShop(); const d = s.meds.find((x) => x.id === b.id); // a medicine that is already in the saved list gets its picture at once, without "save"
  if (d) { const was = d.img; await putDoc(SHOP, { v: 6, ...s, meds: s.meds.map((x) => (x === d ? { ...x, img } : x)), t: Date.now() }); if (was) await delImages([was]).catch(() => {}); return { img, saved: true }; }
  if (MED_IMG.test(b.old || '') && !s.meds.some((d) => d.img === b.old)) await delImages([b.old]).catch(() => {}); // replaced before it was ever saved
  return { img };
}

/** The admin's packages, checked. Returns { items } or { error }. */
function readList(raw, meds) {
  if (!Array.isArray(raw) || raw.length > 90) return { error: 'সর্বোচ্চ ৯০টি প্যাকেজ রাখা যায়' };
  const items = [];
  for (const r of raw) {
    const x = { id: /^k-[a-z0-9]{3,16}$/.test(r?.id || '') ? r.id : '', n: clean(r?.n, 60), w: clean(r?.w, 60), b: Object.keys(BIRDS).filter((y) => Array.isArray(r?.b) && r.b.includes(y)), l: (Array.isArray(r?.l) ? r.l : []).slice(0, 15).map((y) => { const d = meds.find((z) => z.id === y?.m); return { m: d ? d.id : '', n: d ? label(d) : y?.m ? '' : clean(y?.n, 60), c: Math.round(Number(y?.c)) || 0 }; }).filter((y) => y.n) };
    if (!x.id || items.some((y) => y.id === x.id)) return { error: 'আবার চেষ্টা করুন' };
    if (x.n.length < 3) return { error: 'প্যাকেজের নাম লিখুন' };
    if (!x.b.length) return { error: `${x.n}: কোন কোন মুরগির জন্য তা বেছে নিন` };
    const at = `${x.b.map((y) => BIRDS[y]).join(', ')}, ${x.n}`; // the same name stands under several birds
    if (!x.l.length) return { error: `${at}: ভেতরে কী কী আছে লিখুন` };
    const odd = x.l.find((y) => y.c < 0 || y.c > 100000); if (odd) return { error: `${at}, ${odd.n}: ১টায় কত মুরগি তা ঠিক করে লিখুন` };
    const ab = isOpen(x) && abIn(x); if (ab) return { error: `${at}: "${ab}" অ্যান্টিবায়োটিক। প্রেসক্রিপশন ছাড়া এটা বিক্রি আইনে নিষেধ, তাই প্যাকেজে রাখা যাবে না।` };
    items.push(x);
  }
  return { items };
}

export async function medHandler(req, res) {
  noStore(res);
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, on: false, items: [] });
  const b = req.method === 'POST' ? parseBody(req) || {} : {};
  if (req.query?.admin) {
    if (!(await requireAdmin(req, res))) return undefined;
    if (req.method === 'POST' && b.action === 'shop') {
      const g = readMeds(b.meds); const r = g.error ? g : readList(b.items, g.meds); if (r.error) return res.status(400).json({ success: false, error: r.error });
      const next = { on: !!b.on, meds: g.meds, items: r.items }; const open = view(next);
      if (b.on && !open.items.length && !open.meds.length) return res.status(400).json({ success: false, error: 'আগে অন্তত একটা ওষুধের দাম বসান' });
      const gone = (await readShop()).meds.map((d) => d.img).filter((u) => u && !g.meds.some((d) => d.img === u));
      await putDoc(SHOP, { v: 6, ...next, t: Date.now() });
      if (gone.length) await delImages(gone).catch((err) => console.error('medicine pictures delete failed', err));
    } else if (req.method === 'POST' && b.action === 'img') {
      const r = await addImage(b); return res.status(r.error ? 400 : 200).json({ success: !r.error, ...r });
    } else if (req.method === 'POST' && b.action === 'unban') {
      await putDoc(BAN, { list: (await readBans()).filter((x) => x.i !== b.b) });
    } else if (req.method === 'POST') {
      const path = pathOf(b.id); const o = path ? await getDoc(path) : null;
      if (!o) return res.status(404).json({ success: false, error: 'অর্ডারটি পাওয়া যায়নি' });
      if (b.action === 'ban') { // one list for chicks and medicine
        const i = b.id.slice(0, 16);
        await putDoc(BAN, { list: [{ i, p: phMark(o.ph), n: o.n, e: o.ph.slice(-2), t: Date.now() }, ...(await readBans()).filter((x) => x.i !== i)].slice(0, 500) });
        for (const r of [...await readDocs(`${PRE}${i}/`, 100), ...await readDocs(`chickord/${i}/`, 100)]) if (r.data?.st === 'new') await putDoc(r.path, { ...r.data, st: 'no', u: Date.now() });
      } else if (b.action === 'del') await delDocs([path]);
      else if (b.action === 'st' && STATES.includes(b.st)) {
        if (o.st !== b.st) {
          await putDoc(path, { ...o, st: b.st, u: Date.now() });
          const t = { ok: '✅ আপনার মেডিসিন অর্ডার নিশ্চিত হয়েছে', no: 'আপনার মেডিসিন অর্ডার বাতিল হয়েছে' }[b.st];
          if (t) await later(req, () => notifyProfile(`p-${b.id.slice(0, 16)}`, { title: t, body: lines(o), id: 'medorder', open: 'medo' }));
        }
      } else return res.status(400).json({ success: false, error: 'unknown action' });
    } else if (req.method !== 'GET') return res.status(405).json({ success: false, error: 'Method not allowed' });
    return res.status(200).json(await adminList());
  }
  if (req.method === 'GET') {
    const s = view(await readShop());
    res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
    return res.status(200).json({ success: true, on: s.on, items: s.on ? s.items : [], meds: s.on ? s.meds : [] });
  }
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
  if (!(await authProfileLite(b.gid, b.gauth))) return res.status(401).json({ success: false, code: 'LOGIN', error: 'আগে প্রোফাইলে লগইন করুন' });
  if (b.action === 'new') return create(req, res, b);
  if (b.action === 'cancel') {
    const path = pathOf(b.id); const o = path && b.id.startsWith(own(b.gid)) ? await getDoc(path) : null;
    if (!o) return res.status(404).json({ success: false, error: 'অর্ডারটি পাওয়া যায়নি' });
    if (o.st === 'ok' || o.st === 'done') return res.status(409).json({ success: false, error: 'অর্ডার নিশ্চিত হয়ে গেছে। বাতিল করতে ফোন করুন।' });
    if (o.st === 'new') await putDoc(path, { ...o, st: 'no', u: Date.now() });
  } else if (b.action !== 'mine') return res.status(400).json({ success: false, error: 'unknown action' });
  const shop = (await isGoogleAdmin(b.gid)) ? view(await readShop(), true) : null;
  return res.status(200).json({ success: true, enabled: true, items: await mineOf(b.gid), ...(shop ? { shop } : {}) });
}

/** The account was deleted: its orders go too. Never throws. */
export async function dropMed(profileId) {
  try { const l = await readDocs(`${PRE}${own(profileId)}/`, 500); if (l.length) await delDocs(l.map((r) => r.path)); } catch (err) { console.error('medicine orders delete failed', err); }
}
/** Daily: orders older than 180 days. Never throws. */
export async function purgeMed() {
  if (!isSupabase()) return;
  try { const end = Date.now() - 180 * 86400e3; const l = (await readDocs(PRE, 5000)).filter((r) => r.data?.t < end).slice(0, 200); if (l.length) await delDocs(l.map((r) => r.path)); } catch (err) { console.error('medicine orders clean-up failed', err); }
}
