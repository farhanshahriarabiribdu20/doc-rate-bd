// Browser side of the "new rate" notifications (Web Push). Everything is per browser.
import { fetchPushConfig, pushSubscription } from '../services/api';

const KEY = 'fn_push';        // { kinds:['doc','ready','news'] } while this browser is subscribed
const LATER = 'fn_push_later'; // time of "not now": the prompt stays away for a week

const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
const write = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };

export const pushSupported = () => typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
/** iPhone Safari only allows notifications once the site is added to the home screen. */
export const needsHomeScreen = () => isIOS() && !isStandalone() && !pushSupported();

export const savedKinds = () => (read(KEY)?.kinds) || null;
export const snoozed = () => { const t = Number(read(LATER)); return !!t && Date.now() - t < 7 * 864e5; };
export const snooze = () => write(LATER, Date.now());

const b64ToBytes = (s) => {
  const raw = atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

const registration = () => Promise.race([
  navigator.serviceWorker.ready,
  new Promise((_, rej) => setTimeout(() => rej(new Error('sw')), 6000))
]);

/** Current state: 'off' | 'on' | 'denied' | 'unavailable' (server not set up / browser cannot). */
export async function pushState() {
  if (!pushSupported()) return { state: 'unavailable', kinds: null };
  if (Notification.permission === 'denied') return { state: 'denied', kinds: null };
  try {
    const reg = await registration();
    const sub = await reg.pushManager.getSubscription();
    if (sub && savedKinds()) return { state: 'on', kinds: savedKinds() };
  } catch { /* fall through */ }
  const cfg = await fetchPushConfig();
  return { state: cfg.enabled ? 'off' : 'unavailable', kinds: null };
}

/** Ask permission, subscribe and tell the server. Returns { ok, error }. */
export async function enablePush(kinds) {
  if (!pushSupported()) return { ok: false, error: 'এই ব্রাউজারে নোটিফিকেশন চলে না' };
  const cfg = await fetchPushConfig();
  if (!cfg.enabled) return { ok: false, error: 'নোটিফিকেশন এখনো চালু করা হয়নি' };
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') return { ok: false, denied: perm === 'denied', error: 'অনুমতি দেওয়া হয়নি। ব্রাউজারের সেটিংস থেকে নোটিফিকেশন "Allow" করুন।' };
  try {
    const reg = await registration();
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(cfg.publicKey) });
    const r = await pushSubscription({ action: 'subscribe', sub: sub.toJSON(), kinds });
    if (!r.ok) return { ok: false, error: r.error || 'চালু করা যায়নি, আবার চেষ্টা করুন' };
    write(KEY, { kinds });
    return { ok: true };
  } catch {
    return { ok: false, error: 'চালু করা যায়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।' };
  }
}

/** Turn notifications off in this browser and on the server. */
export async function disablePush() {
  try {
    const reg = await registration();
    const sub = await reg.pushManager.getSubscription();
    if (sub) {
      await pushSubscription({ action: 'unsubscribe', sub: { endpoint: sub.endpoint } });
      await sub.unsubscribe();
    }
  } catch { /* nothing to undo */ }
  write(KEY, null);
  return { ok: true };
}
