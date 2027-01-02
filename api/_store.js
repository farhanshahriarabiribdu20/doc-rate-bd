// Storage for every small JSON document of the site (rates, settings, listings, feedback, history, meter ...).
//
//   STORE=supabase + SUPABASE_URL + SUPABASE_SERVICE_KEY  -> table `docs(key, data jsonb, updated_at)` in Supabase
//   anything else                                          -> Vercel Blob (the old behaviour, nothing changes)
//
// Pictures are NOT handled here: they stay in Vercel Blob (market/gallery code calls @vercel/blob directly).
// The Supabase calls are plain REST fetches (no SDK), always with the service key, so the table can stay closed to the
// public (row level security on, no policies). See `supabase/setup.sql`.

import { put, get, list, del } from '@vercel/blob';
import { randomBytes } from 'node:crypto';
import { countBlob } from './_budget.js';

const env = (k) => String(process.env[k] || '').trim();
export const isSupabase = () => env('STORE') === 'supabase' && !!env('SUPABASE_URL') && !!env('SUPABASE_SERVICE_KEY');
export const supabaseReady = () => !!env('SUPABASE_URL') && !!env('SUPABASE_SERVICE_KEY'); // keys present (the STORE switch may still be off)
export const storeName = () => (isSupabase() ? 'supabase' : 'blob');

const TIMEOUT_MS = 8000;

// Optional SECOND Supabase project (free plan = 2 active projects of 500 MB each). When SUPABASE2_URL + SUPABASE2_SERVICE_KEY are set,
// the busy, short-lived documents (default prefixes below, overridable with SUPABASE2_PREFIXES) and the community pictures live there,
// everything else stays in the first project. Without the two variables nothing changes.
const hasTwo = () => !!env('SUPABASE2_URL') && !!env('SUPABASE2_SERVICE_KEY');
const routed = () => (env('SUPABASE2_PREFIXES') || 'ratechat/,community/,appuse/,books/,market/img/,dm/,wanted/,piccom/,quizans/,photodx/').split(',').map((x) => x.trim()).filter(Boolean);
const toB = (path) => hasTwo() && routed().some((x) => String(path || '').startsWith(x));
const projOf = (path) => (toB(path)
  ? { base: env('SUPABASE2_URL').replace(/\/+$/, ''), key: env('SUPABASE2_SERVICE_KEY') }
  : { base: env('SUPABASE_URL').replace(/\/+$/, ''), key: env('SUPABASE_SERVICE_KEY') });

