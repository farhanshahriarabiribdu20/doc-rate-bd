// "Google দিয়ে ঢুকুন" for profiles (browser OAuth code flow, no Google libraries, nothing paid). Only with STORE=supabase AND the env
// vars GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET; without them the app hides the button. Reached as /api/rate-submissions?gl=1 (no new function).
// Redirect URI to register in Google Cloud: https://fosholnexa.com/auth/google (vercel.json rewrites it to ?gl=1).
// Flow: the app makes a random verifier v and sends {action:'start',v}; the server answers the Google URL (state = sha256(v)). The page opens it
// in the phone's browser; Google redirects to the callback (GET), which swaps the code for the id_token, keeps only a one-way id of the email
// (never the email itself) and the first name in doc gl/<state>.json. The app polls {action:'poll',v}: once Google said yes it gets {id,name,ticket};
// the ticket (doc gl/t-<ticket>.json, 15 minutes) is the proof api/_profile.js asks for on reg/login/recovery of a "g-" profile.
// The PIN and the data key still never leave the phone, so the server still cannot read the accounts.
import { createHash, randomBytes } from 'node:crypto';
import { getDoc, putDoc, delDocs, isSupabase } from './_store.js';
import { noStore, parseBody } from './_lib.js';

const sha = (s) => createHash('sha256').update(s).digest('hex');
const V_RE = /^[a-f0-9]{32}$/;
const T_RE = /^[a-f0-9]{24}$/;
const TTL = 15 * 60000;
const hits = new Map();
const tooMany = (k, max) => { const now = Date.now(); const a = (hits.get(k) || []).filter((t) => now - t < 3600000); a.push(now); hits.set(k, a); if (hits.size > 3000) hits.clear(); return a.length > max; };
const ipOf = (req) => String(req.headers?.['x-forwarded-for'] || req.headers?.['x-real-ip'] || 'unknown').split(',')[0].trim();
const cfg = () => ({ id: process.env.GOOGLE_CLIENT_ID || '', secret: process.env.GOOGLE_CLIENT_SECRET || '' });
export const googleReady = () => isSupabase() && !!(cfg().id && cfg().secret);
const redirectUri = (req) => process.env.GOOGLE_REDIRECT_URI || `https://${req.headers?.host || 'fosholnexa.com'}/auth/google`;

// proof check used by the profile handler
export async function ticketOk(id, ticket) {
  if (!T_RE.test(String(ticket || ''))) return false;
  const d = await getDoc(`gl/t-${ticket}.json`);
  return !!d && d.id === id && Date.now() - d.t < TTL;
}
export const ticketDrop = (ticket) => delDocs([`gl/t-${ticket}.json`]).catch(() => {});

