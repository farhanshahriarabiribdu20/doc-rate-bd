// "Something new in the app" notifications for what USERS do (owner, 26 Dec 2026: every new thing sends a notification). What the admin publishes (rates, book,
// feed prices, announcements) stays in _news.js, chat messages in _chat.js, sale ads in market.js.
//   notifyNew(kind, ...)   to everybody: new community post, "কিনতে চাই" post, a rate sent by a farmer, a new dealer / paikar in the list
//   notifyOne(mark, ...)   to ONE phone, at once, every time: somebody answered your post
//   notifyProfile(pid)     to ONE profile, at once, on all its phones (Android + browser / iPhone)
//   notifyMessage(pid, ..) a private message: who wrote and what, only through the profile's secret topic or the phone's own web push
// Everybody-messages are held back so people do not switch the notifications off: one kind at most once per GAP, any two at least ANY_GAP apart (what the admin
// announced counts too), DAY_MAX a day, none between 23:00 and 07:00. New sale ads (`sell`) follow the same rules since 28 Dec 2026. What was held back is counted and told with the next one ("আরও ৩টি"). The admin's auto switch turns them off.
// Supabase only, no Blob. Cost: 2 small reads and 1 write (`activity-note.json`) per event. Never throws: posting must not fail because of a notification.
import { createHmac } from 'node:crypto';
import { getDoc, putDoc, isSupabase, queryFields } from './_store.js';
import { readNews, chicksOff } from './_news.js';
import { sendFcm, quiet } from './_fcm.js';
import { sendToAll, devHash } from './_push.js';

const PATH = 'activity-note.json'; // { last:{kind: ms}, wait:{kind: held back}, day, n }
const MIN = 60000;
const GAP = { comm: 180 * MIN, tpost: 180 * MIN, wanted: 120 * MIN, sell: 180 * MIN, chick: 120 * MIN, ready: 240 * MIN, doc: 240 * MIN, dir: 1440 * MIN };
const ANY_GAP = 60 * MIN;
const DAY_MAX = 6;
const URLS = { comm: '/app#comm', tpost: '/app#tpost', wanted: '/app#wanted', chicks: '/app#chicks', chick: '/app#chicks', ready: '/?tab=ready', doc: '/?tab=doc', dir: '/app#dir' };
const clip = (s, n) => { const t = String(s || '').replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1)}…` : t; };
const bn = (n) => Number(n).toLocaleString('bn-BD');
const topicOf = (mark) => (/^[a-f0-9]{8}$/.test(mark || '') ? `u-${mark}` : '');

/** Runs the job after the answer has gone out (Cloudflare); elsewhere waits for it. */
export async function later(req, job) {
  const p = Promise.resolve().then(job).catch((err) => console.error('activity note failed', err));
  if (typeof req.waitUntil === 'function') req.waitUntil(p); else await p;
}

/** `dev` = one-way mark of the phone that did it: that phone is left out. */
export async function notifyNew(kind, { title, body, dev = '' }) {
  if (!isSupabase() || !GAP[kind]) return { skipped: 'off' };
  if (kind === 'doc' && (await chicksOff())) return { skipped: 'off' };
  const now = Date.now();
  const local = new Date(now + 6 * 3600e3);
  const day = local.toISOString().slice(0, 10);
  const [news, d] = await Promise.all([readNews(), getDoc(PATH)]); // a failed read throws: then nothing is sent, better than a flood
  if (!news.auto) return { skipped: 'off' };
  const last = d?.last || {};
  const wait = d?.wait || {};
  const n = d?.day === day ? Number(d.n) || 0 : 0;
  const newest = Math.max(0, ...Object.values(last).map(Number), ...Object.values(news.last).map(Number));
  // the admin's own rate of this kind has just been announced: a second "rate" message would only repeat it
  const justSaid = (kind === 'ready' || kind === 'doc') && now - (Number(news.last[kind]) || 0) < GAP[kind];
  if (quiet(now) || n >= DAY_MAX || justSaid || now - (Number(last[kind]) || 0) < GAP[kind] || now - newest < ANY_GAP) {
    await putDoc(PATH, { last, wait: { ...wait, [kind]: (Number(wait[kind]) || 0) + 1 }, day, n });
    return { skipped: 'held' };
  }
  const more = Number(wait[kind]) || 0;
  await putDoc(PATH, { last: { ...last, [kind]: now }, wait: { ...wait, [kind]: 0 }, day, n: n + 1 });
  const text = clip(body, 120) + (more ? ` · আরও ${bn(more)}টি নতুন` : '');
  await Promise.all([
    sendFcm(kind === 'sell' ? 'market' : 'news', { title, body: text, id: `act-${kind}`, open: kind === 'chick' ? 'chicks' : kind }, topicOf(dev), { key: 'act' }), // same id: a newer one replaces the older on the phone
    kind === 'sell' ? null : sendToAll({ kind: kind === 'ready' || kind === 'doc' ? kind : 'news', title, body: text, url: URLS[kind], tag: `fn-act-${kind}`, budgetMs: 4000, only: (s) => !dev || s.d !== dev })
  ]);
  return { ok: true };
}

const PERSONAL_TTL = 3 * 86400; // a phone that was off still hears of an answer or a message when it comes back
/** One phone: the person whose post was answered. */
export async function notifyOne(mark, { title, body, open, id }) {
  const topic = topicOf(mark);
  if (!topic) return;
  await Promise.all([
    sendFcm(topic, { title, body: clip(body, 140), id, open }, '', { ttl: PERSONAL_TTL }),
    sendToAll({ kind: 'chat', title, body: clip(body, 140), url: URLS[open], tag: `fn-one-${id}`, budgetMs: 3000, only: (s) => s.d === mark })
  ]);
}

/** The phones a profile was last used on (the app's own usage pings): their one-way marks, newest first. Never throws. */
async function marksOf(pid) {
  try {
    const rows = await queryFields('appuse/', ['p'], { where: `data->>p=eq.${pid}`, order: 'updated_at.desc', limit: 3 });
    return rows.map((r) => devHash(r.path.slice(7, -5)));
  } catch (err) { console.error('phones of a profile not read', err); return []; }
}
const PROFILE_RE = /^p-[a-f0-9]{16}$/;
const webTo = (marks, note) => (marks.length ? sendToAll({ kind: 'chat', title: note.title, body: note.body, url: `/app#${note.open}`, tag: `fn-one-${note.id}`, budgetMs: 4000, only: (s) => marks.includes(s.d) }) : null);

