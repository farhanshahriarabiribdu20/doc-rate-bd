// Shared helpers for the serverless API.
// Files that start with "_" are NOT exposed as routes by Vercel.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { isGoogleAdmin } from './_adminGoogle.js';

// ---------- request / response helpers ----------

export const parseBody = (req) => {
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return null; }
  }
  return req.body && typeof req.body === 'object' ? req.body : {};
};

export const noStore = (res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
};

// ---------- admin authentication ----------
// The admin password lives ONLY in the ADMIN_PASSWORD environment variable
// (Vercel -> Project -> Settings -> Environment Variables). It is never sent to
// the browser bundle. The browser sends it in the `x-admin-key` header over HTTPS.

const digest = (value) => createHash('sha256').update(String(value)).digest();

export const isAdminConfigured = () => Boolean(process.env.ADMIN_PASSWORD);

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Wrong-password throttle (in memory: free, and enough to make guessing impractical on a serverless function).
const FAIL_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILS_PER_IP = 8;
const fails = new Map(); // ip -> [timestamps]
const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.socket?.remoteAddress || 'x').split(',')[0].trim().slice(0, 64);
const recentFails = (ip, now) => (fails.get(ip) || []).filter((t) => now - t < FAIL_WINDOW_MS);
function lockedOut(ip) {
  const now = Date.now();
  if (recentFails(ip, now).length >= MAX_FAILS_PER_IP) return true;
  return false;
}
const noteFail = (ip) => { const now = Date.now(); fails.set(ip, [...recentFails(ip, now), now]); };