// Android goes back to the app by its own address; an iPhone or a computer has none: the page itself returns to /app, which goes on by itself
const page = (res, ok, msg, req) => {
  const droid = /Android/i.test(String(req?.headers?.['user-agent'] || ''));
  const back = droid ? 'fosholnexa://auth' : '/app';
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.status(200).send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FosholNexa</title><body style="font-family:sans-serif;text-align:center;padding:48px 20px;background:#f4f8f1"><div style="font-size:56px">${ok ? '✅' : '⚠️'}</div><h2 style="color:${ok ? '#1b5e20' : '#b71c1c'}">${msg}</h2><p>${ok ? 'এবার ফসল নেক্সা অ্যাপে ফিরে যান, সেখানে নিজে থেকেই এগোবে।' : 'অ্যাপে ফিরে আবার চেষ্টা করুন।'}</p>${ok || !droid ? `<p><a href="${back}" style="display:inline-block;background:#0f5223;color:#fff;padding:12px 22px;border-radius:24px;text-decoration:none;font-weight:bold">অ্যাপে ফিরে যান</a></p>` : ''}${ok ? `<script>try{if(window.opener)window.close()}catch(e){}setTimeout(function(){try{location.href="${back}"}catch(e){}},900)</script>` : ''}</body>`);
};

const picOf = (c) => { const u = String((c && c.picture) || ''); return /^https:\/\/[a-z0-9-]+\.googleusercontent\.com\/[\w\-\/.=%]{5,300}$/i.test(u) ? u : ''; };

async function callback(req, res) {
  const { code, state, error } = req.query || {};
  if (!googleReady()) return page(res, false, 'Google লগইন এখন চালু নেই', req);
  if (error || !V_RE.test(String(state || '')) || typeof code !== 'string' || code.length > 2000) return page(res, false, 'Google লগইন হয়নি', req);
  if (tooMany(`c${ipOf(req)}`, 300)) return page(res, false, 'অনেকবার চেষ্টা হয়েছে, একটু পরে করুন', req);
  try {
    const { id: cid, secret } = cfg();
    const r = await fetch(process.env.GOOGLE_TOKEN_URL || 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code, client_id: cid, client_secret: secret, redirect_uri: redirectUri(req), grant_type: 'authorization_code' }).toString(),
    });
    const j = await r.json().catch(() => ({}));
    // the id_token comes straight from Google over TLS in exchange for our secret, so it is trusted without checking the signature
    const p = String(j.id_token || '').split('.')[1];
    const c = p ? JSON.parse(Buffer.from(p, 'base64url').toString('utf8')) : null;
    const okIss = c && (c.iss === 'https://accounts.google.com' || c.iss === 'accounts.google.com');
    if (!r.ok || !c || !okIss || c.aud !== cid || !(c.exp * 1000 > Date.now()) || !(c.email_verified === true || c.email_verified === 'true') || !c.email) return page(res, false, 'Google লগইন যাচাই হয়নি', req);
    const id = 'g-' + sha('fn-pf-g-v1:' + String(c.email).toLowerCase().trim()).slice(0, 32);
    const name = String(c.given_name || c.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    await putDoc(`gl/${state}.json`, { id, name, pic: picOf(c), t: Date.now() });
    return page(res, true, 'Google লগইন হয়েছে', req);
  } catch (err) {
    console.error('google callback failed', err);
    return page(res, false, 'এখন সমস্যা হচ্ছে', req);
  }
}

// APK 24+: Google's own account sheet inside the app (Credential Manager) hands the phone an id_token for our web client id.
// It did not come from our own token exchange, so Google's tokeninfo endpoint checks the signature and expiry for us.
async function nativeLogin(body, ip, res) {
  if (tooMany(`n${ip}`, 300)) return res.status(429).json({ success: false, error: 'too many' });
  const tok = String(body.token || '');
  if (tok.length < 100 || tok.length > 4000 || tok.split('.').length !== 3) return res.status(400).json({ success: false, error: 'bad data' });
  const cid = cfg().id;
  const r = await fetch((process.env.GOOGLE_TOKENINFO_URL || 'https://oauth2.googleapis.com/tokeninfo') + '?id_token=' + encodeURIComponent(tok));
  const c = await r.json().catch(() => null);
  const okIss = c && (c.iss === 'https://accounts.google.com' || c.iss === 'accounts.google.com');
  if (!r.ok || !c || !okIss || c.aud !== cid || !(Number(c.exp) * 1000 > Date.now()) || !(c.email_verified === true || c.email_verified === 'true') || !c.email) return res.status(403).json({ success: false, error: 'google' });
  const id = 'g-' + sha('fn-pf-g-v1:' + String(c.email).toLowerCase().trim()).slice(0, 32);
  const name = String(c.given_name || c.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const ticket = randomBytes(12).toString('hex');
  await putDoc(`gl/t-${ticket}.json`, { id, t: Date.now() });
  return res.status(200).json({ success: true, enabled: true, id, name, pic: picOf(c), ticket });
}

export default async function handler(req, res) {
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') return callback(req, res);
  if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'method' });
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false });
  const body = parseBody(req) || {};
  const ip = ipOf(req);
  try {
    if (body.action === 'cfg') return res.status(200).json({ success: true, enabled: googleReady(), cid: googleReady() ? cfg().id : '' });
    if (!googleReady()) return res.status(200).json({ success: true, enabled: false });
    if (body.action === 'native') return nativeLogin(body, ip, res);
    if (!V_RE.test(String(body.v || ''))) return res.status(400).json({ success: false, error: 'bad data' });
    const state = sha(body.v).slice(0, 32);
    if (body.action === 'start') {
      if (tooMany(`s${ip}`, 300)) return res.status(429).json({ success: false, error: 'too many' });
      const u = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      u.search = new URLSearchParams({ client_id: cfg().id, redirect_uri: redirectUri(req), response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' }).toString();
      return res.status(200).json({ success: true, enabled: true, url: u.toString() });
    }
    if (body.action === 'poll') {
      if (tooMany(`p${ip}`, 5000)) return res.status(429).json({ success: false, error: 'too many' });
      const d = await getDoc(`gl/${state}.json`);
      if (!d) return res.status(200).json({ success: true, enabled: true, pending: true });
      if (Date.now() - d.t > TTL) { await delDocs([`gl/${state}.json`]); return res.status(200).json({ success: true, enabled: true, pending: true }); }
      const ticket = randomBytes(12).toString('hex');
      await putDoc(`gl/t-${ticket}.json`, { id: d.id, t: Date.now() });
      // the row stays until it is 15 minutes old: when the phone loses this answer (weak net, app in the background) its next poll must
      // still succeed. Only the phone that knows the secret verifier can ask.
      return res.status(200).json({ success: true, enabled: true, id: d.id, name: d.name, pic: d.pic || '', ticket });
    }
    return res.status(400).json({ success: false, error: 'unknown action' });
  } catch (err) {
    console.error('google failed', err);
    return res.status(500).json({ success: false, error: 'failed' });
  }
}