async function rest(method, query, body, extra = {}, route = '') {
  const { base, key } = projOf(route);
  const res = await fetch(`${base}/rest/v1/docs${query}`, {
    method,
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', ...extra },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    const err = new Error(`Supabase ${method} ${res.status}: ${text.slice(0, 160)}`);
    err.name = 'SupabaseError';
    throw err;
  }
  return res.status === 204 ? null : res.json().catch(() => null);
}

const enc = encodeURIComponent;
// a LIKE pattern for "starts with prefix" (PostgREST uses * as the wildcard)
const likePrefix = (p) => enc(`${String(p).replace(/[*%_]/g, '')}*`);

/** The JSON document at `path`, or null when it does not exist. THROWS when the store cannot be read (never "null" for an error). */
export async function getDoc(path) {
  if (isSupabase()) {
    const rows = await rest('GET', `?key=eq.${enc(path)}&select=data`, undefined, {}, path);
    return Array.isArray(rows) && rows[0] ? rows[0].data : null;
  }
  try {
    const r = await get(path, { access: 'public', useCache: false });
    if (!r || r.statusCode !== 200) return null;
    return JSON.parse(await new Response(r.stream).text());
  } catch (err) {
    if (err && err.name === 'BlobNotFoundError') return null;
    throw err;
  }
}

/** Saves `data` (overwrites). With `suffix:true` the stored path gets a random tail (unguessable / unique); returns the path used. */
export async function putDoc(path, data, { suffix = false } = {}) {
  if (isSupabase()) {
    const key = suffix ? path.replace(/(\.json)?$/, `-${randomBytes(3).toString('hex')}$1`) : path;
    await rest('POST', '?on_conflict=key', { key, data, updated_at: new Date().toISOString() }, { Prefer: 'resolution=merge-duplicates,return=minimal' }, path);
    return key;
  }
  const blob = await put(path, JSON.stringify(data), {
    access: 'public', addRandomSuffix: suffix, allowOverwrite: !suffix, contentType: 'application/json', cacheControlMaxAge: 60
  });
  return blob.pathname;
}

/** Creates the document only if it does not exist yet (Supabase, atomic): true for the ONE caller that made it, false for everybody else. */
export async function claimDoc(path, data) {
  if (!isSupabase()) return false;
  const rows = await rest('POST', '?on_conflict=key&select=key', { key: path, data, updated_at: new Date().toISOString() }, { Prefer: 'resolution=ignore-duplicates,return=representation' }, path);
  return Array.isArray(rows) && rows.length === 1;
}

/** Only some top-level fields of a document (Supabase: the database sends just those, not the whole JSON, e.g. a profile with a big accounts backup). */
export async function getDocFields(path, fields) {
  if (!isSupabase()) { const d = await getDoc(path); return d ? Object.fromEntries(fields.map((f) => [f, d[f]])) : null; }
  const sel = fields.filter((f) => /^[a-z]{1,8}$/i.test(f)).map((f) => `${f}:data->>${f}`).join(',');
  const rows = await rest('GET', `?key=eq.${enc(path)}&select=${sel}`, undefined, {}, path);
  return Array.isArray(rows) && rows[0] ? rows[0] : null;
}

/** Supabase only: a few top-level fields (as text) of the documents under `prefix`, without downloading the rest: [{ path, data }]. `where` / `order` = ready PostgREST parts,
 *  values already URL-encoded by the caller. THROWS when it cannot be read. */
export async function queryFields(prefix, fields, { where = '', order = '', limit = 100, offset = 0, when = false } = {}) {
  if (!isSupabase()) return [];
  const sel = fields.filter((f) => /^[a-z]{1,8}$/i.test(f)).map((f) => `${f}:data->>${f}`).join(',');
  const rows = await rest('GET', `?key=like.${likePrefix(prefix)}${where ? `&${where}` : ''}&select=key,${when ? 'updated_at,' : ''}${sel}&order=${order ? `${order},` : ''}key&limit=${limit}&offset=${offset}`, undefined, {}, prefix);
  if (!Array.isArray(rows)) throw new Error('query failed');
  return rows.map(({ key, updated_at: at, ...data }) => ({ path: key, data, ...(when ? { updatedAt: at } : {}) }));
}

/** Supabase only: the documents with exactly these paths (one prefix = one project), missing ones are left out: [{ path, data }]. THROWS when it cannot be read. */
export async function readDocsByKey(paths) {
  if (!isSupabase() || !paths.length) return [];
  const rows = await rest('GET', `?key=in.(${enc(paths.map((k) => `"${String(k).replace(/"/g, '')}"`).join(','))})&select=key,data`, undefined, {}, paths[0]);
  if (!Array.isArray(rows)) throw new Error('read by key failed');
  return rows.map((r) => ({ path: r.key, data: r.data }));
}