// ---------- optional 2-step verification (TOTP: Google Authenticator, Authy, Microsoft Authenticator...) ----------
// Turned on by setting ADMIN_TOTP_SECRET (base32) in the server environment. Then the password alone is not
// enough: the login also needs the 6-digit code, and the browser gets a signed 12-hour session token that it
// sends in the same `x-admin-key` header. Without the variable everything works as before.

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const b32decode = (s) => {
  let bits = 0; let value = 0; const out = [];
  for (const ch of s) {
    const i = B32.indexOf(ch);
    if (i < 0) return null;
    value = (value << 5) | i; bits += 5;
    if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
};
export const b32encode = (buf) => {
  let bits = 0; let value = 0; let out = '';
  for (const b of buf) {
    value = (value << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  return out;
};

const twoFaSecret = () => {
  const raw = String(process.env.ADMIN_TOTP_SECRET || '').replace(/[\s-]/g, '').toUpperCase();
  const key = raw ? b32decode(raw) : null;
  return key && key.length >= 10 ? { raw, key } : null;
};
export const isTwoFactorOn = () => Boolean(twoFaSecret());

const totpAt = (key, step) => {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', key).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1000000).padStart(6, '0');
};
let lastStep = 0; // a code can be used once (best effort, in memory)
function verifyTotp(code) {
  const sec = twoFaSecret();
  const given = String(code || '').replace(/\s/g, '');
  if (!sec || !/^\d{6}$/.test(given)) return false;
  const now = Math.floor(Date.now() / 30000);
  for (const step of [now, now - 1, now + 1]) {
    if (step > lastStep && timingSafeEqual(Buffer.from(totpAt(sec.key, step)), Buffer.from(given))) { lastStep = step; return true; }
  }
  return false;
}

const SESSION_MS = 12 * 3600 * 1000;
const tokenKey = () => createHash('sha256').update(`${process.env.ADMIN_PASSWORD}|${twoFaSecret()?.raw || ''}`).digest();
const issueToken = () => {
  const exp = Date.now() + SESSION_MS;
  return `t1.${exp}.${createHmac('sha256', tokenKey()).update(`adm:${exp}`).digest('hex')}`;
};
const tokenValid = (t) => {
  const m = /^t1\.(\d{10,15})\.([a-f0-9]{64})$/.exec(typeof t === 'string' ? t : '');
  if (!m || Number(m[1]) < Date.now()) return false;
  return timingSafeEqual(Buffer.from(m[2]), Buffer.from(createHmac('sha256', tokenKey()).update(`adm:${m[1]}`).digest('hex')));
};
// Session of an allowed Google profile (the admin panel inside the app): `g1.<exp>.<profile id>.<mac>`, 12 hours, and the account must still be on the list.
const googleMac = (exp, id) => createHmac('sha256', tokenKey()).update(`adm-google:${exp}:${id}`).digest('hex');
export const issueGoogleToken = (id) => { const exp = Date.now() + SESSION_MS; return `g1.${exp}.${id}.${googleMac(exp, id)}`; };
const isGoogleToken = (t) => typeof t === 'string' && t.startsWith('g1.');
/** 'ok' | 'old' (expired or no longer allowed) | 'bad' (forged). Throws when the list can not be read. */
async function googleTokenState(t) {
  const m = /^g1\.(\d{10,15})\.(g-[a-f0-9]{32})\.([a-f0-9]{64})$/.exec(t);
  if (!m || !timingSafeEqual(Buffer.from(m[3]), Buffer.from(googleMac(m[1], m[2])))) return 'bad';
  return Number(m[1]) > Date.now() && await isGoogleAdmin(m[2]) ? 'ok' : 'old';
}
export const adminFailed = (req) => noteFail(ipOf(req));
export const adminLocked = (req) => lockedOut(ipOf(req));
const passwordOk = (p) => typeof p === 'string' && p.length > 0 && timingSafeEqual(digest(p), digest(process.env.ADMIN_PASSWORD));

/** Admin login (POST /api/admin-login). Sends the response itself. */
export async function handleAdminLogin(req, res, body) {
  if (!isAdminConfigured()) return res.status(503).json({ success: false, code: 'ADMIN_NOT_CONFIGURED', error: 'ADMIN_PASSWORD environment variable is not set on the server' });
  const ip = ipOf(req);
  if (lockedOut(ip)) return res.status(429).json({ success: false, code: 'TOO_MANY_ATTEMPTS', error: 'অনেকবার ভুল দেওয়া হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।' });
  const provided = req.headers['x-admin-key'];
  const on = isTwoFactorOn();

  if (on && tokenValid(provided)) return res.status(200).json({ success: true, twofa: true, token: provided }); // session check
  const google = isGoogleToken(provided) && await googleTokenState(provided) === 'ok';
  if (google && body?.action !== 'setup') return res.status(200).json({ success: true, token: provided });
  if (!google && !passwordOk(provided)) { noteFail(ip); await wait(700); return res.status(401).json({ success: false, code: 'UNAUTHORIZED', error: 'Wrong admin password' }); }

  if (body?.action === 'setup') { // stateless: makes a new key; it only takes effect once the owner adds it to the server environment
    if (on) return res.status(409).json({ success: false, error: '২-ধাপ যাচাই ইতিমধ্যে চালু আছে' });
    const secret = b32encode(randomBytes(20));
    const uri = `otpauth://totp/FosholNexa%20Admin?secret=${secret}&issuer=FosholNexa&algorithm=SHA1&digits=6&period=30`;
    return res.status(200).json({ success: true, secret, uri });
  }
  if (!on) return res.status(200).json({ success: true, twofa: false });
  if (!body?.code) return res.status(401).json({ success: false, code: 'CODE_REQUIRED', error: 'অথেনটিকেটর অ্যাপের ৬ সংখ্যার কোড দিন' });
  if (!verifyTotp(body.code)) { noteFail(ip); await wait(700); return res.status(401).json({ success: false, code: 'BAD_CODE', error: 'কোড ভুল বা মেয়াদ শেষ' }); }
  return res.status(200).json({ success: true, twofa: true, token: issueToken() });
}

/**
 * Returns true when the request carries the correct admin key.
 * Otherwise sends the error response itself and returns false.
 */
export async function requireAdmin(req, res, { google = true } = {}) {
  if (!isAdminConfigured()) {
    res.status(503).json({
      success: false,
      code: 'ADMIN_NOT_CONFIGURED',
      error: 'ADMIN_PASSWORD environment variable is not set on the server'
    });
    return false;
  }

  const ip = ipOf(req);
  if (lockedOut(ip)) {
    res.status(429).json({ success: false, code: 'TOO_MANY_ATTEMPTS', error: 'অনেকবার ভুল পাসওয়ার্ড দেওয়া হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।' });
    return false;
  }

  const provided = req.headers['x-admin-key'];
  if (isGoogleToken(provided)) {
    let state;
    try { state = await googleTokenState(provided); } catch (err) { console.error('admin list unreadable', err); res.status(503).json({ success: false, error: 'সার্ভারে সাময়িক সমস্যা, আবার চেষ্টা করুন' }); return false; }
    if (state === 'ok' && google) return true;
    if (state === 'ok') { res.status(403).json({ success: false, error: 'এটা শুধু ওয়েবসাইটের অ্যাডমিন প্যানেল থেকে করা যায়' }); return false; }
    if (state === 'bad') { noteFail(ip); await wait(700); }
    res.status(401).json({ success: false, code: 'UNAUTHORIZED', error: 'লগইনের সময় শেষ' });
    return false;
  }
  // With 2-step verification on, only a session token (issued after password + code) is accepted.
  const ok = isTwoFactorOn() ? tokenValid(provided) : passwordOk(provided);

  if (!ok) {
    noteFail(ip);
    await wait(700); // slow down password guessing
    res.status(401).json({ success: false, code: 'UNAUTHORIZED', error: 'Wrong admin password' });
    return false;
  }
  return true;
}

// ---------- sanitizers for published site data ----------

const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

const num = (v) => {
  const n = Number(v);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1000000, n));
};

const RATE_CATEGORIES = ['broiler', 'sonali', 'layer_brown', 'layer_white', 'cockerel'];
const RATE_STATUSES = ['available', 'booking_open', 'limited'];
const ZONE_IDS = ['narayanganj', 'gazipur', 'narsingdi', 'tangail', 'kishoreganj', 'mymensingh', 'cumilla', 'noakhali', 'chattogram', 'sylhet', 'faridpur', 'gopalgonj', 'jhenaidah', 'khulna', 'barishal', 'bogura', 'rajshahi', 'sirajgonj', 'rangpur', 'dinajpur'];
const GRADE_KEYS = ['A', 'M', 'B+']; // plain B is not kept
const DIVISION_IDS = ['dhaka', 'chittagong', 'rajshahi', 'rangpur', 'khulna', 'sylhet', 'mymensingh', 'barisal'];

const genId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export function sanitizeRates(input) {
  if (!Array.isArray(input)) return null;
  return input.slice(0, 500).map((r) => {
    const item = r && typeof r === 'object' ? r : {};
    const divisionRates = {};
    if (item.divisionRates && typeof item.divisionRates === 'object') {
      for (const d of DIVISION_IDS) {
        if (item.divisionRates[d] !== undefined) divisionRates[d] = num(item.divisionRates[d]);
      }
    }
    const zoneRates = {};
    if (item.zoneRates && typeof item.zoneRates === 'object') {
      for (const z of ZONE_IDS) {
        if (item.zoneRates[z] !== undefined) zoneRates[z] = num(item.zoneRates[z]);
      }
    }
    // grade split (A / M / B+) from the Master Grades Excel: only filled zones are kept
    const gradeRates = {};
    if (item.gradeRates && typeof item.gradeRates === 'object') {
      for (const g of GRADE_KEYS) {
        const src = item.gradeRates[g];
        if (!src || typeof src !== 'object') continue;
        const one = {};
        for (const z of ZONE_IDS) {
          const v = num(src[z]);
          if (v > 0) one[z] = v;
        }
        if (Object.keys(one).length) gradeRates[g] = one;
      }
    }
    return {
      id: str(item.id, 64) || genId('doc'),
      company: str(item.company, 120),
      companyEn: str(item.companyEn, 120),
      category: RATE_CATEGORIES.includes(item.category) ? item.category : 'broiler',
      breed: str(item.breed, 80),
      todayRate: num(item.todayRate),
      yesterdayRate: num(item.yesterdayRate),
      status: RATE_STATUSES.includes(item.status) ? item.status : 'available',
      minBooking: num(item.minBooking) || 500,
      bookingPhone: str(item.bookingPhone, 20),
      notes: str(item.notes, 200),
      grade: ['A', 'B', 'C', 'none'].includes(item.grade) ? item.grade : 'A',
      divisionRates,
      zoneRates,
      ...(Object.keys(gradeRates).length ? { gradeRates } : {}),
      rateDate: /^\d{4}-\d{2}-\d{2}$/.test(String(item.rateDate || '')) ? String(item.rateDate) : '',
      regionBn: str(item.regionBn, 120),
      regionEn: str(item.regionEn, 120),
      verified: item.verified !== false
    };
  });
}

export function sanitizeReadyRates(input) {
  if (!Array.isArray(input)) return null;
  return input.slice(0, 100).map((r, i) => {
    const item = r && typeof r === 'object' ? r : {};
    return {
      id: str(item.id, 64) || genId('ready'),
      serial: Number.isFinite(Number(item.serial)) ? Number(item.serial) : i + 1,
      regionEn: str(item.regionEn, 80),
      regionBn: str(item.regionBn, 80),
      officerName: str(item.officerName, 80),
      officerPhone: str(item.officerPhone, 20),
      broilerGrill: num(item.broilerGrill),
      broilerMedium: num(item.broilerMedium),
      broilerBig: num(item.broilerBig),
      colorBird: num(item.colorBird),
      sonali: num(item.sonali),
      sonaliSuper: num(item.sonaliSuper),
      eggBrown: num(item.eggBrown),
      eggWhite: num(item.eggWhite),
      psCull: num(item.psCull)
    };
  });
}

// Only public, non-secret settings are ever published.
export function sanitizeSettings(input) {
  const s = input && typeof input === 'object' ? input : {};
  const out = {
    brandName: str(s.brandName, 60),
    taglineBn: str(s.taglineBn, 160),
    taglineEn: str(s.taglineEn, 160),
    hotline: str(s.hotline, 20),
    whatsapp: str(s.whatsapp, 20),
    fbPage: /^https?:\/\//i.test(str(s.fbPage, 200)) ? str(s.fbPage, 200) : '',
    youtubeUrl: /^https:\/\//i.test(str(s.youtubeUrl, 200)) ? str(s.youtubeUrl, 200) : '', // YouTube channel link (picture-download follow step)
    followFbUrl: /^https:\/\//i.test(str(s.followFbUrl, 200)) ? str(s.followFbUrl, 200) : '', // Facebook page link (picture-download follow step)
    telegramChatUrl: /^https:\/\/(t|telegram)\.me\//i.test(str(s.telegramChatUrl, 200)) ? str(s.telegramChatUrl, 200) : '', // public Telegram group for live chat
    telegramUrl: /^https:\/\/(t|telegram)\.me\//i.test(str(s.telegramUrl, 200)) ? str(s.telegramUrl, 200) : '', // public Telegram channel to join
    telegramAuto: s.telegramAuto === true, // post the day's rates to Telegram automatically
    telegramPostedDate: /^\d{4}-\d{2}-\d{2}$/.test(str(s.telegramPostedDate, 10)) ? str(s.telegramPostedDate, 10) : '', // last rate date already posted
    reportDateBn: str(s.reportDateBn, 80),
    reportDateEn: str(s.reportDateEn, 80)
  };
  const iso = str(s.reportDateISO, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) out.reportDateISO = iso;
  const readyIso = str(s.readyDateISO, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(readyIso)) out.readyDateISO = readyIso;
  if (s.showLiveVisitors === false) out.showLiveVisitors = false; // on unless the admin turns it off
  // drop empty strings so bundled defaults can fill the gaps on the client
  Object.keys(out).forEach((k) => { if (out[k] === '') delete out[k]; });
  return out;
}

/** Timestamp (ms) encoded in a history snapshot path, or 0. */
export const snapshotTime = (pathname) => {
  const m = /history\/(\d{4})-(\d{2})-(\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z/.exec(pathname || '');
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6], +m[7]) : 0;
};

