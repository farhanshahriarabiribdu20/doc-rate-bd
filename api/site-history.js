import { purgeCommunity } from './_community.js';
import { purgeWanted } from './_wanted.js';
import { getDoc, putDoc, listDocs, delDocs, exportAll, migrateFromBlob, storeStatus, storeUsage } from './_store.js';
import { count, getMeter } from './_budget.js';
import { timingSafeEqual } from 'node:crypto';
import { requireAdmin, snapshotTime } from './_lib.js';
import { readFresh } from './_fresh.js';
import { announce } from './_news.js';
import { readReadyTrend } from './_readyTrend.js';
import { weeklyTop } from './_points.js';

const HISTORY_PREFIX = 'history/';
const ID_RE = /^history\/[0-9TZ-]+-[A-Za-z0-9]+\.json$/;

async function readBlob(pathname) {
  const data = await getDoc(pathname);
  return data && typeof data === 'object' ? data : null;
}

// ---------- daily backups ----------
// One combined file per day: published site data (rates, ready rates, settings), the marketplace
// listings (without seller passwords, those live in separate files) and the gallery index. Pictures
// themselves are not copied. Kept for 14 days. A Vercel Cron (vercel.json) calls ?cron=1 once a day;
// that is ~3 blob operations a day out of the 2,000/month free quota. Files get a random suffix so
// their addresses cannot be guessed.
const BACKUP_PREFIX = 'backups/';
const BACKUP_ID_RE = /^backups\/\d{4}-\d{2}-\d{2}-[A-Za-z0-9]+\.json$/;
const BACKUP_KEEP_DAYS = 14;
const BACKUP_MIN_GAP_MS = 20 * 3600 * 1000;
const CRON_THROTTLE_MS = 15 * 60 * 1000;
let lastCronCheck = 0;
let lastMorning = 0;
let lastWeekly = 0;
let lastReadyCheck = 0;

const dhakaDay = (ms = Date.now()) => new Date(ms + 6 * 3600 * 1000).toISOString().slice(0, 10);
const backupDay = (pathname) => pathname.slice(BACKUP_PREFIX.length, BACKUP_PREFIX.length + 10);

async function listBackups() {
  return (await listDocs(BACKUP_PREFIX))
    .filter((b) => BACKUP_ID_RE.test(b.path))
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

async function safe(fn) {
  try { return await fn(); } catch { return null; }
}

/** Writes today's backup; returns { skipped } when it is not needed. `force` ignores the 20 h gap. */
async function runBackup(force) {
  const existing = await listBackups();
  await count('backup', 1);
  const newest = existing[0] ? new Date(existing[0].updatedAt).getTime() : 0;
  if (!force && Date.now() - newest < BACKUP_MIN_GAP_MS) return { skipped: 'recent' };

  const site = await safe(() => readBlob('site-data.json'));
  const market = await safe(() => readFresh('market/listings.json'));
  const gallery = await safe(() => readFresh('gallery/index.json'));
  const feeds = await safe(() => readFresh('feed-prices.json'));
  const dealers = await safe(() => readFresh('dealers.json'));
  if (!site && !market && !gallery && !feeds && !dealers) return { skipped: 'nothing' };

  const day = dhakaDay();
  const payload = { version: 1, createdAt: new Date().toISOString(), site, market, gallery, feeds, dealers };
  await count('backup', 1);
  const created = await putDoc(`${BACKUP_PREFIX}${day}.json`, payload, { suffix: true });

  // retention: one file per day (the newest), at most 14 days
  const all = [{ path: created, updatedAt: new Date().toISOString() }, ...existing.filter((b) => b.path !== created)];
  const seen = new Set();
  const drop = [];
  all.forEach((b) => {
    const d = backupDay(b.path);
    if (seen.has(d) || seen.size >= BACKUP_KEEP_DAYS) drop.push(b);
    else seen.add(d);
  });
  if (drop.length) await safe(() => delDocs(drop));
  return { created, removed: drop.length };
}

// Free-limit watch (daily, from the cron): Supabase Storage is 1 GB per project (own organization). At 70 % we tell the owner on
// Telegram (TELEGRAM_ADMIN_CHAT_ID = the owner's own chat, NOT the public channel in TELEGRAM_CHAT_ID). Silent when all is fine
// or when Telegram is not set up; never throws. Reads only (storeUsage lists files, max 60 calls).
const LIMIT_BYTES = 1024 * 1024 * 1024;
const ALERT_AT = 0.7;
async function storageAlert() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chat) return { skipped: 'not_configured' };
  try {
    const usage = await storeUsage();
    const bad = usage.filter((u) => !u.ok || (u.bytes || 0) >= LIMIT_BYTES * ALERT_AT);
    if (!bad.length) return { ok: true };
    const lines = bad.map((u) => (u.ok ? `প্রজেক্ট ${u.name}: ফাইল জায়গা ${Math.round((u.bytes / LIMIT_BYTES) * 100)}% ভরেছে (${Math.round(u.bytes / 1048576)} MB / 1024 MB)` : `প্রজেক্ট ${u.name}: ব্যবহার পড়া যায়নি`));
    const text = `⚠️ ফসল নেক্সা: ফ্রি সীমা প্রায় শেষ\n${lines.join('\n')}\nঅ্যাডমিন → ডেটা স্টোর → "কত জায়গা লেগেছে" দেখুন; পুরোনো বই/ছবি মুছুন।`;
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }), signal: AbortSignal.timeout(8000) });
    return { alerted: bad.length, sent: r.ok };
  } catch { return { error: true }; }
}

