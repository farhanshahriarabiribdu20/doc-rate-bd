import { getDoc } from './_store.js';
import { createHash, randomBytes } from 'node:crypto';
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { readFresh, writeFresh } from './_fresh.js';
import { allow } from './_budget.js';
import chatHandler from './_chat.js';
import googleHandler from './_google.js';
import communityHandler from './_community.js';
import cloudBackup from './_cloudbk.js';
import profileHandler from './_profile.js';
import dirHandler from './_dir.js';
import networkHandler from './_network.js';
import dmHandler from './_dm.js';
import wantedHandler from './_wanted.js';
import picCommentHandler from './_piccom.js';
import pointsHandler, { awardAuth } from './_points.js';
import avatarHandler from './_avatar.js';
import { senderId } from './_dirlib.js';
import { isAdminPhone } from './_adminGoogle.js';
import { later, notifyNew } from './_activity.js';
import { devHash } from './_push.js';
import photoDxHandler from './_photodx.js';
import trustedHandler, { trustedFor } from './_trusted.js';

// Visitor-submitted rates go live at once, with no admin approval. The site shows them with a
// "ইউজারের দেওয়া রেট" tag (they never touch the admin's published data, so the admin's own rates stay as they are).
//   POST   (public)         -> store a submission (it is live straight away)
//   GET ?live=1 (public)    -> today's user rates, one value per rate (the median when several people sent one)
//   GET    (admin)          -> list all stored submissions with name / phone
//   PUT    (admin)          -> correct the number(s) of one: {id, values}
//   DELETE (admin)          -> remove one (e.g. a wrong or spam rate)
// The last few days of submissions live in ONE small blob. A submission is then a single storage write and
// reading them never needs list() (on the free Vercel Blob plan every put / list counts against 2,000 a month).
const RECENT_PATH = 'rate-submissions/recent.json';
const MAX_STORED = 400;
const MAX_PER_IP_PER_DAY = 30;
const KEEP_DAYS = 3; // older submissions are cleaned up
const DAY_MS = 24 * 60 * 60 * 1000;
const SITE_DATA_PATH = 'site-data.json';
// A rate this far from the one on the site is treated as a typo and refused.
const MAX_DEVIATION = 0.5;
const ID_RE = /^rs-[a-f0-9]{8}-\d+-[a-f0-9]{6}$/;

// field -> [min, max]. Anything outside is rejected as a typo or spam.
const READY_FIELDS = {
  broilerGrill: [30, 600], broilerMedium: [30, 600], broilerBig: [30, 600], colorBird: [30, 700],
  sonali: [30, 700], sonaliSuper: [30, 700], eggBrown: [1, 30], eggWhite: [1, 30], psCull: [30, 700]
};
const DOC_RATE = [1, 200];
const FEED_RATE = [100, 20000]; // feed price per bag (visitor-sent, kind 'feed')
const FEED_PATH = 'feed-prices.json';

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const dhakaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
const ipHash = (req) => {
  const fwd = String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();
  return createHash('sha256').update(`fn-rs:${fwd}`).digest('hex').slice(0, 8);
};

const tsOf = (name) => Number(/rs-[a-f0-9]{8}-(\d+)-/.exec(name || '')?.[1]) || 0;

const median = (nums) => {
  const a = [...nums].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
};

// The rates the admin published (only used to catch typos; any failure just skips the check).
async function readPublishedSafe() {
  try {
    return await getDoc(SITE_DATA_PATH);
  } catch { return null; }
}

const farFrom = (ref, next) => Number(ref) > 0 && Math.abs(Number(next) - Number(ref)) / Number(ref) > MAX_DEVIATION;

