// Likes and comments under the admin's rate pictures (owner, 25 Dec 2026) and under the books (27 Dec 2026; ids b-…, kept as long as the book).
// Supabase only (small rows, Vercel Blob is never used,
// so no budget kind). Reached as /api/rate-submissions?pc=1.
//   GET  (public) &ids=<picture ids, max 4>  -> { pics: { <id>: { lk, vw, items:[{id,t,name,text,who,pt}] } } } (edge cached 15 s)
//   POST (public) {pic, name, text, dev, website, gid?, gauth?} -> one comment
//                 {action:'views', pics:[max 10 ad ids], dev} (sale ads: several at once, one request)  {action:'int', pic, v:1|0, dev, gid, gauth} ("আগ্রহী", ads only, login needed)
//                 {action:'myint', dev, gid, gauth} -> the ads I am interested in + who wants my number   {action:'myph', pic, ok:1|0, ph, dev, gid, gauth} -> the answer to that
//                 {action:'like', pic, v:1|0, dev} | {action:'view', pic, dev} | {action:'del'|'report', id, dev}
//   GET  (admin) &admin=1 newest comments with the hidden marks    DELETE (admin) {ids:[...]}
// One like = one row (piccom/l-<pic>-<device mark>.json), so two people liking at once never overwrite each other.
// One view = one row per phone and picture (piccom/v-<pic>-<device mark>.json), so opening it again never counts twice.
// "আগ্রহী" on an ad (owner, 30 Dec 2026) = one row per PROFILE, piccom/i-<ad>-<16 letters of the public id>.json {t,name,pt,pid,dt,ask,ph,no}, plus a pointer piccom/u-<16>-<ad>.json
// so that a person's own list is one read. Public = only the number of people. The seller (who holds the ad's key, market.js) sees the names and may ask for the number (`ask`);
// the number (`ph`) is there only after that person said yes, and only the seller gets it.
// A ban on the community board (community-ban.json) also counts here. Rows go when the picture is deleted, or after 30 days.
import { createHash, randomBytes } from 'node:crypto';
import { authProfileLite, pubId } from './_dirlib.js';
import { phoneAny } from './_phone.js';
import { tagOf } from './_adminGoogle.js';
import { getDoc, putDoc, delDocs, listDocs, countDocs, readDocs, readDocsRange, delDocsBefore, isSupabase } from './_store.js';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { devHash } from './_push.js';
import { later, notifyProfile } from './_activity.js';
import { OWN_BOOKS } from './_ownBooks.js';

const PREFIX = 'piccom/';
const KEEP_DAYS = 30;
const PIC = '(?:[gbq]|ml)-[a-z0-9]{6,12}-[a-f0-9]{6}'; // g- = rate picture, b- = book, q- = question of the day (quizPic), ml- = sale / buy ad
const ownBook = (id) => OWN_BOOKS.some((b) => b.id === id); // built into the app: no entry in the admin's list needed
/** The like / comment id of a question of the day (api/_quiz.js): q + time36 + 4 hex -> q-<time36>-<hex>00. The app makes the same one (quiz.js). */
export const quizPic = (id) => `q-${String(id).slice(1, -4)}-${String(id).slice(-4)}00`;
const PIC_RE = new RegExp(`^${PIC}$`);
const ID_RE = new RegExp(`^c-(${PIC})-(\\d{13})-[a-f0-9]{6}$`);
const RESERVED_NAME = /admin|moderator|fosholnexa|ফসলনেক্সা|অ্যাডমিন|এডমিন|এ্যাডমিন|অ্যাডমীন|মডারেটর/i;
const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|xyz|info|bd|me|top|click|link)\b)/i;
const MAX_TEXT = 300;

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max) : '');
// the same network mark as the community board, so one ban list works for both
const ipHash = (s) => createHash('sha256').update(`fn-community:${s}`).digest('hex').slice(0, 8);
const ipOf = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();
const idOf = (path) => path.slice(PREFIX.length).replace(/\.json$/, '');
const keyOf = (id) => `${PREFIX}${id}.json`;
const partsOf = (id) => { const m = ID_RE.exec(id); return m ? { pic: m[1], t: Number(m[2]) } : null; };
const hidden = (d) => Object.keys(d.rep || {}).length >= 3;
const rowsOk = (rows) => rows.filter((r) => typeof r.data?.text === 'string' && partsOf(idOf(r.path)));
const pub = (r) => { const id = idOf(r.path); return { id, t: partsOf(id).t, name: r.data.name, text: r.data.text, who: r.data.dev || '', pt: r.data.pt || '', ...(r.data.pid ? { pid: r.data.pid } : {}) }; };

