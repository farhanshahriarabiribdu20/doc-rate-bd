// "What's new" feed + automatic notifications. Doc `news.json`:
//   { auto:true, items:[{ id, k:'doc'|'ready'|'book'|'feed'|'note', t:<ms>, title, body, url }], last:{ doc, ready, book, feed } , v }
// The Android app asks GET /api/gallery?news=1 (edge cached) every ~20 min in the background and shows a notification for
// every item newer than the last one it saw; website subscribers get the same item as a Web Push right away.
// Writes: 1 per announced item (Supabase: free; Blob: counted as 'news', admin-side so never blocked). Throttled so a
// day with many publishes cannot spam people: a rate item at most every 2 h per kind (a new report date is immediate).
import { sendFcm } from './_fcm.js';
import { readFresh, writeFresh } from './_fresh.js';
import { sendToAll } from './_push.js';

export const NEWS_PATH = 'news.json';
const MAX_ITEMS = 20;
const GAP = { doc: 2 * 3600e3, ready: 2 * 3600e3, book: 0, feed: 3 * 3600e3, note: 0 };
const PUSH_KIND = { doc: 'doc', ready: 'ready', book: 'news', feed: 'news', note: 'news' };
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

export async function readNews() {
  const d = await readFresh(NEWS_PATH);
  return { auto: d?.auto !== false, items: Array.isArray(d?.items) ? d.items : [], last: d?.last && typeof d.last === 'object' ? d.last : {}, v: Number(d?.v) || 0 };
}

export async function setAuto(on) {
  const n = await readNews();
  await writeFresh(NEWS_PATH, { auto: !!on, items: n.items, last: n.last }, n.v);
  return !!on;
}

/**
 * Add one item and push it. `immediate` skips the time gap. `manual` (admin announcement) ignores the auto switch.
 * Never throws: publishing rates / books must not fail because a notification failed.
 */
export async function announce({ k, title, body, url, immediate = false, manual = false }) {
  try {
    const n = await readNews();
    if (!manual && !n.auto) return { skipped: 'off' };
    const now = Date.now();
    if (!manual && !immediate && now - (Number(n.last[k]) || 0) < (GAP[k] ?? 0)) return { skipped: 'gap' };
    const item = { id: `n${now.toString(36)}${Math.random().toString(36).slice(2, 5)}`, k, t: now, title: clip(title, 80), body: clip(body, 160), url: /^\/[^\s\\/]/.test(url || '') || url === '/' ? url : '/' };
    const items = [item, ...n.items].slice(0, MAX_ITEMS);
    await writeFresh(NEWS_PATH, { auto: n.auto, items, last: { ...n.last, [k]: now } }, n.v, 'news');
    let push = null;
    try { push = await sendToAll({ kind: PUSH_KIND[k] || 'news', title: item.title, body: item.body, url: item.url, budgetMs: 4000 }); } catch (err) { console.error('news push failed', err); }
    // Android app: instant Firebase message (topic "news"); `open` = which screen the tap opens
    try { await sendFcm('news', { title: item.title, body: item.body, id: item.id, open: ['doc', 'ready', 'book', 'feed'].includes(k) ? k : '' }); } catch (err) { console.error('news fcm failed', err); }
    return { ok: true, item, push };
  } catch (err) {
    console.error('announce failed', err);
    return { error: true };
  }
}