/** All documents whose path starts with `prefix`: [{ path, updatedAt, url? }] (newest first). */
export async function listDocs(prefix) {
  if (isSupabase()) {
    const out = [];
    for (let from = 0; from < 20000; from += 1000) {
      const rows = await rest('GET', `?key=like.${likePrefix(prefix)}&select=key,updated_at&order=updated_at.desc&limit=1000&offset=${from}`, undefined, {}, prefix);
      if (!Array.isArray(rows)) break;
      out.push(...rows.map((r) => ({ path: r.key, updatedAt: r.updated_at })));
      if (rows.length < 1000) break;
    }
    return out;
  }
  const out = [];
  let cursor;
  do {
    const page = await list({ prefix, limit: 1000, cursor });
    out.push(...page.blobs.map((b) => ({ path: b.pathname, updatedAt: new Date(b.uploadedAt).toISOString(), url: b.url })));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && out.length < 20000);
  return out.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

/** How many documents have a path starting with `prefix` (Supabase counts them itself, no list is sent). THROWS when it cannot be read. */
export async function countDocs(prefix, eq = {}) { // eq: only rows whose top-level field has this value, e.g. { c: 2 }
  if (!isSupabase()) return 0;
  const { base, key } = projOf(prefix);
  const r = await fetch(`${base}/rest/v1/docs?key=like.${likePrefix(prefix)}${Object.entries(eq).map(([k, v]) => `&data->>${k}=eq.${enc(String(v))}`).join('')}&select=key&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  const m = /\/(\d+)$/.exec(r.headers.get('content-range') || '');
  if (!r.ok || !m) throw new Error(`Supabase count ${r.status}`);
  return Number(m[1]);
}

/** Deletes documents. Accepts items from listDocs() (needed for Blob, which deletes by url) or plain paths. */
export async function delDocs(items) {
  const arr = (Array.isArray(items) ? items : [items]).filter(Boolean);
  if (!arr.length) return;
  if (isSupabase()) {
    const keys = arr.map((i) => (typeof i === 'string' ? i : i.path));
    for (const second of [false, true]) {
      const mine = keys.filter((k) => toB(k) === second);
      for (let i = 0; i < mine.length; i += 50) {
        const inList = mine.slice(i, i + 50).map((k) => `"${k.replace(/"/g, '')}"`).join(',');
        await rest('DELETE', `?key=in.(${enc(inList)})`, undefined, { Prefer: 'return=minimal' }, second ? mine[i] : '');
      }
    }
    return;
  }
  const urls = arr.map((i) => (typeof i === 'string' ? i : i.url)).filter(Boolean);
  for (let i = 0; i < urls.length; i += 100) await del(urls.slice(i, i + 100));
}

/** The documents under `prefix` with their content: [{ path, updatedAt, data }] (newest first, at most `limit`). Paged queries on Supabase. */
export async function readDocs(prefix, limit = 500, { skip = '' } = {}) { // skip: leave out paths with this prefix, or with any of these prefixes (Supabase)
  if (isSupabase()) {
    const without = [].concat(skip || []).map((x) => `&key=not.like.${likePrefix(x)}`).join('');
    const out = [];
    for (let from = 0; from < limit; from += 1000) {
      const n = Math.min(1000, limit - from);
      const rows = await rest('GET', `?key=like.${likePrefix(prefix)}${without}&select=key,data,updated_at&order=updated_at.desc&limit=${n}&offset=${from}`, undefined, {}, prefix);
      if (!Array.isArray(rows)) break;
      out.push(...rows.map((r) => ({ path: r.key, updatedAt: r.updated_at, data: r.data })));
      if (rows.length < n) break;
    }
    return out;
  }
  const items = (await listDocs(prefix)).slice(0, limit);
  const settled = await Promise.allSettled(items.map(async (i) => ({ ...i, data: await getDoc(i.path) })));
  return settled.filter((s) => s.status === 'fulfilled' && s.value.data).map((s) => s.value);
}

/** Supabase only (the rate chat): documents under `prefix` whose path sorts after `after` (oldest first), or the newest `limit` when `after` is empty (returned oldest first). */
export async function readDocsRange(prefix, { after = '', before = '', limit = 60 } = {}) { // before: only keys sorting before it (the next, older page)
  if (!isSupabase()) return [];
  const like = `key.like.${enc(`${String(prefix).replace(/[*%_]/g, '')}*`)}`;
  const n = Math.max(1, Math.min(200, limit));
  const q = after
    ? `?and=(${like},key.gt.${enc(after)})&select=key,data&order=key.asc&limit=${n}`
    : `?and=(${like}${before ? `,key.lt.${enc(before)}` : ''})&select=key,data&order=key.desc&limit=${n}`;
  const rows = await rest('GET', q, undefined, {}, prefix);
  if (!Array.isArray(rows)) throw new Error('chat read failed');
  const out = rows.map((r) => ({ path: r.key, data: r.data }));
  return after ? out : out.reverse();
}

/** Supabase only: the oldest documents under `prefix` whose key sorts before `before` (for the 7-day clean-up): [{ path, data }], oldest first. */
export async function readDocsBefore(prefix, before, limit = 100) {
  if (!isSupabase()) return [];
  const like = `key.like.${enc(`${String(prefix).replace(/[*%_]/g, '')}*`)}`;
  const rows = await rest('GET', `?and=(${like},key.lt.${enc(before)})&select=key,data&order=key.asc&limit=${Math.max(1, Math.min(200, limit))}`, undefined, {}, prefix);
  if (!Array.isArray(rows)) throw new Error('old rows read failed');
  return rows.map((r) => ({ path: r.key, data: r.data }));
}