let banCache = { at: 0, devs: [], ips: [] };
async function banned(dev, ip) {
  if (Date.now() - banCache.at > 30000) {
    const d = (await getDoc('community-ban.json')) || {};
    banCache = { at: Date.now(), devs: Array.isArray(d.devs) ? d.devs : [], ips: Array.isArray(d.ips) ? d.ips : [] };
  }
  return banCache.devs.includes(dev) || banCache.ips.includes(ip);
}
const hits = new Map();
const tooMany = (k, max = 20) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 60000); a.push(now); if (hits.size > 3000) hits.clear(); hits.set(k, a); return a.length > max; };

const KINDS = ['c', 'l', 'v', 'i'];
const told = new Set(); // interest already told to the seller by this instance: tapping on and off never tells him twice
const pidKey = (pid) => String(pid || '').replace(/^p-/, '');
const intKey = (pic, pid) => `${PREFIX}i-${pic}-${pidKey(pid)}.json`;
const ptrKey = (pic, pid) => `${PREFIX}u-${pidKey(pid)}-${pic}.json`;
/** Who is interested in one ad: paikars first, then newest. Only for its seller (market.js checks the ad's key). */
export async function interestedIn(pic) {
  if (!isSupabase() || !PIC_RE.test(String(pic))) return [];
  const rows = await readDocsRange(`${PREFIX}i-${pic}-`, { limit: 200 });
  return rows.filter((r) => r.data?.pid).map(({ data: d }) => ({ t: Number(d.t) || 0, name: d.name || '', pt: d.pt || '', pid: d.pid, dt: d.dt || '', ask: d.ask ? 1 : 0, ph: d.ph || '', no: d.no ? 1 : 0 }))
    .sort((a, b) => (b.pt === 'paikar') - (a.pt === 'paikar') || b.t - a.t);
}
/** The seller asks one interested person for the number; that person is told once. */
export async function askNumber(req, ad, pid) {
  if (!isSupabase() || !/^p-[a-f0-9]{16}$/.test(String(pid))) return false;
  const row = await getDoc(intKey(ad.id, pid));
  if (!row) return false;
  if (!row.ask) {
    await putDoc(intKey(ad.id, pid), { ...row, ask: Date.now() });
    await later(req, () => notifyProfile(pid, { title: '📞 বিক্রেতা আপনার নম্বর জানতে চান', body: `${ad.sellerName}: নম্বর দিতে চাপ দিন`, id: `ak-${ad.id}`, open: 'ints' }));
  }
  return true;
}
/** The admin deleted a picture: its likes and comments go too. Never throws. */
export async function dropPicture(pic) {
  if (!isSupabase() || !PIC_RE.test(String(pic))) return;
  try {
    const ints = pic[0] === 'm' ? await listDocs(`${PREFIX}i-${pic}-`) : [];
    if (ints.length) await delDocs(ints.map((r) => ptrKey(pic, r.path.split('-').pop().replace('.json', ''))));
    for (const k of KINDS) await delDocs(await listDocs(`${PREFIX}${k}-${pic}-`));
  } catch (err) { console.error('picture comments delete failed', err); }
}
/** Rows of rate pictures older than 30 days, never those of books: the prefix must keep the g- (a picture id starts with its upload time, so ids sort by time). Never throws. */
export async function purgePicComments() {
  if (!isSupabase()) return;
  const cut = (days) => (Date.now() - days * 864e5).toString(36);
  // ads can be renewed for another 30 days, so their rows stay longer (a deleted ad takes them along at once)
  try { for (const k of KINDS) { await delDocsBefore(`${PREFIX}${k}-g-`, `${PREFIX}${k}-g-${cut(KEEP_DAYS)}`); await delDocsBefore(`${PREFIX}${k}-ml-`, `${PREFIX}${k}-ml-${cut(75)}`); await delDocsBefore(`${PREFIX}${k}-q-`, `${PREFIX}${k}-q-${cut(75)}`); } } catch (err) { console.error('picture comments purge failed', err); }
}

