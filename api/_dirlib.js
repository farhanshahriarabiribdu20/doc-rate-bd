// Small helpers shared by the directory (api/_dir.js) and the in-app messages (api/_dm.js).
import { createHash } from 'node:crypto';
import { getDoc } from './_store.js';

export const clean = (v, n) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
export const dtOf = (v) => String(v || '').replace(/[^\p{L}\p{M} ]/gu, '').trim().slice(0, 20);
export const phOf = (v) => { const p = String(v || '').replace(/\D/g, ''); return /^01[3-9]\d{8}$/.test(p) ? p : ''; };
/** Public id of a profile in the directory and the message boxes: the profile id itself is never published. */
export const pubId = (profileId) => `p-${createHash('sha256').update(`fn-dir:${profileId}`).digest('hex').slice(0, 16)}`;
export const maskPhone = (p) => (phOf(p) ? `${p.slice(0, 4)}••••${p.slice(-2)}` : '');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const PID_RE = /^(g-)?[a-f0-9]{32}$/;
const TOK_RE = /^[a-f0-9]{64}$/;

/** The stored profile when `id` + `auth` (the phone's own token) are right, else null. Read only: no lock-out bookkeeping here. */
export async function authProfile(id, token) {
  if (!PID_RE.test(String(id || '')) || !TOK_RE.test(String(token || ''))) return null;
  const doc = await getDoc(`pf/${id}.json`);
  if (!doc || !doc.s || !doc.a) return null;
  const a = Buffer.from(sha(token + doc.s));
  const b = Buffer.from(String(doc.a));
  const { timingSafeEqual } = await import('node:crypto');
  return a.length === b.length && timingSafeEqual(a, b) ? doc : null;
}