/** Supabase only: the content of the documents under `prefix` changed since `sinceMs` (a small, filtered read: [{ data }]). THROWS when it cannot be read. */
export async function readDocsSince(prefix, sinceMs, limit = 5000) {
  if (!isSupabase()) return [];
  const like = `key.like.${enc(`${String(prefix).replace(/[*%_]/g, '')}*`)}`;
  const since = enc(new Date(sinceMs).toISOString());
  const rows = await rest('GET', `?and=(${like},updated_at.gte.${since})&select=data&limit=${Math.max(1, Math.min(10000, limit))}`, undefined, {}, prefix);
  if (!Array.isArray(rows)) throw new Error('recent read failed');
  return rows.map((r) => ({ data: r.data }));
}

/** Supabase only: deletes the documents under `prefix` whose path sorts before `before` (old chat messages). */
export async function delDocsBefore(prefix, before) {
  if (!isSupabase()) return;
  const like = `key.like.${enc(`${String(prefix).replace(/[*%_]/g, '')}*`)}`;
  await rest('DELETE', `?and=(${like},key.lt.${enc(before)})`, undefined, { Prefer: 'return=minimal' }, prefix);
}

// Paths that are not site data: the undo history, daily backups and the write meter are rebuilt on their own.
const EXCLUDED = /^(history|backups|meta|appuse|ratechat|community|cbk|pf|pfpic|dm|piccom|photodx)\//;

/** Every data document of the current store as { path: data } (for the admin's "download everything" button). */
export async function exportAll() {
  const docs = (await readDocs('', 5000, { skip: ['appuse/', 'cbk/', 'pf/', 'pfpic/', 'nettel/', 'gl/', 'community/', 'chatseen/', 'piccom/', 'quizans/', 'photodx/'] })).filter((d) => /\.json$/.test(d.path) && !EXCLUDED.test(d.path) && d.data);
  const out = {};
  docs.forEach((d) => { out[d.path] = d.data; });
  return out;
}

// Marketplace list: when both stores have one, keep every ad / ban / verification / rating from both (newer copy of an ad wins).
export function mergeListings(blob, sb) {
  const byId = new Map();
  [...(blob.items || []), ...(sb.items || [])].forEach((it) => {
    if (!it || !it.id) return;
    const old = byId.get(it.id);
    if (!old || Number(it.updatedAt || it.createdAt || 0) >= Number(old.updatedAt || old.createdAt || 0)) byId.set(it.id, it);
  });
  const uniq = (a, b) => [...new Set([...(a || []), ...(b || [])])];
  return { ...blob, ...sb, items: [...byId.values()], banned: uniq(blob.banned, sb.banned), verified: uniq(blob.verified, sb.verified), ratings: { ...(blob.ratings || {}), ...(sb.ratings || {}) }, v: Date.now() };
}
const MERGE_ONLY = 'market/listings.json';

/**
 * Copies the JSON documents of the Vercel Blob store into Supabase (needs the Supabase keys, not the STORE switch).
 * NEVER overwrites a document Supabase already has (it may hold newer rates): only missing ones are added,
 * except the marketplace list, which is merged. Safe to repeat.
 */
export async function migrateFromBlob() {
  if (!supabaseReady()) throw new Error('SUPABASE_URL / SUPABASE_SERVICE_KEY are not set');
  const items = [];
  let cursor;
  do {
    const page = await list({ limit: 1000, cursor });
    items.push(...page.blobs.filter((b) => /\.json$/.test(b.pathname) && !EXCLUDED.test(b.pathname)));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && items.length < 20000);
  let copied = 0;
  const failed = [];
  const keptNewer = [];
  for (let i = 0; i < items.length; i += 20) {
    const rows = [];
    await Promise.all(items.slice(i, i + 20).map(async (b) => {
      try {
        const r = await get(b.pathname, { access: 'public', useCache: false });
        if (!r || r.statusCode !== 200) throw new Error('unreadable');
        rows.push({ key: b.pathname, data: JSON.parse(await new Response(r.stream).text()), updated_at: new Date(b.uploadedAt).toISOString() });
      } catch { failed.push(b.pathname); }
    }));
    for (const row of rows) {
      const existing = await rest('GET', `?key=eq.${enc(row.key)}&select=data`);
      const there = Array.isArray(existing) && existing[0] ? existing[0].data : null;
      if (there && row.key === MERGE_ONLY) {
        await rest('POST', '?on_conflict=key', [{ key: row.key, data: mergeListings(row.data, there), updated_at: new Date().toISOString() }], { Prefer: 'resolution=merge-duplicates,return=minimal' });
        copied += 1;
      } else if (there) {
        keptNewer.push(row.key);
      } else {
        await rest('POST', '?on_conflict=key', [row], { Prefer: 'resolution=ignore-duplicates,return=minimal' });
        copied += 1;
      }
    }
  }
  return { found: items.length, copied, keptNewer, failed };
}