// 10:00 Dhaka: today's ready rate is still missing (neither the five-box price nor the mokam list is of today) -> one Telegram message to the
// OWNER only (never the public channel). A failed read sends nothing. Reads only.
async function readyReminder() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chat) return { skipped: 'not_configured' };
  const today = dhakaDay();
  const [quick, site] = await Promise.all([getDoc('ready-quick.json'), getDoc('site-data.json')]);
  if (quick?.d === today || site?.settings?.readyDateISO === today) return { skipped: 'done' };
  const text = '🐔 আজকের রেডি মুরগির দর এখনো দেওয়া হয়নি।\nfosholnexa.com → অ্যাডমিন → "ইউজার রেট" ট্যাবের উপরের ৫টা ঘরে লিখে সেভ করুন।';
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }), signal: AbortSignal.timeout(8000) });
  return { sent: r.ok };
}

const cronAllowed = (req) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true; // no secret configured: the 20 h gap + 15 min throttle already cap the cost
  const given = String(req.headers?.authorization || '');
  const want = `Bearer ${secret}`;
  return given.length === want.length && timingSafeEqual(Buffer.from(given), Buffer.from(want));
};

const getId = (req) => {
  if (req.query && typeof req.query.id === 'string') return req.query.id;
  try { return new URL(req.url || '', 'http://x').searchParams.get('id'); } catch { return null; }
};

const BN = '০১২৩৪৫৬৭৮৯';
const bn = (n) => String(n).replace(/\d/g, (d) => BN[d]);
/** Morning notification text. With real numbers (last two archived ready days, broiler "বড়" average) a notification gets opened far more than a
 *  generic question; if the trend cannot be read, or has fewer than two days, the old generic text is used. Reads one small doc, writes nothing. */
async function morningText() {
  const generic = { title: 'আজকের রেডি মুরগির দর কত?', body: 'আপনার এলাকার দরটা জানান: ১০ সেকেন্ডেই হবে, সবাই উপকার পাবে।' };
  try {
    const { days } = await readReadyTrend();
    const keys = Object.keys(days).sort();
    const val = (d) => Number(days[d]?.broilerBig) || Number(days[d]?.broilerGrill) || 0;
    const last = keys[keys.length - 1];
    const now = val(last);
    if (!now || Date.now() - Date.parse(`${last}T00:00:00+06:00`) > 4 * 86400e3) return generic; // empty or stale history: do not print old numbers as news
    const prevKey = [...keys].reverse().slice(1).find((d) => val(d));
    const diff = prevKey ? Math.round(now - val(prevKey)) : 0;
    const dir = diff > 0 ? `আগের দিনের চেয়ে ৳${bn(diff)} বেশি` : diff < 0 ? `আগের দিনের চেয়ে ৳${bn(-diff)} কম` : 'আগের দিনের মতোই';
    return { title: `রেডি ব্রয়লার গড় ৳${bn(Math.round(now))}/কেজি`, body: `${dir}। আজ আপনার এলাকার দর কত? ১০ সেকেন্ডে জানান।` };
  } catch (err) { console.error('morning text failed', err); return generic; }
}