// ---------- feed prices (admin-managed; price change history kept per item) ----------
import { FEED_TYPES } from '../src/data/feedTypes.js';

const toEnDigits = (v) => String(v ?? '').replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const oneLine = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const dhakaToday = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

export function sanitizeFeeds(input, prevList = []) {
  if (!Array.isArray(input)) return null;
  const prevById = new Map((Array.isArray(prevList) ? prevList : []).map((f) => [f.id, f]));
  const seen = new Set();
  const out = [];
  for (const f of input.slice(0, 300)) {
    const item = f && typeof f === 'object' ? f : {};
    const company = oneLine(item.company, 60);
    const product = oneLine(item.product, 80);
    const price = Math.round(Number(toEnDigits(item.price).replace(/[,\s]/g, '')));
    if (!company || !product || !Number.isFinite(price) || price < 100 || price > 20000) continue;
    let id = oneLine(item.id, 40).replace(/[^A-Za-z0-9_-]/g, '') || genId('fd');
    if (seen.has(id)) id = genId('fd');
    seen.add(id);
    const old = prevById.get(id);
    let prevPrice = old?.prevPrice || 0;
    let changed = old?.changed || dhakaToday();
    if (old && old.price !== price) { prevPrice = old.price; changed = dhakaToday(); }
    out.push({
      id, company, product,
      type: FEED_TYPES.includes(item.type) ? item.type : 'অন্যান্য',
      weight: oneLine(item.weight, 12) || '৫০ কেজি',
      price, prevPrice, changed
    });
  }
  return out;
}