/** A quick health check for the admin card: can we read the main document from the active store? */
export async function storeStatus() {
  const out = { store: storeName(), supabaseKeys: supabaseReady(), switchOn: env('STORE') === 'supabase', second: hasTwo() };
  if (hasTwo()) { try { await rest('GET', '?select=key&limit=1', undefined, {}, routed()[0]); out.secondOk = true; } catch (err) { out.secondOk = false; out.secondError = String(err?.message || err).slice(0, 160); } }
  try { out.siteData = !!(await getDoc('site-data.json')); out.readOk = true; } catch (err) { out.readOk = false; out.error = String(err?.message || err).slice(0, 160); }
  return out;
}

/** Admin meter (only when asked): documents and file sizes in each Supabase project, so the free 500 MB / 1 GB limits can be watched. */
export async function storeUsage() {
  const projects = hasTwo() ? [['A', ''], ['B', routed()[0]]] : [['A', '']];
  const out = [];
  for (const [name, route] of projects) {
    const o = { name };
    try {
      const { base, key } = projOf(route);
      const r = await fetch(`${base}/rest/v1/docs?select=key&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}`, Prefer: 'count=exact' }, signal: AbortSignal.timeout(TIMEOUT_MS) });
      const m = /\/(\d+)$/.exec(r.headers.get('content-range') || '');
      o.docs = m ? Number(m[1]) : null;
    } catch { o.docs = null; }
    o.files = 0; o.bytes = 0; o.ok = true;
    let calls = 0;
    const walk = async (bucket, prefix, depth) => {
      for (let offset = 0; calls < 60; offset += 1000) {
        calls += 1;
        const r = await fetch(`${sbBase(route)}/storage/v1/object/list/${bucket}`, {
          method: 'POST', headers: { ...sbAuth(route), 'Content-Type': 'application/json' },
          body: JSON.stringify({ prefix, limit: 1000, offset }), signal: AbortSignal.timeout(TIMEOUT_MS)
        });
        if (r.status === 404 || r.status === 400) return; // bucket not made yet
        if (!r.ok) throw new Error(`list ${r.status}`);
        const items = await r.json();
        for (const it of items) {
          if (it.id) { o.files += 1; o.bytes += Number(it.metadata?.size) || 0; }
          else if (depth < 3 && calls < 60) await walk(bucket, `${prefix}${it.name}/`, depth + 1);
        }
        if (items.length < 1000) return;
      }
    };
    try { await walk(BUCKET, '', 0); await walk(BOOKS_BUCKET, '', 0); await walk(PAID_BUCKET, '', 0); } catch (err) { o.ok = false; o.error = String(err?.message || err).slice(0, 100); }
    out.push(o);
  }
  return out;
}


// ---------- pictures ----------
// STORE=supabase: Supabase Storage, public bucket `images` (made on first use). Otherwise Vercel Blob.
// Old pictures keep working: delImages() understands both kinds of address.
const BUCKET = 'images';
const PUBLIC_MARK = `/storage/v1/object/public/${BUCKET}/`;
const sbBase = (route = '') => projOf(route).base;
const sbAuth = (route = '') => ({ apikey: projOf(route).key, Authorization: `Bearer ${projOf(route).key}` });

