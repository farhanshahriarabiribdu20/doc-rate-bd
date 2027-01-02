// Client for the serverless API (Vercel). All admin calls send the admin password
// in the `x-admin-key` header; the password itself is checked on the server only.

const json = async (res) => {
  try { return await res.json(); } catch { return null; }
};

const adminHeaders = (key) => ({ 'Content-Type': 'application/json', 'x-admin-key': key });

/** Latest published site data (rates, notice, public settings) or null. */
export async function fetchSiteData() {
  try {
    const res = await fetch('/api/site-data');
    if (!res.ok) return null;
    const body = await json(res);
    return body && body.success ? body.data : null;
  } catch {
    return null;
  }
}

/** Admin: this month's estimated Blob write count (free plan: 2,000 a month). Null on failure. */
export async function fetchBlobUsage(key) {
  try {
    const res = await fetch('/api/site-history?usage=1', { headers: adminHeaders(key), cache: 'no-store' });
    const b = await json(res);
    return res.ok && b?.success && b.by && typeof b.by === 'object' && Number.isFinite(Number(b.total)) && Number(b.limit) > 0 ? b : null;
  } catch { return null; }
}

/** Admin: which store the site data lives in, and whether it can be read. Null on failure. */
export async function fetchStoreStatus(key) {
  try {
    const res = await fetch('/api/site-history?store=1', { headers: adminHeaders(key), cache: 'no-store' });
    const b = await json(res);
    return res.ok && b?.success ? b : null;
  } catch { return null; }
}

/** Admin: documents and file sizes per Supabase project. Null on failure. */
export async function fetchStoreUsage(key) {
  try {
    const res = await fetch('/api/site-history?store=1&usage=1', { headers: adminHeaders(key), cache: 'no-store' });
    const b = await json(res);
    return res.ok && b?.success ? b.usage : null;
  } catch { return null; }
}

/** Admin: copy the JSON data from Vercel Blob into Supabase. Returns { ok, found, copied, failed } or { ok:false, error }. */
export async function migrateBlobToSupabase(key) {
  try {
    const res = await fetch('/api/site-history?migrate=1', { headers: adminHeaders(key), cache: 'no-store' });
    const b = await json(res);
    return res.ok && b?.success ? { ok: true, ...b } : { ok: false, error: b?.error || `HTTP ${res.status}` };
  } catch (err) { return { ok: false, error: String(err?.message || err) }; }
}

/** Admin: every data file of the site as one JSON object (the browser saves it as a backup file). */
export async function exportEverything(key) {
  const res = await fetch('/api/site-history?export=1', { headers: adminHeaders(key), cache: 'no-store' });
  const b = await json(res);
  if (!res.ok || !b?.success) throw new Error(b?.error || `HTTP ${res.status}`);
  return b;
}

/** Is 2-step verification on? (public flag) */
export async function fetchTwoFactorStatus() {
  try { const b = await json(await fetch('/api/admin-login')); return Boolean(b?.twofa); } catch { return false; }
}

/** Makes a new 2-step key (needs the password; 2FA must still be off). { ok, secret, uri, error } */
export async function createTwoFactorKey(password) {
  try {
    const res = await fetch('/api/admin-login', { method: 'POST', headers: adminHeaders(password), body: JSON.stringify({ action: 'setup' }) });
    const b = await json(res);
    return res.ok && b?.secret ? { ok: true, secret: b.secret, uri: b.uri } : { ok: false, error: b?.error || 'করা যায়নি' };
  } catch { return { ok: false, error: 'নেটওয়ার্ক সমস্যা' }; }
}

/**
 * { ok, configured, token?, reason } — reason: 'wrong' | 'code_required' | 'bad_code' | 'not_configured' | 'network'.
 * With 2-step verification on, a correct password + code returns a session `token` that replaces the password.
 */