async function typoError(v) {
  const pub = v.kind === 'feed' ? {} : await readPublishedSafe();
  if (!pub) return '';
  const msg = 'এই রেটটি সাইটের বর্তমান রেটের থেকে অনেক আলাদা। সংখ্যাটি আবার দেখে লিখুন।';
  if (v.kind === 'feed') {
    let feeds = [];
    try { feeds = (await getDoc(FEED_PATH))?.feeds || []; } catch { return ''; }
    const f = feeds.find((x) => x.id === v.targetId);
    return f && farFrom(f.price, v.values.rate) ? 'এই দামটি ফিডের বর্তমান দামের থেকে অনেক আলাদা। সংখ্যাটি আবার দেখে লিখুন।' : '';
  }
  if (v.kind === 'doc') {
    const item = (pub.rates || []).find((r) => r.id === v.targetId);
    if (!item) return '';
    const ref = (v.zoneId && item.zoneRates?.[v.zoneId]) || item.todayRate;
    return farFrom(ref, v.values.rate) ? msg : '';
  }
  const item = (pub.readyRates || []).find((r) => r.id === v.targetId);
  if (!item) return '';
  return Object.entries(v.values).some(([k, n]) => farFrom(item[k], n)) ? msg : '';
}

async function readItems() {
  const d = await readFresh(RECENT_PATH);
  const cutoff = Date.now() - KEEP_DAYS * DAY_MS;
  const items = (Array.isArray(d?.items) ? d.items : []).filter((e) => e && ID_RE.test(e.id || '') && tsOf(e.id) > cutoff);
  return { v: Number(d?.v) || 0, items };
}

function validate(body) {
  const kind = body.kind === 'doc' ? 'doc' : body.kind === 'ready' ? 'ready' : body.kind === 'feed' ? 'feed' : null;
  if (!kind) return { error: 'kind must be ready, doc or feed' };
  const targetId = str(body.targetId, 64);
  if (!/^[\w.-]{1,64}$/.test(targetId)) return { error: 'targetId is required' };

  if (kind === 'ready') {
    const values = {};
    for (const [field, [min, max]] of Object.entries(READY_FIELDS)) {
      const raw = body.values?.[field];
      if (raw === undefined || raw === null || raw === '') continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < min || n > max) return { error: `${field} must be between ${min} and ${max}` };
      values[field] = Math.round(n * 100) / 100;
    }
    if (!Object.keys(values).length) return { error: 'at least one rate is required' };
    return { kind, targetId, values, zoneId: '' };
  }

  if (kind === 'feed') {
    const f = Number(body.rate);
    if (!Number.isFinite(f) || f < FEED_RATE[0] || f > FEED_RATE[1]) return { error: `rate must be between ${FEED_RATE[0]} and ${FEED_RATE[1]}` };
    return { kind, targetId, values: { rate: Math.round(f) }, zoneId: '' };
  }

  const n = Number(body.rate);
  if (!Number.isFinite(n) || n < DOC_RATE[0] || n > DOC_RATE[1]) return { error: `rate must be between ${DOC_RATE[0]} and ${DOC_RATE[1]}` };
  const zoneId = str(body.zoneId, 24);
  if (zoneId && !/^[a-z]{3,20}$/.test(zoneId)) return { error: 'invalid zone' };
  return { kind, targetId, values: { rate: Math.round(n * 100) / 100 }, zoneId };
}