async function ensureBucket(route = '') {
  const r = await fetch(`${sbBase(route)}/storage/v1/bucket`, {
    method: 'POST', headers: { ...sbAuth(route), 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: BUCKET, name: BUCKET, public: true, file_size_limit: 3145728, allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp'] }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!r.ok && r.status !== 409) { const t = await r.text().catch(() => ''); if (!/already exists|Duplicate/i.test(t)) throw new Error(`Supabase bucket ${r.status}: ${t.slice(0, 120)}`); }
}

/** Stores a picture and returns its public address. `kind` is only for the Blob write meter. */
export async function putImage(path, buf, contentType, kind = 'ad') {
  if (!isSupabase()) {
    await countBlob(kind, 1);
    const blob = await put(path, buf, { access: 'public', addRandomSuffix: true, contentType, cacheControlMaxAge: 31536000 });
    return blob.url;
  }
  const key = path.replace(/(\.\w+)?$/, `-${randomBytes(4).toString('hex')}$1`);
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const r = await fetch(`${sbBase(path)}/storage/v1/object/${BUCKET}/${key}`, {
      method: 'POST', headers: { ...sbAuth(path), 'Content-Type': contentType, 'cache-control': 'max-age=31536000', 'x-upsert': 'false' },
      body: buf, signal: AbortSignal.timeout(20000)
    });
    if (r.ok) return `${sbBase(path)}${PUBLIC_MARK}${key}`;
    const t = await r.text().catch(() => '');
    if (attempt === 0 && /bucket not found/i.test(t)) { await ensureBucket(path); continue; }
    throw new Error(`Supabase upload ${r.status}: ${t.slice(0, 160)}`);
  }
  throw new Error('Supabase upload failed');
}

// ---------- book PDFs ----------
// A PDF can be bigger than the 4.5 MB a Vercel function accepts, so the browser uploads it straight to Supabase
// Storage with a one-time signed URL made here (public bucket `books`, made on first use). Needs STORE=supabase.
const BOOKS_BUCKET = 'books';
const BOOKS_MARK = `/storage/v1/object/public/${BOOKS_BUCKET}/`;

async function ensureBooksBucket(route = '') {
  const r = await fetch(`${sbBase(route)}/storage/v1/bucket`, {
    method: 'POST', headers: { ...sbAuth(route), 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: BOOKS_BUCKET, name: BOOKS_BUCKET, public: true, file_size_limit: 52428800 }),
    signal: AbortSignal.timeout(TIMEOUT_MS)
  });
  if (!r.ok && r.status !== 409) { const t = await r.text().catch(() => ''); if (!/already exists|Duplicate/i.test(t)) throw new Error(`Supabase bucket ${r.status}: ${t.slice(0, 120)}`); }
}

/** One-time upload address for a PDF: { uploadUrl, publicUrl }. Throws when Supabase is not the active store. */
export async function signBookUpload() {
  if (!isSupabase()) throw new Error('NOT_SUPABASE');
  const key = `book-${Date.now().toString(36)}-${randomBytes(4).toString('hex')}.pdf`;
  const route = `books/${key}`; // lands in the second project when it is set up (see top of file)
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const r = await fetch(`${sbBase(route)}/storage/v1/object/upload/sign/${BOOKS_BUCKET}/${key}`, {
      method: 'POST', headers: { ...sbAuth(route), 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    const t = await r.text().catch(() => '');
    if (r.ok) {
      let rel = '';
      try { rel = JSON.parse(t).url || ''; } catch { /* ignore */ }
      if (!rel) throw new Error('Supabase sign: no url');
      const uploadUrl = /^https?:/.test(rel) ? rel : `${sbBase(route)}/storage/v1${rel.startsWith('/') ? '' : '/'}${rel}`;
      return { uploadUrl, publicUrl: `${sbBase(route)}${BOOKS_MARK}${key}` };
    }
    if (attempt === 0 && /bucket not found/i.test(t)) { await ensureBooksBucket(route); continue; }
    throw new Error(`Supabase sign ${r.status}: ${t.slice(0, 160)}`);
  }
  throw new Error('Supabase sign failed');
}

/** Removes a book PDF from our own bucket (links to other sites are ignored). Never throws. */
export async function delBookFile(url) {
  const i = typeof url === 'string' ? url.indexOf(BOOKS_MARK) : -1;
  if (i < 0 || !supabaseReady()) return;
  const route = hasTwo() && url.startsWith(env('SUPABASE2_URL').replace(/\/+$/, '')) ? 'books/' : '';
  try {
    await fetch(`${sbBase(route)}/storage/v1/object/${BOOKS_BUCKET}`, { method: 'DELETE', headers: { ...sbAuth(route), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [decodeURIComponent(url.slice(i + BOOKS_MARK.length).split('?')[0])] }), signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch { /* ignore */ }
}

// ---------- PDFs of paid books: a PRIVATE bucket, no public address (api/_paidbooks.js) ----------
const PAID_BUCKET = 'paidbooks';
const PAID_ROUTE = 'books/'; // the second project when it is set up, like the free PDFs
async function paidPost(path, body) {
  const r = await fetch(`${sbBase(PAID_ROUTE)}/storage/v1/${path}`, { method: 'POST', headers: { ...sbAuth(PAID_ROUTE), 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS) });
  return { ok: r.ok, status: r.status, text: await r.text().catch(() => '') };
}
const paidUrl = (rel) => (/^https?:/.test(rel) ? rel : `${sbBase(PAID_ROUTE)}/storage/v1${rel.startsWith('/') ? '' : '/'}${rel}`);
/** One-time upload address: { uploadUrl, file }. */
export async function signPaidUpload() {
  const file = `paid-${Date.now().toString(36)}-${randomBytes(8).toString('hex')}.pdf`;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const r = await paidPost(`object/upload/sign/${PAID_BUCKET}/${file}`, {});
    if (r.ok) { const rel = JSON.parse(r.text).url; if (!rel) throw new Error('Supabase sign: no url'); return { uploadUrl: paidUrl(rel), file }; }
    if (attempt === 0 && /bucket not found/i.test(r.text)) {
      const m = await paidPost('bucket', { id: PAID_BUCKET, name: PAID_BUCKET, public: false, file_size_limit: 52428800 });
      if (m.ok || m.status === 409 || /already exists|Duplicate/i.test(m.text)) continue;
    }
    throw new Error(`Supabase sign ${r.status}: ${r.text.slice(0, 160)}`);
  }
  throw new Error('Supabase sign failed');
}
/** A download address that stops working after 10 minutes. */
export async function signPaidDownload(file) {
  const r = await paidPost(`object/sign/${PAID_BUCKET}/${file}`, { expiresIn: 600 });
  const rel = r.ok ? JSON.parse(r.text).signedURL : '';
  if (!rel) throw new Error(`Supabase download sign ${r.status}: ${r.text.slice(0, 160)}`);
  return paidUrl(rel);
}
/** Never throws. */
export async function delPaidFile(file) {
  if (!file || !supabaseReady()) return;
  try { await fetch(`${sbBase(PAID_ROUTE)}/storage/v1/object/${PAID_BUCKET}`, { method: 'DELETE', headers: { ...sbAuth(PAID_ROUTE), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: [file] }), signal: AbortSignal.timeout(TIMEOUT_MS) }); } catch { /* a leftover file is private and harmless */ }
}

/** Removes pictures by address (Supabase Storage or Vercel Blob). Never throws; a leftover picture is harmless. */
export async function delImages(urls) {
  const list_ = (urls || []).filter((u) => typeof u === 'string' && /^https?:\/\//.test(u));
  const sbPaths = [];
  const secondPaths = [];
  const blobUrls = [];
  const secondBase = hasTwo() ? env('SUPABASE2_URL').replace(/\/+$/, '') : '\u0000';
  list_.forEach((u) => {
    const i = u.indexOf(PUBLIC_MARK);
    if (i < 0) { blobUrls.push(u); return; }
    const rel = decodeURIComponent(u.slice(i + PUBLIC_MARK.length).split('?')[0]);
    (u.startsWith(secondBase) ? secondPaths : sbPaths).push(rel);
  });
  if (sbPaths.length && supabaseReady()) {
    try {
      await fetch(`${sbBase()}/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: { ...sbAuth(), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: sbPaths }), signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch { /* ignore */ }
  }
  if (secondPaths.length && hasTwo()) {
    const r2 = routed()[0] || '';
    try {
      await fetch(`${sbBase(r2)}/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: { ...sbAuth(r2), 'Content-Type': 'application/json' }, body: JSON.stringify({ prefixes: secondPaths }), signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch { /* ignore */ }
  }
  await Promise.all(blobUrls.map((u) => del(u).catch(() => {})));
}
