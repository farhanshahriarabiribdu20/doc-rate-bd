// Cloudflare Pages Functions entry: runs the same Vercel-style handlers in api/*.js (req, res) unchanged.
// One catch-all function = one Worker for every /api/<name> route. Needs the `nodejs_compat` flag (wrangler.toml).
import adminLogin from '../api/admin-login.js';
import feedback from '../api/feedback.js';
import gallery from '../api/gallery.js';
import liveVisitors from '../api/live-visitors.js';
import market from '../api/market.js';
import rateDays from '../api/rate-days.js';
import rateSubmissions from '../api/rate-submissions.js';
import rateTrend from '../api/rate-trend.js';
import seo from '../api/seo.js';
import siteData from '../api/site-data.js';
import siteHistory from '../api/site-history.js';
import telegram from '../api/telegram.js';

const HANDLERS = {
  'admin-login': adminLogin, feedback, gallery, 'live-visitors': liveVisitors, market, 'rate-days': rateDays,
  'rate-submissions': rateSubmissions, 'rate-trend': rateTrend, seo, 'site-data': siteData, 'site-history': siteHistory, telegram
};

// Pictures and PDFs are shown through /f/... (functions/f/[[path]].js) so Cloudflare caches them. Stored data keeps the real
// Supabase addresses: GET answers are rewritten on the way out, and any /f/... address sent back in a request body is turned
// back into the real one on the way in (so an admin edit never stores the proxy address and deletes still find the file).
const fileMaps = (env, origin) => {
  const out = [];
  const a = String(env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const b = String(env.SUPABASE2_URL || '').trim().replace(/\/+$/, '');
  if (a) out.push([`${a}/storage/v1/object/public/`, `${origin}/f/a/`]);
  if (b) out.push([`${b}/storage/v1/object/public/`, `${origin}/f/b/`]);
  return out;
};
const swap = (text, maps, toProxy) => maps.reduce((t, [real, proxy]) => (toProxy ? t.split(real).join(proxy) : t.split(proxy).join(real)), text);

async function readBody(request, maps = []) {
  if (request.method === 'GET' || request.method === 'HEAD') return undefined;
  let text = await request.text();
  if (!text) return undefined;
  if (maps.length) text = swap(text, maps, false);
  const type = request.headers.get('content-type') || '';
  if (type.includes('json')) { try { return JSON.parse(text); } catch { return text; } }
  return text;
}

/** Runs api/<name>.js for a Pages request. `extra` adds query values (used by the rewrites /rate/:slug, /sitemap.xml, /auth/google). */
export async function runApi(name, ctx, extra = {}) {
  const { request, env } = ctx;
  const ctxWait = typeof ctx.waitUntil === 'function' ? (p) => ctx.waitUntil(p) : null;
  // handlers read configuration from process.env, as on Vercel
  if (typeof process !== 'undefined') for (const [k, v] of Object.entries(env)) if (typeof v === 'string') process.env[k] = v; // text settings only, never a binding
  const url = new URL(request.url);
  // the Android app's background check (plain Java, no browser) gets the short chat list: see jobList() in api/_chat.js
  if (name === 'rate-submissions' && url.search === '?chat=1' && /^Dalvik\//.test(request.headers.get('user-agent') || '')) url.searchParams.set('job', '1');
  const maps = fileMaps(env, url.origin);
  // Functions answers are not edge cached by themselves (unlike Vercel): public GETs that say s-maxage use the Cache API,
  // so the free limits behave as the app's notes assume (a cache miss is the only thing that reads Supabase).
  const cacheable = request.method === 'GET' && !request.headers.get('authorization') && typeof caches !== 'undefined' && caches.default;
  const cacheKey = cacheable ? new Request(url.toString(), { method: 'GET' }) : null;
  if (cacheKey) { const hit = await caches.default.match(cacheKey); if (hit) return hit; }
  for (const [k, v] of Object.entries(extra)) url.searchParams.set(k, v);
  const handler = HANDLERS[name];
  if (!handler) return new Response(JSON.stringify({ success: false, error: 'Not found' }), { status: 404, headers: { 'content-type': 'application/json' } });

  const headers = {};
  request.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
  const ip = headers['cf-connecting-ip'];
  if (ip) headers['x-forwarded-for'] = ip; // the handlers' rate limits read this (a client-sent one is replaced)
  const query = {};
  for (const [k, v] of url.searchParams) query[k] = v;
  const req = { method: request.method, url: url.pathname + url.search, query, headers, body: await readBody(request, maps), socket: { remoteAddress: ip || '' }, waitUntil: ctxWait, ai: env.AI && typeof env.AI.run === 'function' ? env.AI : null }; // ai = Workers AI binding (api/_photodx.js)

  let statusCode = 200;
  const out = new Headers();
  let payload = null;
  const res = {
    status(n) { statusCode = n; return res; },
    setHeader(k, v) { out.set(k, Array.isArray(v) ? v.join(', ') : String(v)); return res; },
    getHeader(k) { return out.get(k) ?? undefined; },
    json(obj) { if (!out.has('content-type')) out.set('content-type', 'application/json; charset=utf-8'); payload = JSON.stringify(obj); return res; },
    send(x) {
      if (x !== null && typeof x === 'object' && !(x instanceof Uint8Array) && !(x instanceof ArrayBuffer)) return res.json(x);
      payload = x ?? null; return res;
    },
    end(x) { if (x !== undefined) payload = x; return res; },
    text(x) { payload = String(x); return res; }
  };

  try {
    await handler(req, res);
  } catch (err) {
    console.error('api error', name, err);
    return new Response(JSON.stringify({ success: false, error: 'Server error' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
  if (request.method === 'GET' && typeof payload === 'string' && maps.length && /json/.test(out.get('content-type') || '')) payload = swap(payload, maps, true);
  const noBody = statusCode === 204 || statusCode === 304 || request.method === 'HEAD';
  const response = new Response(noBody ? null : payload, { status: statusCode, headers: out });
  const maxAge = /s-maxage=(\d+)/.exec(out.get('cache-control') || '');
  if (cacheKey && statusCode === 200 && maxAge && Number(maxAge[1]) > 0 && !out.has('set-cookie')) {
    const copy = response.clone();
    copy.headers.set('cache-control', `public, max-age=${maxAge[1]}`);
    if (ctxWait) ctxWait(caches.default.put(cacheKey, copy)); else await caches.default.put(cacheKey, copy);
  }
  return response;
}