// Admin only.
// GET            -> list of earlier published versions (newest first) with a short summary
// GET ?id=<id>   -> the full data of one earlier version (the admin panel then re-publishes it)
export default async function handler(req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const q = req.query || {};

    // Morning reminder (08:00 Dhaka, GitHub Actions): one notification asking for today's ready-bird rate. Respects the admin's auto switch
    // for notifications; at most one per 20 h. Writes: one news item (Supabase free; Blob counts it as 'news').
    if (req.method === 'GET' && q.cron === 'morning') {
      if (!cronAllowed(req)) return res.status(401).json({ success: false, error: 'Unauthorized' });
      if (Date.now() - lastMorning < 20 * 3600 * 1000) return res.status(200).json({ success: true, skipped: 'throttled' });
      lastMorning = Date.now();
      const { title, body } = await morningText();
      const sent = await announce({ k: 'note', title, body, url: '/?tab=ready', immediate: true });
      return res.status(200).json({ success: true, sent: !!sent?.ok, skipped: sent?.skipped || '' });
    }

    if (req.method === 'GET' && q.cron === 'readycheck') {
      if (!cronAllowed(req)) return res.status(401).json({ success: false, error: 'Unauthorized' });
      if (Date.now() - lastReadyCheck < 6 * 3600 * 1000) return res.status(200).json({ success: true, skipped: 'throttled' });
      lastReadyCheck = Date.now();
      return res.status(200).json({ success: true, ...(await readyReminder()) });
    }

    // Sunday evening (21:00 Dhaka, GitHub Actions): this week's top 3 rate-givers as one notification (names are first names the people typed themselves).
    // Respects the admin's auto switch; at most one per 5 days; nothing is sent when fewer than 2 people earned points. One news item written (free on Supabase).
    if (req.method === 'GET' && q.cron === 'weekly') {
      if (!cronAllowed(req)) return res.status(401).json({ success: false, error: 'Unauthorized' });
      if (Date.now() - lastWeekly < 5 * 86400e3) return res.status(200).json({ success: true, skipped: 'throttled' });
      lastWeekly = Date.now();
      const top = await weeklyTop(3).catch(() => []);
      if (top.length < 2) return res.status(200).json({ success: true, skipped: 'few' });
      const medal = ['🥇', '🥈', '🥉'];
      const sent = await announce({ k: 'note', title: 'এই সপ্তাহের সেরা ৩ জন', body: `${top.map((t, i) => `${medal[i]} ${t.n} (${bn(t.p)} পয়েন্ট)`).join('  ')}। দর দিয়ে আপনিও এগিয়ে যান!`, url: '/app#board', immediate: true });
      return res.status(200).json({ success: true, sent: !!sent?.ok, skipped: sent?.skipped || '' });
    }

    // Vercel Cron (once a day)
    if (req.method === 'GET' && q.cron) {
      if (!cronAllowed(req)) return res.status(401).json({ success: false, error: 'Unauthorized' });
      if (Date.now() - lastCronCheck < CRON_THROTTLE_MS) return res.status(200).json({ success: true, skipped: 'throttled' });
      lastCronCheck = Date.now();
      const communityGone = await purgeCommunity(); // community posts + pictures older than 7 days (never throws)
      const wantedGone = await purgeWanted(); // "কিনতে চাই" posts older than 15 days (never throws)
      const backup = await runBackup(false);
      const alert = await storageAlert();
      return res.status(200).json({ success: true, communityGone, wantedGone, alert, ...backup });
    }

    if (req.method !== 'GET' && !(req.method === 'POST' && q.run)) return res.status(405).json({ success: false, error: 'Method not allowed' });
    if (!(await requireAdmin(req, res))) return;

    if (req.method === 'POST') return res.status(200).json({ success: true, ...(await runBackup(true)) });

    if (q.store && q.usage) return res.status(200).json({ success: true, usage: await storeUsage() });
    if (q.store) return res.status(200).json({ success: true, ...(await storeStatus()) });
    if (q.export) {
      const files = await exportAll();
      return res.status(200).json({ success: true, version: 1, exportedAt: new Date().toISOString(), count: Object.keys(files).length, files });
    }
    if (q.migrate) {
      try { return res.status(200).json({ success: true, ...(await migrateFromBlob()) }); }
      catch (err) { return res.status(502).json({ success: false, error: String(err?.message || err).slice(0, 200) }); }
    }

    if (q.usage) return res.status(200).json({ success: true, ...(await getMeter()) });

    if (q.backups) {
      await count('admin', 1);
      const files = await listBackups();
      return res.status(200).json({
        success: true,
        backups: files.map((b) => ({ id: b.path, day: backupDay(b.path), uploadedAt: b.updatedAt, size: b.size }))
      });
    }
    if (typeof q.backup === 'string') {
      if (!BACKUP_ID_RE.test(q.backup)) return res.status(400).json({ success: false, error: 'Invalid id' });
      const data = await readBlob(q.backup);
      if (!data) return res.status(404).json({ success: false, error: 'Backup not found' });
      return res.status(200).json({ success: true, data });
    }

    const id = getId(req);
    if (id) {
      if (!ID_RE.test(id)) return res.status(400).json({ success: false, error: 'Invalid id' });
      const data = await readBlob(id);
      if (!data) return res.status(404).json({ success: false, error: 'Version not found' });
      return res.status(200).json({ success: true, data });
    }

    await count('admin', 1);
    const sorted = [...(await listDocs(HISTORY_PREFIX))].sort((a, b) => snapshotTime(b.path) - snapshotTime(a.path));
    const versions = (
      await Promise.all(
        sorted.map(async (b) => {
          try {
            const d = await readBlob(b.path);
            if (!d) return null;
            const rates = Array.isArray(d.rates) ? d.rates : [];
            return {
              id: b.path,
              replacedAt: new Date(snapshotTime(b.path)).toISOString(),
              publishedAt: d.updatedAt || null,
              reportDateISO: d.settings?.reportDateISO || null,
              companies: rates.length,
              preview: rates.slice(0, 3).map((r) => `${String(r.company || '').split('(')[0].trim()} ${r.todayRate}`)
            };
          } catch {
            return null;
          }
        })
      )
    ).filter(Boolean);
    return res.status(200).json({ success: true, versions });
  } catch (err) {
    console.error('site-history API error:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}
