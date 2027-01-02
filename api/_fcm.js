// Instant notifications (chat, new rates/news, new market ads) for the Android app through Firebase Cloud Messaging (free). One data message goes to the topic "chat"
// (every phone that turned chat notifications on subscribes in the APK, see FcmService.java), so one request reaches everybody and
// no token list is stored or written. Needs env FCM_SERVICE_ACCOUNT (the service account JSON from Firebase -> Project settings ->
// Service accounts). Without it nothing happens. Never throws.
import { createSign } from 'crypto';

let cached = { token: '', exp: 0 };
const b64u = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');

async function accessToken(sa) {
  if (cached.token && Date.now() < cached.exp - 60000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const head = b64u({ alg: 'RS256', typ: 'JWT' });
  const claim = b64u({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = createSign('RSA-SHA256').update(`${head}.${claim}`).sign(sa.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${head}.${claim}.${sig}`,
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`fcm token: ${j.error || r.status}`);
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in || 3600) * 1000 };
  return cached.token;
}

/** Night in Dhaka (23:00-07:00): nothing goes to everybody then. */
export const quiet = (ms = Date.now()) => { const h = new Date(ms + 6 * 3600e3).getUTCHours(); return h >= 23 || h < 7; };
// Phones whose bell is off join this topic (app-src/chat.js `noteMute`): the Android side can not leave "news" / "market" by itself.
const MUTE = 'u-mute-all';

/** data: strings only (title, body, d = sender mark, to = mark of the person whose question was answered).
 *  any: more topics that also get it (one message per phone, at most 5 topics in all together with the left-out ones).
 *  except: phones that joined this topic are left out. ttl: seconds Firebase keeps it for a phone that is offline. key: only the newest of this key is kept. */
export async function sendFcm(topic, data, except = '', { ttl = 6 * 3600, key = '', any = [] } = {}) {
  try {
    const raw = process.env.FCM_SERVICE_ACCOUNT;
    if (!raw) return false;
    const sa = JSON.parse(raw);
    const tok = await accessToken(sa);
    const clean = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v ?? '')]));
    const one = (t) => `'${t}' in topics`;
    const not = [topic === 'news' || topic === 'market' ? MUTE : '', except].filter(Boolean);
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tok}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { ...(not.length || any.length ? { condition: [any.length ? `(${[topic, ...any].map(one).join(' || ')})` : one(topic), ...not.map((t) => `!(${one(t)})`)].join(' && ') } : { topic }), data: clean, android: { priority: 'HIGH', ttl: `${ttl}s`, ...(key ? { collapse_key: key } : {}) } } }),
    });
    if (!r.ok) console.error('fcm send', r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (err) { console.error('fcm failed', err); return false; }
}

/** chat messages (topic "chat"). `except` = the personal topic of the person who has just been told separately. */
// No collapse key: Firebase lets only 20 collapsible messages through at once and then one every 3 minutes, a lively chat would arrive late.
export const sendChatFcm = (data, except) => sendFcm('chat', data, except, { ttl: 2 * 3600 });
