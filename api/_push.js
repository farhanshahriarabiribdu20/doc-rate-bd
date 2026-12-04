// Web Push ("নতুন রেট এসেছে" notifications). Used by api/gallery.js?push=1 (no new function: Hobby limit is 12).
//
// Keys (VAPID): VAPID_PUBLIC_KEY + VAPID_PRIVATE_KEY (+ optional VAPID_SUBJECT) from the environment, otherwise - with
// STORE=supabase only - a pair is made once and kept in the closed Supabase doc `push-keys.json` (never in public Blob).
// Subscribers: one small doc `push-subs.json` { subs:[{ e: endpoint, p: p256dh, a: auth, k:['doc','ready'], t: time }] }.
// Writes: 1 per NEW subscriber / unsubscribe / changed choice (Blob mode: counted, budget kind `push`); sending a
// notification writes nothing except one cleanup write when dead subscriptions were found.
import webpush from 'web-push';
import { createHash } from 'node:crypto';
import { getDoc, putDoc, isSupabase } from './_store.js';
import { readFresh, writeFresh } from './_fresh.js';
import { allow } from './_budget.js';

const env = (k) => String(process.env[k] || '').trim();
const SUBS_PATH = 'push-subs.json';
const KEYS_PATH = 'push-keys.json';
export const MAX_SUBS = 3000;
const KINDS = ['doc', 'ready', 'news', 'chat'];
const DEFAULT_KINDS = ['doc', 'ready', 'news']; // a subscription with no clear choice never gets chat notifications
/** The one-way mark of a phone (same one the rate chat stores with a message). */
export const devHash = (raw) => createHash('sha256').update(`fn-chat:${raw}`).digest('hex').slice(0, 8);

// only the browsers' own push services (a visitor must not be able to make the server call any address)
const HOST_OK = /(^|\.)(googleapis\.com|push\.apple\.com|mozilla\.com|mozaws\.net|notify\.windows\.com)$/i;
const endpointOk = (e) => {
  try {
    const u = new URL(String(e));
    if (u.protocol === 'https:' && HOST_OK.test(u.hostname)) return String(e).length <= 700;
    return !process.env.VERCEL && u.hostname === '127.0.0.1' && String(e).length <= 700; // local tests only
  } catch { return false; }
};

let keys = null;
/** { publicKey, privateKey } or null when push is not set up. Throws when the store cannot be read. */
export async function getKeys() {
  if (keys) return keys;
  const publicKey = env('VAPID_PUBLIC_KEY');
  const privateKey = env('VAPID_PRIVATE_KEY');
  if (publicKey && privateKey) return (keys = { publicKey, privateKey });
  if (!isSupabase()) return null;
  let d = await getDoc(KEYS_PATH);
  if (!d?.publicKey || !d?.privateKey) {
    const made = webpush.generateVAPIDKeys();
    await putDoc(KEYS_PATH, made);
    d = (await getDoc(KEYS_PATH)) || made; // read back: if two requests raced, everybody uses what was stored
  }
  return (keys = { publicKey: d.publicKey, privateKey: d.privateKey });
}

const readSubs = async () => {
  const d = await readFresh(SUBS_PATH);
  return { subs: Array.isArray(d?.subs) ? d.subs : [], v: Number(d?.v) || 0 };
};

const cleanKinds = (k) => {
  const out = KINDS.filter((x) => Array.isArray(k) && k.includes(x));
  return out.length ? out : [...DEFAULT_KINDS];
};

// light per-address limit for the public subscribe call (resets when the function instance is recycled)
const hits = new Map();
const tooMany = (ip) => {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 3600_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 2000) hits.clear();
  return arr.length > 12;
};