export async function adminLogin(key, code) {
  try {
    const res = await fetch('/api/admin-login', { method: 'POST', headers: { ...adminHeaders(key), 'Content-Type': 'application/json' }, body: JSON.stringify(code ? { code } : {}) });
    if (res.ok) {
      const ok = await json(res);
      return { ok: true, configured: true, token: ok?.token || '' };
    }
    const body = await json(res);
    if (body?.code === 'CODE_REQUIRED') return { ok: false, configured: true, reason: 'code_required' };
    if (body?.code === 'BAD_CODE') return { ok: false, configured: true, reason: 'bad_code' };
    if (res.status === 429) return { ok: false, configured: true, reason: 'locked' };
    if (res.status === 503 || body?.code === 'ADMIN_NOT_CONFIGURED') return { ok: false, configured: false, reason: 'not_configured' };
    if (res.status === 401) return { ok: false, configured: true, reason: 'wrong' };
    return { ok: false, reason: 'network' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

/** The admin panel inside the app: the phone's own Google profile (fn_pf) is swapped for an admin session. */
export async function appAdminLogin() {
  try {
    const p = JSON.parse(localStorage.getItem('fn_pf') || 'null');
    if (!p?.id || !p?.auth) return { ok: false, denied: true };
    const res = await fetch('/api/admin-login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'google', id: p.id, auth: p.auth }) });
    const body = await json(res);
    return res.ok && body?.token ? { ok: true, token: body.token } : { ok: false, denied: res.status === 403, error: body?.error || '' };
  } catch { return { ok: false, error: '' }; }
}

/** Website admin: the Gmail accounts that may open the panel in the app. */
export async function appAdminGmail(key, payload) {
  try {
    const res = await fetch('/api/admin-login', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ action: 'gmail', ...payload }) });
    const body = await json(res);
    return res.ok && body?.success ? { ok: true, list: body.list || [] } : { ok: false, error: body?.error || 'করা যায়নি, আবার চেষ্টা করুন' };
  } catch { return { ok: false, error: 'ইন্টারনেট সমস্যা, আবার চেষ্টা করুন' }; }
}

/** Publish data for all visitors. Returns { ok, updatedAt, error }. */
export async function publishSiteData(key, payload) {
  try {
    const res = await fetch('/api/site-data', { method: 'PUT', headers: adminHeaders(key), body: JSON.stringify(payload) });
    const body = await json(res);
    if (res.ok && body?.success) return { ok: true, updatedAt: body.updatedAt };
    return { ok: false, status: res.status, error: body?.error || `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: err.message || 'network' };
  }
}

/** Admin: earlier published versions (for undo), newest first, or null on failure. */
export async function fetchHistory(key) {
  try {
    const res = await fetch('/api/site-history', { headers: adminHeaders(key) });
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.versions) ? body.versions : null;
  } catch { return null; }
}

/** Admin: full data of one earlier version, or null. */
export async function fetchHistoryVersion(key, id) {
  try {
    const res = await fetch(`/api/site-history?id=${encodeURIComponent(id)}`, { headers: adminHeaders(key) });
    const body = await json(res);
    return res.ok && body?.success ? body.data : null;
  } catch { return null; }
}

/** Admin: daily backups [{ id, day, uploadedAt, size }], newest first, or null. */
export async function fetchBackups(key) {
  try {
    const res = await fetch('/api/site-history?backups=1', { headers: adminHeaders(key) });
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.backups) ? body.backups : null;
  } catch { return null; }
}

/** Admin: full content of one backup ({ site, market, gallery, createdAt }) or null. */
export async function fetchBackup(key, id) {
  try {
    const res = await fetch(`/api/site-history?backup=${encodeURIComponent(id)}`, { headers: adminHeaders(key) });
    const body = await json(res);
    return res.ok && body?.success ? body.data : null;
  } catch { return null; }
}

/** Admin: take a backup right now. Returns true on success. */
export async function runBackupNow(key) {
  try {
    const res = await fetch('/api/site-history?run=1', { method: 'POST', headers: adminHeaders(key) });
    const body = await json(res);
    return res.ok && body?.success === true && !!body.created;
  } catch { return false; }
}

/** Public: submit visitor feedback. Returns { ok }. */
export async function submitFeedback(data) {
  try {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}

/** Admin: all feedbacks, or null on failure. */
export async function fetchFeedbacks(key) {
  try {
    const res = await fetch('/api/feedback', { headers: adminHeaders(key) });
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.feedbacks) ? body.feedbacks : null;
  } catch {
    return null;
  }
}

export async function deleteFeedback(key, id) {
  try {
    const res = await fetch('/api/feedback', { method: 'DELETE', headers: adminHeaders(key), body: JSON.stringify({ id }) });
    return res.ok;
  } catch { return false; }
}

export async function clearAllFeedbacks(key) {
  try {
    const res = await fetch('/api/feedback', { method: 'DELETE', headers: adminHeaders(key), body: JSON.stringify({ all: true }) });
    return res.ok;
  } catch { return false; }
}

/** Dates that have archived rates, newest first ([] on failure). */
export async function fetchRateDates(kind = 'doc') {
  try {
    const res = await fetch(`/api/rate-days${kind === 'ready' ? '?kind=ready' : ''}`);
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.dates) ? body.dates : [];
  } catch { return []; }
}

/** Rates of `date` or of the latest earlier day that has rates: { date, requested, exact, rates } or null. */
export async function fetchRateDay(date, kind = 'doc') {
  try {
    const res = await fetch(`/api/rate-days?date=${encodeURIComponent(date)}${kind === 'ready' ? '&kind=ready' : ''}`);
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.rates) ? body : null;
  } catch { return null; }
}

/** Admin: save the archive of several days ([{ date, rates }]) in small batches. Returns { ok, saved }. */
export async function saveRateDays(key, days, kind = 'doc') {
  let saved = 0;
  try {
    for (let i = 0; i < days.length; i += 8) {
      const res = await fetch('/api/rate-days', { method: 'PUT', headers: adminHeaders(key), body: JSON.stringify({ kind, days: days.slice(i, i + 8) }) });
      const body = await json(res);
      if (!res.ok || !body?.success) return { ok: false, saved };
      saved += body.saved || 0;
    }
    return { ok: true, saved };
  } catch { return { ok: false, saved }; }
}

/** Public: a visitor sends a rate; it goes live at once, tagged as given by a user. Returns { ok, error }. */
export async function submitRate(data) {
  try {
    const res = await fetch('/api/rate-submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const body = await json(res);
    return { ok: res.ok, error: body?.error || '', who: body?.who || '' };
  } catch {
    return { ok: false, error: '' };
  }
}

/** Public: today's rates people sent (newest first), or []. */
export async function fetchRateFeed(fresh = false) {
  try {
    const res = await fetch(fresh ? `/api/rate-submissions?feed=1&t=${Date.now()}` : '/api/rate-submissions?feed=1', fresh ? { cache: 'no-store' } : undefined);
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.items) ? body.items : [];
  } catch { return []; }
}

/** Public: top rate givers of the last days, or null. */
export async function fetchTopContributors() {
  try {
    const res = await fetch('/api/rate-submissions?top=1');
    const body = await json(res);
    return res.ok && body?.success ? { top: body.top || [], people: Number(body.people) || 0, days: Number(body.days) || 3 } : null;
  } catch { return null; }
}

/** Public: today's rates given by visitors ({ doc: [...], ready: [...] }), or null. */
export async function fetchLiveUserRates() {
  try {
    const res = await fetch('/api/rate-submissions?live=1');
    const body = await json(res);
    return res.ok && body?.success ? { doc: body.doc || [], ready: body.ready || [], feed: body.feed || [], people: Number(body.people) || 0, recent: Number(body.recent) || 0 } : null;
  } catch { return null; }
}

/** Admin: the visitor rates sent so far, or null on failure. */
export async function fetchRateSubmissions(key) {
  // returns the list, or { status } when it failed (401 = the admin session ran out)
  try {
    const res = await fetch(`/api/rate-submissions?t=${Date.now()}`, { headers: adminHeaders(key), cache: 'no-store' });
    const body = await json(res);
    if (!(res.ok && body?.success && Array.isArray(body.submissions))) return { status: res.status || 0 };
    // rates sent for a district (Home card of the app, district form of the site) live in their own document
    const res2 = await fetch('/api/feedback?reports=1&admin=1', { headers: adminHeaders(key), cache: 'no-store' });
    const rep = await json(res2);
    if (!(res2.ok && rep?.success && Array.isArray(rep.items))) return { status: res2.status || 0 };
    return [
      ...body.submissions,
      ...rep.items.map((r) => ({ id: `rp|${r.district}|${r.h}`, kind: 'report', district: r.district, h: r.h, values: r.values, name: r.name || 'ভিজিটর', createdAt: new Date(r.t || 0).toISOString(), rateDate: rep.date, ed: r.ed }))
    ].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  } catch { return { status: 0 }; }
}

/** Admin: delete one visitor rate (wrong or spam), of any kind. */
export async function deleteUserRate(key, sub) {
  const rep = sub.kind === 'report';
  try {
    const res = await fetch(rep ? '/api/feedback?reports=1' : '/api/rate-submissions', { method: 'DELETE', headers: adminHeaders(key), body: JSON.stringify(rep ? { district: sub.district, h: sub.h } : { ids: [sub.id] }) });
    return res.ok;
  } catch { return false; }
}

/** Admin: correct the numbers of one visitor rate. Returns { ok, values, error }. */
export async function editUserRate(key, sub, values) {
  const rep = sub.kind === 'report';
  try {
    const res = await fetch(rep ? '/api/feedback?reports=1' : '/api/rate-submissions', { method: 'PUT', headers: adminHeaders(key), body: JSON.stringify(rep ? { district: sub.district, h: sub.h, values } : { id: sub.id, values }) });
    const body = await json(res);
    return { ok: res.ok && !!body?.success, values: body?.values, error: body?.error || '' };
  } catch { return { ok: false, error: '' }; }
}

/** Heartbeat for the "online now" counter. Returns { enabled, count } (enabled=false when the server has no store for it). */
export async function pingLiveVisitors(sid) {
  try {
    const res = await fetch('/api/live-visitors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sid })
    });
    const body = await json(res);
    return res.ok && body?.success ? { enabled: !!body.enabled, count: Number(body.count) || 0 } : { enabled: false, count: 0 };
  } catch {
    return { enabled: false, count: 0 };
  }
}

// ---------- rate pictures (gallery) ----------
/** Admin: the list with its version number ({ images, v }) or null. */
export async function fetchGalleryFull() {
  try {
    const res = await fetch(`/api/gallery?t=${Date.now()}`, { cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.images) ? { images: body.images, v: Number(body.v) || 0 } : null;
  } catch { return null; }
}

/** Public: the uploaded rate pictures, newest first, or null on failure. */
export async function fetchGallery() {
  try {
    const res = await fetch('/api/gallery', { cache: 'no-cache' });
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.images) ? body.images : null;
  } catch { return null; }
}

// ---------- books (cover + PDF) ----------
/** Public / admin: the published books ({ books, v }) or null. */
export async function fetchBooks(fresh = false) {
  try {
    const res = await fetch(`/api/gallery?books=1${fresh ? `&t=${Date.now()}` : ''}`, fresh ? { cache: 'no-store' } : { cache: 'no-cache' });
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.books) ? { books: body.books, paid: Array.isArray(body.paid) ? body.paid : [], v: Number(body.v) || 0 } : null;
  } catch { return null; }
}

/** Public: tell the server a book was downloaded (fire and forget). */
export function countBookDownload(id) {
  try { fetch(`/api/gallery?books=1&dl=${encodeURIComponent(id)}`, { method: 'POST', keepalive: true }).catch(() => {}); } catch { /* ignore */ }
}

/** Admin: sign / add / update / delete a book. Returns { ok, books, uploadUrl, publicUrl, error }. */
export async function booksAdmin(key, payload) {
  try {
    const res = await fetch('/api/gallery?books=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify(payload) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, books: body?.books || null, uploadUrl: body?.uploadUrl || '', publicUrl: body?.publicUrl || '', error: (body?.error || (res.ok ? '' : `HTTP ${res.status}`)) + (body?.detail ? ` [${body.detail}]` : '') };
  } catch {
    return { ok: false, books: null, error: 'ইন্টারনেট সংযোগ চেক করুন' };
  }
}

/** Admin: add / update / delete a picture. Returns { ok, images, error }. */
export async function galleryAdmin(key, payload) {
  try {
    const res = await fetch('/api/gallery', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify(payload) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, images: body?.images || null, v: Number(body?.v) || 0, error: (body?.error || '') + (body?.detail ? ` [${body.detail}]` : '') };
  } catch {
    return { ok: false, images: null, error: 'ইন্টারনেট সংযোগ চেক করুন' };
  }
}

/** Rolling daily-rate history for the trend chart: { days, names } or null. */
export async function fetchRateTrend() {
  try {
    const res = await fetch('/api/rate-trend');
    const body = await json(res);
    return res.ok && body?.success ? { days: body.days || {}, names: body.names || {} } : null;
  } catch { return null; }
}

/** Ready-market daily averages for the trend analysis: { days: { date: { broilerGrill, ... } } } or null. */
export async function fetchReadyTrend() {
  try {
    const res = await fetch('/api/rate-trend?kind=ready');
    const body = await json(res);
    return res.ok && body?.success ? { days: body.days || {} } : null;
  } catch { return null; }
}

/** Admin: post a message to the Telegram channel. Returns { ok, notConfigured, error }. */
export async function sendTelegram(key, text) {
  try {
    const res = await fetch('/api/telegram', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ text }) });
    const body = await json(res);
    if (res.ok && body?.success) return { ok: true };
    return { ok: false, notConfigured: body?.error === 'not_configured', error: body?.error || `HTTP ${res.status}` };
  } catch (err) {
    return { ok: false, error: err.message || 'network' };
  }
}

/** Admin: how many are using the farmer app { mode, now, nowApk, nowWeb, today, week, month } or null (never zeros on failure). */
export async function fetchAppUsage(key) {
  try {
    const res = await fetch('/api/live-visitors?app=1', { headers: { 'x-admin-key': key }, cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success && Number.isFinite(body.now) ? body : null;
  } catch { return null; }
}

/** Admin: use of the photo disease check (api/_photodx.js) or null. */
export async function fetchPhotoDx(key) {
  try {
    const res = await fetch('/api/rate-submissions?dx=1&admin=1', { headers: { 'x-admin-key': key }, cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}

/** Admin: usage statistics { mode: 'redis'|'blob', today, days: { 'YYYY-MM-DD': { event: count } } } or null. */
export async function fetchStats(key) {
  try {
    const res = await fetch('/api/live-visitors?stats=1', { headers: { 'x-admin-key': key }, cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}

// ---------- "new rate" notifications (Web Push) ----------
/** Public: { enabled, publicKey } - whether the server can send notifications. */
export async function fetchPushConfig() {
  try {
    const res = await fetch('/api/gallery?push=1', { cache: 'no-cache' });
    const body = await json(res);
    return res.ok && body?.success ? { enabled: !!body.enabled, publicKey: String(body.publicKey || '') } : { enabled: false, publicKey: '' };
  } catch { return { enabled: false, publicKey: '' }; }
}

/** Public: save or remove this browser's subscription. Returns { ok, error }. */
export async function pushSubscription(payload) {
  try {
    const res = await fetch('/api/gallery?push=1', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, error: body?.error || '' };
  } catch { return { ok: false, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Admin: number of people who get notifications ({ total, doc, ready }) or null. */
export async function fetchPushCount(key) {
  try {
    const res = await fetch(`/api/gallery?push=1&count=1&t=${Date.now()}`, { headers: adminHeaders(key), cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? { total: Number(body.total) || 0, doc: Number(body.doc) || 0, ready: Number(body.ready) || 0 } : null;
  } catch { return null; }
}

/** Admin: send a notification. Returns { ok, sent, total, failed, error }. */
export async function pushSend(key, payload) {
  try {
    const res = await fetch('/api/gallery?push=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ action: 'send', ...payload }) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, sent: Number(body?.sent) || 0, total: Number(body?.total) || 0, failed: Number(body?.failed) || 0, skipped: body?.skipped || '', error: body?.error || '' };
  } catch { return { ok: false, sent: 0, total: 0, failed: 0, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Admin: automatic-notification switch + recent items ({ auto, items }) or null. */
export async function fetchNewsAdmin(key) {
  try {
    const res = await fetch(`/api/gallery?news=1&admin=1&t=${Date.now()}`, { headers: adminHeaders(key), cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? { auto: body.auto !== false, items: Array.isArray(body.items) ? body.items : [] } : null;
  } catch { return null; }
}

/** Admin: { action:'auto', on } or { action:'send', title, body, url }. Returns { ok, auto, sent, error }. */
export async function newsAdmin(key, payload) {
  try {
    const res = await fetch('/api/gallery?news=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify(payload) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, auto: body?.auto, sent: Number(body?.sent) || 0, error: body?.error || '' };
  } catch { return { ok: false, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Today's chick price per breed ({ r, p, d, t }) or null. */
export async function fetchChickRates() {
  try {
    const res = await fetch(`/api/gallery?chick=1&t=${Date.now()}`, { cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}

/** Admin: save today's chick price per breed. */
export async function saveChickRates(key, rates) {
  try {
    const res = await fetch('/api/gallery?chick=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ rates }) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, error: body?.error || '' };
  } catch { return { ok: false, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Admin: no chick prices in the app today (true), or show them again (false). */
export async function setChickOff(key, off) {
  try {
    const res = await fetch('/api/gallery?chick=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ off }) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, off: !!body?.off, error: body?.error || '' };
  } catch { return { ok: false, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Admin: the moving notice on the app's Home ('' hides it). */
export async function saveAppNote(key, note) {
  try {
    const res = await fetch('/api/gallery?chick=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ note }) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, error: body?.error || '', note: body?.note || '' };
  } catch { return { ok: false, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Videos shown in the app. action: undefined = list, {action:'set', id, c?, h?}, {action:'add', url, title?}. */
export async function videosAdmin(key, body) {
  try {
    const res = await fetch(`/api/gallery?vids=1&admin=1&t=${Date.now()}`, body ? { method: 'POST', headers: adminHeaders(key), body: JSON.stringify(body) } : { headers: adminHeaders(key), cache: 'no-store' });
    const d = await json(res);
    return { ok: res.ok && d?.success === true, videos: Array.isArray(d?.videos) ? d.videos : null, code: d?.code || '', error: d?.error || '' };
  } catch { return { ok: false, videos: null, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** "আজকের প্রশ্ন" of the app: no body = list, {action:'save'|'now'|'del'|'off', ...} (api/_quiz.js). */
export async function quizAdmin(key, body) {
  try {
    const res = await fetch(`/api/gallery?quiz=1&admin=1&t=${Date.now()}`, body ? { method: 'POST', headers: adminHeaders(key), body: JSON.stringify(body) } : { headers: adminHeaders(key), cache: 'no-store' });
    const d = await json(res);
    return { ok: res.ok && d?.success === true, data: Array.isArray(d?.items) ? d : null, error: d?.error || '' };
  } catch { return { ok: false, data: null, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Chick orders of the app: no body = list, {action:'st'|'del', id, st} (api/_orders.js). */
export async function ordersAdmin(key, body) {
  try {
    const res = await fetch(`/api/gallery?ord=1&admin=1&t=${Date.now()}`, body ? { method: 'POST', headers: adminHeaders(key), body: JSON.stringify(body) } : { headers: adminHeaders(key), cache: 'no-store' });
    const d = await json(res);
    return { data: res.ok && d?.success === true && Array.isArray(d.items) ? d : null, error: d?.error || '' };
  } catch { return { data: null, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Medicine packages and their orders: no body = all, {action:'shop', on, items} | {action:'st'|'del'|'ban'|'unban', id, st} (api/_medshop.js). */
export async function medAdmin(key, body) {
  try {
    const res = await fetch(`/api/gallery?med=1&admin=1&t=${Date.now()}`, body ? { method: 'POST', headers: adminHeaders(key), body: JSON.stringify(body) } : { headers: adminHeaders(key), cache: 'no-store' });
    const d = await json(res);
    return { data: res.ok && d?.success === true && Array.isArray(d.items) && d.shop ? d : null, img: res.ok && d?.success ? d.img || '' : '', saved: !!d?.saved, error: d?.error || '' };
  } catch { return { data: null, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Paid books: no body = {pay, books, orders}, otherwise an action of api/_paidbooks.js. `r` = the whole answer. */
export async function paidAdmin(key, body) {
  try {
    const res = await fetch(`/api/gallery?pb=1&admin=1&t=${Date.now()}`, body ? { method: 'POST', headers: adminHeaders(key), body: JSON.stringify(body) } : { headers: adminHeaders(key), cache: 'no-store' });
    const d = await json(res); const ok = res.ok && d?.success === true;
    return { ok, r: d || {}, data: ok && Array.isArray(d.orders) ? d : null, error: d?.error || '' };
  } catch { return { ok: false, r: {}, data: null, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Today's ready-bird / egg country price typed by the admin: { r, p, d, t } or null. */
export async function fetchReadyQuick() {
  try {
    const res = await fetch(`/api/gallery?rq=1&t=${Date.now()}`, { cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}

/** Admin: save today's ready-bird / egg country price. */
export async function saveReadyQuick(key, rates) {
  try {
    const res = await fetch('/api/gallery?rq=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ rates }) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, error: body?.error || '' };
  } catch { return { ok: false, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Admin: the ready-bird prices of one day, for the app's graph. */
export async function saveReadyHist(key, day, rates) {
  try {
    const res = await fetch('/api/gallery?rq=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ action: 'hist', day, rates }) });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, h: body?.h || {}, error: body?.error || '' };
  } catch { return { ok: false, error: 'ইন্টারনেট সংযোগ চেক করুন' }; }
}

/** Admin: the rate chat's latest messages (with the hidden device marks) or null. */
export async function fetchChatAdmin(key) {
  try {
    const res = await fetch('/api/rate-submissions?chat=1&admin=1', { headers: { 'x-admin-key': key }, cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}

/** Admin: delete chat messages (ids) or ban / unban a sender ({ action, dev, ip }). Returns true on success. */
export async function chatAdminAction(key, { ids, action, dev, ip, text, c }) {
  try {
    const isDel = Array.isArray(ids);
    const res = await fetch('/api/rate-submissions?chat=1', {
      method: isDel ? 'DELETE' : 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': key },
      body: JSON.stringify(isDel ? { ids } : { action, dev, ip, text, c })
    });
    const body = await json(res);
    return res.ok && body?.success === true;
  } catch { return false; }
}


/** Admin: the app's community board (posts + answers of the last 30 days, all pages, with hidden device marks). Null when it cannot be read. */
export async function fetchCommunityAdmin(key, board = '') {
  try {
    let out = null;
    for (let i = 0, before = ''; i < 25; i += 1) {
      const res = await fetch(`/api/rate-submissions?cm=1&admin=1${board ? `&b=${board}` : ''}${before ? `&before=${before}` : ''}`, { headers: { 'x-admin-key': key }, cache: 'no-store' });
      const body = await json(res);
      if (!res.ok || !body?.success) return null;
      out = out ? { ...out, items: [...body.items, ...out.items] } : body;
      before = body.next || '';
      if (!before) break;
    }
    return out;
  } catch { return null; }
}

/** Admin: delete community rows (ids; a post takes its answers and pictures with it) or ban / unban a sender ({ action, dev, ip }). */
export async function communityAdminAction(key, { ids, action, dev, ip }) {
  try {
    const isDel = Array.isArray(ids);
    const res = await fetch('/api/rate-submissions?cm=1', {
      method: isDel ? 'DELETE' : 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-key': key },
      body: JSON.stringify(isDel ? { ids } : { action, dev, ip })
    });
    const body = await json(res);
    return res.ok && body?.success === true;
  } catch { return false; }
}

/** Admin: comments under the app's rate pictures (api/_piccom.js). null when they cannot be read. */
export async function fetchPicComments(key, of = '') {
  try {
    const res = await fetch(`/api/rate-submissions?pc=1&admin=1${of ? `&of=${of}` : ''}`, { headers: { 'x-admin-key': key }, cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}
export async function deletePicComments(key, ids) {
  try {
    const res = await fetch('/api/rate-submissions?pc=1', { method: 'DELETE', headers: { 'Content-Type': 'application/json', 'x-admin-key': key }, body: JSON.stringify({ ids }) });
    const body = await json(res);
    return res.ok && body?.success === true;
  } catch { return false; }
}

/** Admin: the app's dealer / paikar directory (api/_dir.js): every row + the removed profiles. null when it cannot be read. */
export async function fetchDirAdmin(key) {
  try {
    const res = await fetch('/api/rate-submissions?dir=1&admin=1', { headers: { 'x-admin-key': key }, cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}

/** Admin: the trusted mokam rate givers (waiting + approved) or null. */
export async function fetchTrusted(key) {
  try {
    const res = await fetch('/api/rate-submissions?tr=1&admin=1', { headers: { 'x-admin-key': key }, cache: 'no-store' });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}

/** Admin: { action:'ok'|'del', i, mk }. Returns { ok, error }. */
export async function trustedAction(key, payload) {
  try {
    const res = await fetch('/api/rate-submissions?tr=1', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-key': key }, body: JSON.stringify(payload)
    });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, error: body?.error || '' };
  } catch { return { ok: false, error: '' }; }
}

/** Admin: { action:'verify', id, v } | { action:'remove', id } | { action:'unblock', id } | { action:'add', n, t, d, p }. Returns { ok, error }. */
export async function dirAdminAction(key, payload) {
  try {
    const res = await fetch('/api/rate-submissions?dir=1', {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-key': key }, body: JSON.stringify(payload)
    });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, error: body?.error || '' };
  } catch { return { ok: false, error: '' }; }
}