export default async function picCommentHandler(req, res) {
  noStore(res);
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, pics: {}, items: [] });
  const bad = (code, error) => res.status(code).json({ success: false, error });
  try {
    if (req.method === 'GET') {
      if (req.query?.admin) {
        if (!(await requireAdmin(req, res))) return;
        const rows = rowsOk(await readDocs(`${PREFIX}c-${{ ads: 'ml-', books: 'b-', pics: 'g-', quiz: 'q-' }[req.query.of] || ''}`, 200));
        return res.status(200).json({ success: true, enabled: true, items: rows.map((r) => ({ ...pub(r), pic: partsOf(idOf(r.path)).pic, dev: r.data.dev, ip: r.data.ip, rp: Object.keys(r.data.rep || {}).length })).sort((a, b) => b.t - a.t) });
      }
      const ids = [...new Set(String(req.query?.ids || '').split(','))].filter((i) => PIC_RE.test(i)).slice(0, 8);
      const pics = {};
      await Promise.all(ids.map(async (pic) => {
        const [lk, vw, it, rows] = await Promise.all([countDocs(`${PREFIX}l-${pic}-`), pic[0] === 'b' || pic[0] === 'q' ? 0 : countDocs(`${PREFIX}v-${pic}-`), pic[0] === 'm' ? countDocs(`${PREFIX}i-${pic}-`) : 0, readDocsRange(`${PREFIX}c-${pic}-`, { limit: 200 })]);
        pics[pic] = { lk, vw, ...(pic[0] === 'm' ? { it } : {}), items: rowsOk(rows).filter((r) => !hidden(r.data)).map(pub) };
      }));
      res.setHeader('Cache-Control', 'public, s-maxage=15, stale-while-revalidate=20');
      return res.status(200).json({ success: true, enabled: true, pics });
    }

    if (req.method === 'POST') {
      const body = parseBody(req) || {};
      if (body.website) return res.status(200).json({ success: true }); // honeypot
      const devRaw = clean(body.dev, 40);
      if (!/^[a-z0-9]{16,40}$/.test(devRaw)) return bad(400, 'অ্যাপটি নতুন করে খুলুন');
      const dev = devHash(devRaw); const ip = ipHash(ipOf(req));
      if (await banned(dev, ip)) return bad(403, 'আপনি এখন এটা করতে পারবেন না');
      if (tooMany(`d${dev}`) || tooMany(`i${ip}`, 200)) return bad(429, 'একটু থামুন, কিছুক্ষণ পরে আবার চেষ্টা করুন');

      if (body.action === 'del' || body.action === 'report') {
        const id = String(body.id || '');
        if (!ID_RE.test(id)) return bad(400, 'পাওয়া যায়নি');
        const row = await getDoc(keyOf(id));
        if (!row) return bad(404, 'কমেন্টটি আর নেই');
        if (body.action === 'del') {
          if (row.dev !== dev) return bad(403, 'শুধু নিজের কমেন্ট মোছা যায়');
          await delDocs([keyOf(id)]);
        } else {
          if (row.dev === dev) return bad(400, 'নিজের কমেন্ট রিপোর্ট করা যায় না');
          await putDoc(keyOf(id), { ...row, rep: { ...(row.rep || {}), [dev]: 1 } });
        }
        return res.status(200).json({ success: true });
      }

      if (body.action === 'views') { // sale ads seen on one screen: one request for all of them
        const want = [...new Set(Array.isArray(body.pics) ? body.pics.map(String) : [])].filter((i) => PIC_RE.test(i) && i[0] === 'm').slice(0, 10);
        const live = want.length ? new Set(((await getDoc('market/listings.json'))?.items || []).filter((i) => i.status === 'live' && i.expiresAt > Date.now()).map((i) => i.id)) : new Set();
        await Promise.all(want.filter((i) => live.has(i)).map((i) => putDoc(`${PREFIX}v-${i}-${dev}.json`, { t: Date.now() })));
        return res.status(200).json({ success: true });
      }

      if (body.action === 'myint') {
        const pf = body.gid && body.gauth ? await authProfileLite(body.gid, body.gauth) : null;
        if (!pf) return bad(401, 'আগে Google দিয়ে লগইন করুন');
        const pid = pubId(body.gid);
        const ptr = (await readDocsRange(`${PREFIX}u-${pidKey(pid)}-`, { limit: 60 })).map((r) => idOf(r.path).slice(`u-${pidKey(pid)}-`.length)).filter((i) => PIC_RE.test(i));
        if (!ptr.length) return res.status(200).json({ success: true, items: [] });
        const store = await getDoc('market/listings.json');
        if (!store) throw new Error('listings not readable');
        const ads = new Map((store.items || []).map((i) => [i.id, i]));
        const lost = ptr.filter((i) => !ads.has(i));
        const keep = ptr.filter((i) => ads.has(i)).slice(-25).reverse(); // newest ads first, at most 25 reads
        const rows = await Promise.all(keep.map((i) => getDoc(intKey(i, pid))));
        if (lost.length) await later(req, () => delDocs(lost.flatMap((i) => [intKey(i, pid), ptrKey(i, pid)])));
        const items = keep.map((i, n) => ({ i, d: rows[n], a: ads.get(i) })).filter((x) => x.d).map(({ i, d, a }) => ({ id: i, t: Number(d.t) || 0, ask: d.ask ? 1 : 0, given: d.ph ? 1 : 0, no: d.no ? 1 : 0, sn: a.sellerName, product: a.product, customName: a.customName || '', kind: a.kind === 'buy' ? 'buy' : 'sell', live: a.status === 'live' && a.expiresAt > Date.now() ? 1 : 0 }));
        return res.status(200).json({ success: true, items });
      }

      const pic = String(body.pic || '');
      const book = pic[0] === 'b';
      const ad = pic[0] === 'm';
      const quiz = pic[0] === 'q';
      const gone = quiz ? 'প্রশ্নটি আর নেই' : book ? 'বইটি আর নেই' : ad ? 'পোস্টটি আর নেই' : 'ছবিটি আর নেই';
      let chick = false;
      let owner = ''; // the seller's public id: he is told about a comment
      if (!PIC_RE.test(pic)) return bad(400, book ? 'বইটি পাওয়া যায়নি' : 'ছবিটি পাওয়া যায়নি');
      const exists = async () => (ad ? ((await getDoc('market/listings.json'))?.items || []).some((i) => { if (i.id !== pic || i.status !== 'live' || !(i.expiresAt > Date.now())) return false; owner = i.pr || i.pi || ''; chick = !!i.cb; return true; }) : false) || ownBook(pic) || (quiz ? ((await getDoc('quiz.json'))?.items || []).map((i) => ({ id: quizPic(i.id) })) : book ? [...((await getDoc('books.json'))?.books || []), ...((await getDoc('paidbooks.json'))?.books || [])] : (await getDoc('gallery/index.json'))?.images || []).some((i) => i.id === pic);

      if (body.action === 'like') {
        const key = `${PREFIX}l-${pic}-${dev}.json`;
        if (Number(body.v) === 1) {
          if (!(await exists())) return bad(404, gone);
          await putDoc(key, { t: Date.now() });
        } else await delDocs([key]);
        return res.status(200).json({ success: true, lk: await countDocs(`${PREFIX}l-${pic}-`), who: dev });
      }
      if (body.action === 'int' || body.action === 'myph') {
        if (!ad) return bad(400, 'অজানা কাজ');
        const [there, pf] = await Promise.all([exists(), body.gid && body.gauth ? authProfileLite(body.gid, body.gauth) : null]);
        if (!pf) return bad(401, 'আগে Google দিয়ে লগইন করুন');
        const pid = pubId(body.gid);
        const key = intKey(pic, pid);
        const row = await getDoc(key);
        if (body.action === 'myph') { // yes / no to the seller's question
          if (!there) return bad(404, gone);
          if (!row?.ask) return bad(400, 'বিক্রেতা এখনো নম্বর চাননি');
          const { ph: _p, no: _n, ...rest } = row;
          const ph = Number(body.ok) === 1 ? phoneAny(body.ph) : '';
          if (Number(body.ok) === 1 && !ph) return bad(400, 'সঠিক মোবাইল নম্বর দিন');
          await putDoc(key, { ...rest, ...(ph ? { ph } : { no: 1 }) });
          if (owner && ph && row.ph !== ph) await later(req, () => notifyProfile(owner, { title: '📞 নম্বর পাওয়া গেছে', body: `${row.name || 'আগ্রহী একজন'} তার নম্বর দিয়েছেন, এখন ফোন করতে পারেন`, id: `ph-${pic}`, open: 'myads' }));
          return res.status(200).json({ success: true });
        }
        if (Number(body.v) === 1) {
          if (!there) return bad(404, gone);
          if (owner && pid === owner) return bad(400, 'এটা আপনার নিজের পোস্ট');
          if (!row) {
            const pt = await tagOf(body.gid, pf.k);
            const name = clean(pf.n, 30);
            await putDoc(key, { t: Date.now(), name, dt: clean(pf.dt, 60), ...(pt ? { pt } : {}), pid });
            await putDoc(ptrKey(pic, pid), { t: Date.now() });
            const mark = `${pic}|${pid}`;
            if (owner && !told.has(mark)) {
              if (told.size > 5000) told.clear();
              told.add(mark);
              const who = pt === 'paikar' ? 'একজন পাইকার' : pt === 'dealer' ? 'একজন ডিলার' : 'একজন';
              await later(req, () => notifyProfile(owner, { title: `${chick ? '🐥 আপনার বাচ্চার পোস্টে' : '🛒 আপনার বিজ্ঞাপনে'} ${who} আগ্রহী`, body: `${[name, clean(pf.dt, 60)].filter(Boolean).join(', ')}। নম্বর চাইতে চাপ দিন`, id: `ai-${pic}`, open: 'myads' }));
            }
          }
        } else await delDocs([key, ptrKey(pic, pid)]);
        return res.status(200).json({ success: true, it: await countDocs(`${PREFIX}i-${pic}-`), who: dev });
      }
      if (body.action === 'view') {
        if (!(await exists())) return bad(404, gone);
        await putDoc(`${PREFIX}v-${pic}-${dev}.json`, { t: Date.now() });
        return res.status(200).json({ success: true, vw: await countDocs(`${PREFIX}v-${pic}-`) });
      }
      if (body.action) return bad(400, 'অজানা কাজ');

      const text = clean(body.text, MAX_TEXT);
      const name = clean(body.name, 30).replace(/\n/g, ' ');
      if (!text) return bad(400, 'কিছু লিখুন');
      if (!name) return bad(400, 'আপনার নাম লিখুন');
      if (RESERVED_NAME.test(name)) return bad(400, 'এই নামটি ব্যবহার করা যাবে না, অন্য নাম লিখুন');
      if (LINK_RE.test(text) || LINK_RE.test(name)) return bad(400, 'এখানে লিংক বা ওয়েবসাইটের ঠিকানা দেওয়া যাবে না');
      const [there, rows, pf] = await Promise.all([exists(), readDocsRange(`${PREFIX}c-${pic}-`, { limit: 200 }), body.gid && body.gauth ? authProfileLite(body.gid, body.gauth) : null]);
      if (!there) return bad(404, gone);
      const now = Date.now();
      const all = rowsOk(rows); const mine = all.filter((r) => r.data.dev === dev);
      const since = (ms, l = mine) => l.filter((r) => now - partsOf(idOf(r.path)).t < ms);
      if (since(60000).length >= 4 || since(600000).length >= 15 || since(60000, all.filter((r) => r.data.ip === ip)).length >= 20) return bad(429, 'একটু থামুন, অনেক কমেন্ট হয়ে গেছে');
      if (since(300000).some((r) => r.data.dev === dev && r.data.text === text)) return bad(400, 'এই কমেন্ট আপনি একটু আগেই দিয়েছেন');
      const id = `c-${pic}-${String(now).padStart(13, '0')}-${randomBytes(3).toString('hex')}`;
      const pt = pf ? await tagOf(body.gid, pf.k) : '';
      await putDoc(keyOf(id), { name, text, dev, ip, ...(pt ? { pt } : {}), ...(pf ? { pid: pubId(body.gid) } : {}) });
      if (owner && !(pf && pubId(body.gid) === owner)) await later(req, () => notifyProfile(owner, { title: chick ? '🐥 আপনার বাচ্চার পোস্টে কমেন্ট এসেছে' : '💬 আপনার বিজ্ঞাপনে কমেন্ট এসেছে', body: `${name}: ${text}`.replace(/\s+/g, ' ').slice(0, 120), id: `ad-${pic}`, open: chick ? 'chicks' : 'sell' }));
      return res.status(201).json({ success: true, id, t: now, who: dev });
    }

    if (req.method === 'DELETE') {
      if (!(await requireAdmin(req, res))) return;
      const ids = (parseBody(req)?.ids || []);
      const good = (Array.isArray(ids) ? ids : []).filter((i) => ID_RE.test(String(i))).slice(0, 200);
      if (!good.length) return bad(400, 'valid ids required');
      await delDocs(good.map(keyOf));
      return res.status(200).json({ success: true, deleted: good.length });
    }
    return bad(405, 'Method not allowed');
  } catch (err) {
    console.error('Picture comments error:', err);
    return bad(500, 'Internal server error');
  }
}