/** Public: add / change / remove one browser's subscription. */
export async function subscribe(body, ip) {
  const k = await getKeys();
  if (!k) return { status: 503, error: 'নোটিফিকেশন এখনো চালু করা হয়নি' };
  if (tooMany(ip)) return { status: 429, error: 'একটু পরে আবার চেষ্টা করুন' };
  const sub = body?.sub || {};
  const endpoint = String(sub.endpoint || body?.endpoint || '');
  if (!endpointOk(endpoint)) return { status: 400, error: 'এই ব্রাউজারে নোটিফিকেশন চালু করা যাচ্ছে না' };
  const { subs, v } = await readSubs();
  const i = subs.findIndex((s) => s.e === endpoint);

  if (body.action === 'unsubscribe') {
    if (i < 0) return { ok: true };
    subs.splice(i, 1);
    await writeFresh(SUBS_PATH, { subs }, v, 'push');
    return { ok: true };
  }

  const p = String(sub.keys?.p256dh || '');
  const a = String(sub.keys?.auth || '');
  if (!/^[A-Za-z0-9_-]{20,200}$/.test(p) || !/^[A-Za-z0-9_-]{8,60}$/.test(a)) return { status: 400, error: 'সাবস্ক্রিপশনটি সঠিক নয়' };
  const kinds = cleanKinds(body.kinds);
  const d = /^[a-z0-9]{16,40}$/.test(String(body.dev || '')) ? devHash(body.dev) : ''; // which phone (the chat answers its own questions)
  if (i >= 0 && subs[i].p === p && subs[i].a === a && subs[i].k.join() === kinds.join() && (subs[i].d || '') === d) return { ok: true, total: subs.length }; // nothing changed: no write
  if (i < 0 && subs.length >= MAX_SUBS) return { status: 400, error: 'এই মুহূর্তে নতুন সদস্য নেওয়া যাচ্ছে না' };
  if (!isSupabase()) { // Blob free plan: writes are limited; Supabase writes are free
    const gate = await allow('push');
    if (!gate.ok) return { status: 429, error: gate.error };
  }
  const item = { e: endpoint, p, a, k: kinds, n: 1, t: i >= 0 ? subs[i].t : Date.now(), ...(d ? { d } : {}) }; // n:1 = chose among the three kinds (older records had two: they still get news)
  if (i >= 0) subs[i] = item; else subs.push(item);
  await writeFresh(SUBS_PATH, { subs }, v, 'push');
  return { ok: true, total: subs.length };
}

/** Admin: how many people get notifications. */
export async function stats() {
  const { subs } = await readSubs();
  return { total: subs.length, doc: subs.filter((s) => s.k.includes('doc')).length, ready: subs.filter((s) => s.k.includes('ready')).length, news: subs.filter(wantsNews).length, chat: subs.filter((s) => s.k.includes('chat')).length };
}

const wantsNews = (s) => s.k.includes('news') || !s.n;
const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

/** Admin: send one notification to everybody who chose `kind` ('doc' | 'ready' | 'all'). */
export async function sendToAll({ kind, title, body, url, budgetMs = 8000, only, tag }) {
  const k = await getKeys();
  if (!k) return { status: 503, error: 'নোটিফিকেশন চালু নেই (Supabase স্টোর বা VAPID কী লাগবে)' };
  const { subs, v } = await readSubs();
  let target = kind === 'news' ? subs.filter(wantsNews) : KINDS.includes(kind) ? subs.filter((s) => s.k.includes(kind)) : subs.filter((s) => !s.k.includes('chat') || s.k.length > 1);
  if (typeof only === 'function') target = target.filter(only); // e.g. one phone, or everybody except the sender
  const path = String(url || '/');
  const payload = JSON.stringify({
    title: clip(title, 80) || 'ফসলনেক্সা',
    body: clip(body, 160),
    url: path.startsWith('/') && !path.startsWith('//') && !/[\s\\]/.test(path) ? path.slice(0, 120) : '/',
    tag: tag ? clip(tag, 60) : kind === 'news' ? `fn-news-${Date.now().toString(36)}` : `fn-rate-${KINDS.includes(kind) ? kind : 'all'}` // a newer rate replaces the older notification
  });
  const opts = {
    vapidDetails: { subject: env('VAPID_SUBJECT') || 'https://fosholnexa.com', publicKey: k.publicKey, privateKey: k.privateKey },
    TTL: 6 * 3600, urgency: 'high', timeout: 6000
  };
  const dead = new Set();
  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const deadline = Date.now() + budgetMs; // a Vercel function must answer in ~10 s
  for (let i = 0; i < target.length; i += 80) {
    if (Date.now() > deadline) { skipped = target.length - i; break; }
    const chunk = target.slice(i, i + 80);
    const results = await Promise.allSettled(chunk.map((s) => webpush.sendNotification({ endpoint: s.e, keys: { p256dh: s.p, auth: s.a } }, payload, opts)));
    results.forEach((r, j) => {
      if (r.status === 'fulfilled') sent += 1;
      else {
        failed += 1;
        const code = r.reason?.statusCode;
        if (code === 404 || code === 410) dead.add(chunk[j].e); // browser removed it: forget it
      }
    });
  }
  if (dead.size) {
    try { await writeFresh(SUBS_PATH, { subs: subs.filter((s) => !dead.has(s.e)) }, v, 'push'); } catch (err) { console.error('push cleanup failed', err); }
  }
  return { ok: true, total: target.length, sent, failed, removed: dead.size, skipped };
}
