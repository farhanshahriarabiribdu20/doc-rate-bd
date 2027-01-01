// Small helpers shared by the directory (api/_dir.js) and the in-app messages (api/_dm.js).
import { phoneAny } from './_phone.js';
import { createHash } from 'node:crypto';
import { getDoc, getDocFields } from './_store.js';

export const clean = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
// a person's place: a district of Bangladesh, or "region, country" (app-src/geo.js); no digits and no dots, so no numbers or links fit in
export const dtOf = (v) => String(v || '').replace(/[^\p{L}\p{M} ,()'’-]/gu, '').replace(/ +/g, ' ').trim().slice(0, 60);
export const phOf = phoneAny;
/** Public id of a profile in the directory and the message boxes: the profile id itself is never published. */
export const pubId = (profileId) => `p-${createHash('sha256').update(`fn-dir:${profileId}`).digest('hex').slice(0, 16)}`;
export const maskPhone = (p) => (phOf(p) ? `${p.slice(0, 4)}••••${p.slice(-2)}` : '');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const PID_RE = /^(g-)?[a-f0-9]{32}$/;
const TOK_RE = /^[a-f0-9]{64}$/;

/** The stored profile when `id` + `auth` (the phone's own token) are right, else null. Read only: no lock-out bookkeeping here. */
// Light check for hot paths (chat send): reads only the few fields needed instead of the whole profile (which carries the accounts backup),
// and remembers a successful check for 5 minutes in memory. Returns {s,a,k,n,dt} or null.
const liteCache = new Map();
export async function authProfileLite(id, token) {
  if (!PID_RE.test(String(id || '')) || !TOK_RE.test(String(token || ''))) return null;
  const ck = `${id}|${sha(token)}`;
  const hit = liteCache.get(ck);
  if (hit && Date.now() - hit.at < 300000) return hit.doc;
  const doc = await getDocFields(`pf/${id}.json`, ['s', 'a', 'k', 'n', 'dt']);
  if (!doc || !doc.s || !doc.a) return null;
  const a = Buffer.from(sha(token + doc.s)); const b = Buffer.from(String(doc.a));
  const { timingSafeEqual } = await import('node:crypto');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (liteCache.size > 500) liteCache.clear();
  liteCache.set(ck, { at: Date.now(), doc });
  return doc;
}

/** The public id of a logged-in sender (for the picture beside the name), '' for everybody else. Never throws. */
export const senderId = async (id, token) => { try { return (await authProfileLite(id, token)) ? pubId(id) : ''; } catch { return ''; } };

export async function authProfile(id, token) {
  if (!PID_RE.test(String(id || '')) || !TOK_RE.test(String(token || ''))) return null;
  const doc = await getDoc(`pf/${id}.json`);
  if (!doc || !doc.s || !doc.a) return null;
  const a = Buffer.from(sha(token + doc.s));
  const b = Buffer.from(String(doc.a));
  const { timingSafeEqual } = await import('node:crypto');
  return a.length === b.length && timingSafeEqual(a, b) ? doc : null;
}
