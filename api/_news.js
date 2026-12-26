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
export async function announce({ k, title, body, url, immediate = false, manual = false, oncePerDay = false }) {
  try {
    const n = await readNews();
    if (!manual && !n.auto) return { skipped: 'off' };
    const now = Date.now();
    const firstToday = oncePerDay && dhakaDay(Number(n.last[k]) || 0) !== dhakaDay(now);
    if (!manual && !immediate && !firstToday && now - (Number(n.last[k]) || 0) < (GAP[k] ?? 0)) return { skipped: 'gap' };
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

const dhakaDay = (ms) => new Date(ms + 6 * 3600e3).toISOString().slice(0, 10);
/** JSON with sorted keys. Supabase (jsonb) gives objects back in another key order, so plain JSON.stringify calls equal lists different. */
export const stable = (x) => JSON.stringify(x ?? null, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((q) => [q, v[q]])) : v));

// The two rate notifications. The title is fixed here by kind and never comes from a form, so a ready-bird rate can not go out as a chick rate.
const RATE = {
  doc: { title: '🐥 আজকের বাচ্চার (DOC) রেট এসেছে', url: '/?tab=doc', other: /রেডি|ready/i },
  ready: { title: '🐔 আজকের রেডি মুরগির রেট এসেছে', url: '/?tab=ready', other: /বাচ্চা|ডিওসি|doc|chick/i }
};
const NAMES = { broiler: 'ব্রয়লার', sonali: 'সোনালী', color: 'কালার', colorBird: 'কালার', layer: 'লেয়ার', cock: 'কক' };
/** "ব্রয়লার ৳১৫০ · সোনালী ৳২৫০" from {broiler:150, sonali:250}; egg fields are left out. */
export const priceLine = (r) => Object.entries(NAMES).filter(([k]) => r?.[k] > 0).map(([k, name]) => `${name} ৳${Number(r[k]).toLocaleString('bn-BD')}`).join(' · ');

/**
 * One notification for one kind of rate ('doc' | 'ready'), to the app and to web subscribers of that kind. The first of a day goes at once, later
 * ones of the same kind only after 2 h, whatever the source (price boxes, picture, list). `manual` = the admin pressed "send now".
 * A text about the other kind (an old caption left in the box) is dropped.
 */
export async function announceRate(kind, { body = '', manual = false } = {}) {
  const c = RATE[kind];
  if (!c) return { error: true };
  const text = clip(body, 160);
  return announce({ k: kind, title: c.title, body: text && !c.other.test(text) ? text : 'নতুন রেট দেখুন', url: c.url, manual, oncePerDay: true });
}
