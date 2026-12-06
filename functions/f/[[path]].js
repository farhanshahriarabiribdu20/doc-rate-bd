// Pictures and book PDFs through our own domain, cached at the Cloudflare edge.
//   /f/a/<bucket>/<file>  -> Supabase project A  (SUPABASE_URL)
//   /f/b/<bucket>/<file>  -> Supabase project B  (SUPABASE2_URL)
// Only the public buckets `images` and `books`. A cache hit costs no Supabase download (egress); a miss fetches once per
// Cloudflare data centre. File names carry a random suffix and are never overwritten, so a cached copy is always right;
// it is kept 7 days so a deleted file disappears from the edge soon after. Range requests (PDF viewers) go straight to Supabase.
const BUCKETS = new Set(['images', 'books']);
const KEEP = 604800;

export async function onRequest(ctx) {
  const { request, env } = ctx;
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
  const parts = (Array.isArray(ctx.params.path) ? ctx.params.path : [ctx.params.path || '']).join('/').split('/');
  const [proj, bucket, ...rest] = parts;
  const base = String(proj === 'a' ? env.SUPABASE_URL : proj === 'b' ? env.SUPABASE2_URL : '').trim().replace(/\/+$/, '');
  const file = rest.join('/');
  if (!base || !BUCKETS.has(bucket) || !file || file.split('/').some((s) => s === '..' || s === '.')) return new Response('Not found', { status: 404 });

  const origin = `${base}/storage/v1/object/public/${bucket}/${file}`;
  const url = new URL(request.url);
  const cacheKey = new Request(`${url.origin}${url.pathname}`, { method: 'GET' });
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const head = request.method === 'HEAD';

  if (request.headers.get('range')) {
    const r = await fetch(origin, { headers: { range: request.headers.get('range') } });
    return new Response(head ? null : r.body, { status: r.status, headers: r.headers });
  }
  if (cache) {
    const hit = await cache.match(cacheKey);
    if (hit) return head ? new Response(null, { status: 200, headers: hit.headers }) : hit;
  }
  const r = await fetch(origin);
  if (!r.ok) return new Response('Not found', { status: r.status === 404 ? 404 : 502, headers: { 'cache-control': 'no-store' } });
  const headers = new Headers();
  ['content-type', 'content-length', 'etag', 'last-modified'].forEach((h) => { if (r.headers.get(h)) headers.set(h, r.headers.get(h)); });
  headers.set('cache-control', `public, max-age=${KEEP}`);
  headers.set('accept-ranges', 'bytes');
  headers.set('x-content-type-options', 'nosniff');
  const out = new Response(r.body, { status: 200, headers });
  if (cache && !head) {
    const copy = out.clone();
    if (typeof ctx.waitUntil === 'function') ctx.waitUntil(cache.put(cacheKey, copy)); else await cache.put(cacheKey, copy);
  }
  return head ? new Response(null, { status: 200, headers }) : out;
}