export default async function handler(req, res) {
  if (req.query?.chat) return chatHandler(req, res); // রেট চ্যাট (see api/_chat.js)
  if (req.query?.cm) return communityHandler(req, res); // কমিউনিটি বোর্ড, ৩০ দিন পর সব মুছে যায় (see api/_community.js)
  if (req.query?.pc) return picCommentHandler(req, res); // রেটের ছবির লাইক ও কমেন্ট (see api/_piccom.js)
  if (req.query?.dx) return photoDxHandler(req, res); // ছবি দিয়ে রোগ (see api/_photodx.js)
  if (req.query?.wt) return wantedHandler(req, res); // "কিনতে চাই" পোস্ট ও কমেন্ট, ১৫ দিন (see api/_wanted.js)
  if (req.query?.gl) return googleHandler(req, res); // Google লগইন (see api/_google.js)
  if (req.query?.dm) return dmHandler(req, res); // in-app messages (see api/_dm.js)
  if (req.query?.av) return avatarHandler(req, res); // Google ছবি, নামের পাশে (see api/_avatar.js)
  if (req.query?.pt) return pointsHandler(req, res); // লিডারবোর্ড (see api/_points.js)
  if (req.query?.dir) return dirHandler(req, res); // ডিলার ও পাইকার তালিকা (see api/_dir.js)
  if (req.query?.nw) return networkHandler(req, res); // ফসল নেক্সা নেটওয়ার্ক (see api/_network.js)
  if (req.query?.tr) return trustedHandler(req, res); // বিশ্বস্ত রেটদাতা (see api/_trusted.js)
  if (req.query?.pf) return profileHandler(req, res); // প্রোফাইল ও পিন (see api/_profile.js)
  if (req.query?.cb) return cloudBackup(req, res); // ক্লাউড ব্যাকআপ (see api/_cloudbk.js)
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      const body = parseBody(req);
      if (!body) return res.status(400).json({ success: false, error: 'Invalid JSON body' });

      // Honeypot: people never see this field, bots fill it.
      if (typeof body.website === 'string' && body.website.trim() !== '') return res.status(201).json({ success: true });

      const v = validate(body);
      if (v.error) return res.status(400).json({ success: false, error: v.error });

      const pi = await senderId(body.gid, body.gauth);
      // a logged-in sender is counted by the profile, not by the address (phones of one mobile network share it)
      const hash = pi ? createHash('sha256').update(`fn-rs:${pi}`).digest('hex').slice(0, 8) : ipHash(req);
      const gate = await allow('submission');
      if (!gate.ok) return res.status(429).json({ success: false, code: 'BUDGET', error: gate.error });

      const { v: prevV, items } = await readItems();
      const now = Date.now();
      const mineToday = items.filter((e) => e.id.startsWith(`rs-${hash}-`) && now - tsOf(e.id) < DAY_MS);
      if (mineToday.length >= MAX_PER_IP_PER_DAY) {
        return res.status(429).json({ success: false, code: 'TOO_MANY', error: 'আজকের জন্য আপনি অনেকগুলো রেট পাঠিয়েছেন। কাল আবার চেষ্টা করুন।' });
      }

      const typo = await typoError(v);
      if (typo) return res.status(400).json({ success: false, code: 'FAR', error: typo });

      const trusted = v.kind === 'ready' ? await trustedFor(body.gid, body.gauth, v.targetId) : null;
      const entry = {
        id: `rs-${hash}-${Date.now()}-${randomBytes(3).toString('hex')}`,
        kind: v.kind,
        targetId: v.targetId,
        targetLabel: str(body.targetLabel, 120),
        zoneId: v.zoneId,
        values: v.values,
        rateDate: dhakaToday(),
        name: trusted?.name || str(body.name, 80) || 'ভিজিটর',
        ...(trusted ? { pb: trusted.pb } : {}), // the approved giver of this mokam: this rate wins over other visitors' rates
        ...(await isAdminPhone(body.gid, body.gauth) ? { ad: 1 } : {}), // "অ্যাডমিন" badge beside the name
        ...(pi ? { pi } : {}), // public id: the picture beside the name
        phone: str(body.phone, 20),
        note: str(body.note, 300),
        createdAt: new Date().toISOString()
      };
      await writeFresh(RECENT_PATH, { items: [...items, entry].slice(-MAX_STORED) }, prevV, 'submission');
      await awardAuth(body.gid, body.gauth, 'rate'); // leaderboard points (never throws)
      if (v.kind !== 'feed') await later(req, async () => {
        const row = ((await readPublishedSafe())?.[v.kind === 'doc' ? 'rates' : 'readyRates'] || []).find((r) => r.id === v.targetId); // names come from the site's own list, not from the sender
        if (!row) return;
        const dev = /^[a-z0-9]{16,40}$/.test(body.dev || '') ? devHash(body.dev) : '';
        if (v.kind === 'doc') await notifyNew('doc', { title: '🐥 বাচ্চার নতুন রেট এসেছে', body: `${row.company} ${row.breed || ''}: ৳${Number(v.values.rate).toLocaleString('bn-BD')}`, dev });
        else if (Object.keys(v.values).some((k) => !k.startsWith('egg'))) await notifyNew('ready', { title: '🐔 রেডি মুরগির নতুন রেট এসেছে', body: `${row.regionBn || row.regionEn} থেকে নতুন রেট`, dev });
      });
      return res.status(201).json({ success: true, who: hash });
    }

    if (req.method === 'GET' && req.query?.feed) {
      // public list of today's rates people sent, newest first (no phone, no note, no IP; first name only)
      res.setHeader('Cache-Control', 'public, s-maxage=45, stale-while-revalidate=120');
      const today = dhakaToday();
      const { items } = await readItems();
      const list = items.filter((e) => e.rateDate === today)
        .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
        .slice(0, 40)
        .map((e) => ({ kind: e.kind, label: e.targetLabel || '', zoneId: e.zoneId || '', values: e.values || {}, name: e.name && e.name !== 'ভিজিটর' ? String(e.name).split(' ')[0] : '', t: Date.parse(e.createdAt) || 0, ...(e.pb ? { ok: true } : {}), ...(e.ad ? { a: 1 } : {}), ...(e.pi ? { i: e.pi } : {}) }));
      return res.status(200).json({ success: true, date: today, items: list });
    }

    if (req.method === 'GET' && req.query?.top) {
      // public leaderboard of the last few days: who sent the most rates (name only if they typed one; no phone, no IP)
      res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
      const { items } = await readItems();
      const today = dhakaToday();
      const byWho = new Map();
      for (const e of items) {
        const who = e.id.split('-')[1];
        const g = byWho.get(who) || { who, count: 0, today: 0, name: '', at: '' };
        g.count += 1;
        if (e.rateDate === today) g.today += 1;
        if (e.name && e.name !== 'ভিজিটর' && String(e.createdAt) >= g.at) g.name = e.name;
        if (String(e.createdAt) > g.at) g.at = String(e.createdAt);
        byWho.set(who, g);
      }
      const top = [...byWho.values()].sort((a, b) => b.count - a.count || b.today - a.today).slice(0, 10)
        .map((g, i) => ({ rank: i + 1, who: g.who, name: g.name ? g.name.split(' ')[0] : '', count: g.count, today: g.today }));
      return res.status(200).json({ success: true, days: KEEP_DAYS, people: byWho.size, top });
    }

    if (req.method === 'GET' && req.query?.live) {
      // public, cached for a short while at the edge
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');
      const today = dhakaToday();
      const allItems = (await readItems()).items;
      const entries = allItems
        .filter((x) => x.rateDate === today)
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

      // newest report of each person (ip hash) for each rate, then the median of those
      const docGroups = new Map();
      const readyGroups = new Map();
      const feedGroups = new Map();
      for (const e of entries) {
        const who = e.id.split('-')[1];
        if (e.kind === 'feed') {
          if (!feedGroups.has(e.targetId)) feedGroups.set(e.targetId, { targetId: e.targetId, byWho: new Map() });
          feedGroups.get(e.targetId).byWho.set(who, { v: Number(e.values?.rate), at: e.createdAt });
        } else if (e.kind === 'doc') {
          const key = `${e.targetId}|${e.zoneId || ''}`;
          if (!docGroups.has(key)) docGroups.set(key, { targetId: e.targetId, zoneId: e.zoneId || '', byWho: new Map() });
          docGroups.get(key).byWho.set(who, { v: Number(e.values?.rate), at: e.createdAt });
        } else {
          if (!readyGroups.has(e.targetId)) readyGroups.set(e.targetId, { targetId: e.targetId, fields: new Map() });
          const g = readyGroups.get(e.targetId);
          for (const [f, n] of Object.entries(e.values || {})) {
            if (!g.fields.has(f)) g.fields.set(f, new Map());
            g.fields.get(f).set(e.pb || who, { v: Number(n), at: e.createdAt, by: e.pb ? e.name : '' });
          }
        }
      }
      const agg = (byWho) => {
        const list = [...byWho.values()].filter((x) => Number.isFinite(x.v) && x.v > 0);
        return list.length ? { value: Math.round(median(list.map((x) => x.v)) * 100) / 100, n: list.length, at: list.map((x) => x.at).sort().pop() } : null;
      };
      const doc = [...docGroups.values()].map((g) => ({ targetId: g.targetId, zoneId: g.zoneId, ...agg(g.byWho) })).filter((x) => x.value);
      const feed = [...feedGroups.values()].map((g) => ({ targetId: g.targetId, ...agg(g.byWho) })).filter((x) => x.value);
      const ready = [...readyGroups.values()].map((g) => {
        const values = {}; const counts = {}; let at = ''; let by = '';
        for (const [f, all] of g.fields) {
          const sure = [...all].filter(([, x]) => x.by);
          const a = agg(sure.length ? new Map(sure) : all);
          if (sure.length) by = sure[sure.length - 1][1].by;
          if (a) { values[f] = a.value; counts[f] = a.n; if (a.at > at) at = a.at; }
        }
        return { targetId: g.targetId, values, counts, at, ...(by ? { by } : {}) };
      }).filter((x) => Object.keys(x.values).length);
      return res.status(200).json({ success: true, date: today, doc, ready, feed, people: new Set(entries.map((e) => e.id.split('-')[1])).size, recent: new Set(allItems.map((e) => e.id.split('-')[1])).size });
    }

    if (req.method === 'GET') {
      if (!(await requireAdmin(req, res))) return;
      const submissions = (await readItems()).items
        .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      return res.status(200).json({ success: true, submissions });
    }

    // admin corrects a wrong number in one submission (same limits as a visitor's; an emptied field is dropped)
    if (req.method === 'PUT') {
      if (!(await requireAdmin(req, res))) return;
      const body = parseBody(req);
      if (typeof body?.id !== 'string' || !ID_RE.test(body.id)) return res.status(400).json({ success: false, error: 'valid id required' });
      const { v: prevV, items } = await readItems();
      const old = items.find((e) => e.id === body.id);
      if (!old) return res.status(404).json({ success: false, error: 'রেটটি আর নেই। রিফ্রেশ করুন।' });
      const v = validate({ kind: old.kind, targetId: old.targetId, zoneId: old.zoneId, values: body.values, rate: body.values?.rate });
      if (v.error) return res.status(400).json({ success: false, error: 'সংখ্যাটি ঠিক নয়। আবার দেখে লিখুন।' });
      await writeFresh(RECENT_PATH, { items: items.map((e) => (e.id === old.id ? { ...e, values: v.values, ed: true } : e)) }, prevV, 'admin');
      return res.status(200).json({ success: true, values: v.values });
    }

    if (req.method === 'DELETE') {
      if (!(await requireAdmin(req, res))) return;
      const body = parseBody(req);
      const ids = Array.isArray(body?.ids) ? body.ids : typeof body?.id === 'string' ? [body.id] : [];
      const valid = ids.filter((id) => typeof id === 'string' && ID_RE.test(id)).slice(0, 100);
      if (!valid.length) return res.status(400).json({ success: false, error: 'valid id required' });
      const { v: prevV, items } = await readItems();
      const drop = new Set(valid);
      const kept = items.filter((e) => !drop.has(e.id));
      if (kept.length !== items.length) await writeFresh(RECENT_PATH, { items: kept }, prevV, 'admin');
      return res.status(200).json({ success: true, deleted: valid.length });
    }

    return res.status(405).json({ success: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('Rate submissions API error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}
