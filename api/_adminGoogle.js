// Which Google accounts may open the admin panel inside the app (owner, 26 Dec 2026). Doc `admin-google.json` {list:[{id, hint, t}]}, max 3; `id` is the app's own
// Google profile id (one-way hash of the e-mail, see api/_google.js), so the address itself is not stored, only a masked hint. Supabase only.
// The list is changed on the WEBSITE's admin panel with the password; a session opened by Google can use the panel but can not add or remove accounts.
import { createHash } from 'node:crypto';
import { getDoc, putDoc, isSupabase } from './_store.js';
import { authProfileLite } from './_dirlib.js';

const PATH = 'admin-google.json';
const ID_RE = /^g-[a-f0-9]{32}$/;
export const profileIdOf = (email) => 'g-' + createHash('sha256').update('fn-pf-g-v1:' + String(email).toLowerCase().trim()).digest('hex').slice(0, 32);
let cache = { at: 0, list: [] };

/** Throws when the store can not be read (never "nobody" or "everybody"). Remembered for one minute, so a removed account is out within a minute. */
export async function googleAdmins(fresh = false) {
  if (!isSupabase()) return [];
  if (!fresh && Date.now() - cache.at < 60000) return cache.list;
  const d = await getDoc(PATH);
  const list = (Array.isArray(d?.list) ? d.list : []).filter((x) => ID_RE.test(x?.id || ''));
  cache = { at: Date.now(), list };
  return list;
}
export const isGoogleAdmin = async (id) => ID_RE.test(String(id || '')) && (await googleAdmins()).some((x) => x.id === id);

/** The tag shown beside a name: 'admin' for a listed account, else the profile type when it is one of `types`. `id` must already be checked (authProfile). A list that can not be read = no badge. */
export async function tagOf(id, type, types = ['farmer', 'dealer', 'paikar']) {
  if (await isGoogleAdmin(id).catch(() => false)) return 'admin';
  return types.includes(type) ? type : '';
}
/** Is this really an admin's phone (listed account + its own token)? Costs nothing for everybody else. Never throws. */
export const isAdminPhone = async (id, token) => { try { return await isGoogleAdmin(id) && !!(await authProfileLite(id, token)); } catch { return false; } };

async function save(list) { await putDoc(PATH, { list }); cache = { at: Date.now(), list }; }

export async function addGoogleAdmin(email) {
  const e = String(email || '').toLowerCase().trim();
  if (!isSupabase()) return { error: 'Supabase স্টোর ছাড়া এটা চলে না' };
  if (e.length > 120 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(e)) return { error: 'সঠিক জিমেইল লিখুন' };
  const list = await googleAdmins(true);
  const id = profileIdOf(e);
  if (list.some((x) => x.id === id)) return { list };
  if (list.length >= 3) return { error: 'সর্বোচ্চ ৩টি জিমেইল দেওয়া যায়, আগে একটি সরান' };
  const [name, host] = e.split('@');
  const next = [...list, { id, hint: `${name.slice(0, 3)}•••${name.length > 5 ? name.slice(-2) : ''}@${host}`, t: Date.now() }];
  await save(next);
  return { list: next };
}
export async function removeGoogleAdmin(id) {
  const list = (await googleAdmins(true)).filter((x) => x.id !== id);
  await save(list);
  return { list };
}