/** One profile. Its phones are reached by the profile's topic and by the phone's own one (joined at every start of the app), one message per phone. */
export async function notifyProfile(pid, note) {
  if (!PROFILE_RE.test(pid)) return;
  const marks = await marksOf(pid);
  await Promise.allSettled([sendFcm(`u-${pid}`, note, '', { ttl: PERSONAL_TTL, any: marks.map((m) => `u-${m}`) }), webTo(marks, note)]);
}

/** Secret topic of a profile: given only to its own logged-in phone (answer of `inbox`), so names and texts may go through it. The public id is no secret. */
export const noteTopic = (pid) => `u-n${createHmac('sha256', String(process.env.SUPABASE_SERVICE_KEY || '')).update(`fn-note:${pid}`).digest('hex').slice(0, 30)}`;

/** A private message. Phones that have not joined the secret topic yet get the same notification without name and text. */
export async function notifyMessage(pid, { from, name, text }) {
  if (!PROFILE_RE.test(pid)) return;
  const marks = await marksOf(pid);
  const secret = noteTopic(pid);
  const note = { title: `✉️ ${clip(name, 40) || 'নতুন বার্তা'}`, body: clip(text, 140), id: `dm-${from}`, open: 'inbox' };
  await Promise.allSettled([
    sendFcm(secret, note, '', { ttl: PERSONAL_TTL }),
    sendFcm(`u-${pid}`, { title: '✉️ আপনার কাছে নতুন বার্তা এসেছে', body: 'কে লিখেছেন দেখতে চাপ দিন', id: 'dm', open: 'inbox' }, secret, { ttl: PERSONAL_TTL, any: marks.map((m) => `u-${m}`) }),
    webTo(marks, note)
  ]);
}
