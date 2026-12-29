// Client for the seller marketplace API (/api/market).

const json = async (res) => {
  try { return await res.json(); } catch { return null; }
};

const post = async (payload, headers = {}) => {
  try {
    const res = await fetch('/api/market', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(payload)
    });
    const body = await json(res);
    return { ok: res.ok && body?.success === true, status: res.status, ...(body || {}), error: body?.error || '' };
  } catch {
    return { ok: false, status: 0, error: 'ইন্টারনেট সংযোগ চেক করুন' };
  }
};

// ---------- this browser's own ads (no account) ----------
// Each posted ad gets a private edit key from the server; it is kept here so the poster can later mark
// the ad sold / renew / delete it. The name and phone are remembered to prefill the next ad.
const ADS_KEY = 'fn_my_ads';
const PROFILE_KEY = 'fn_seller_profile';

export const getMyAds = () => {
  try {
    const list = JSON.parse(localStorage.getItem(ADS_KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => x && x.id && x.key).slice(0, 20) : [];
  } catch { return []; }
};

const setMyAds = (list) => { try { localStorage.setItem(ADS_KEY, JSON.stringify(list.slice(0, 20))); } catch { /* private mode */ } };
export const addMyAd = (id, key) => setMyAds([{ id, key }, ...getMyAds().filter((x) => x.id !== id)]);
export const removeMyAd = (id) => setMyAds(getMyAds().filter((x) => x.id !== id));

export const getProfile = () => {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}') || {}; } catch { return {}; }
};
export const saveProfile = (data) => { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(data)); } catch { /* ignore */ } };

// ---------- public ----------
/** Live listings, or null on failure. */
export async function fetchListings(fresh = false) {
  try {
    // `fresh` (right after an ad was posted / on a manual reload) skips the CDN copy
    const res = await fetch(fresh ? `/api/market?t=${Date.now()}` : '/api/market', { cache: fresh ? 'no-store' : 'no-cache' });
    const body = await json(res);
    return res.ok && body?.success && Array.isArray(body.items) ? body.items : null;
  } catch { return null; }
}

/** Buyer rates the seller of a listing (1-5). One vote per person is enforced on the server. */
export const rateSeller = (id, stars) => post({ action: 'rate', id, stars });

// ---------- posting (public, no login) ----------
export const postListing = (data) => post({ action: 'post', ...data });
/** Status of this browser's ads. */
export const fetchMine = (refs) => post({ action: 'mine', refs });
export const updateListing = (id, key, op) => post({ action: 'update', id, key, op });

// ---------- admin ----------
export async function fetchMarketAdmin(key) {
  try {
    const res = await fetch('/api/market?admin=1', { headers: { 'x-admin-key': key } });
    const body = await json(res);
    return res.ok && body?.success ? body : null;
  } catch { return null; }
}

export const marketAdminAction = (key, payload) => post({ action: 'admin', ...payload }, { 'x-admin-key': key });

// ---------- labels shared by the UI ----------
export const PRODUCT_OPTIONS = [
  { key: 'broiler', bn: 'ব্রয়লার মুরগি', emoji: '🍗' },
  { key: 'sonali', bn: 'সোনালী মুরগি', emoji: '🐓' },
  { key: 'color', bn: 'কালার বার্ড', emoji: '🐔' },
  { key: 'layer_hen', bn: 'লেয়ার মুরগি (পুরনো/কাল)', emoji: '🐥' },
  { key: 'egg', bn: 'ডিম', emoji: '🥚' },
  { key: 'duck', bn: 'হাঁস', emoji: '🦆' },
  { key: 'quail', bn: 'কোয়েল পাখি', emoji: '🐦' },
  { key: 'quailegg', bn: 'কোয়েলের ডিম', emoji: '🥚' },
  { key: 'doc', bn: 'বাচ্চা (DOC)', emoji: '🐤' },
  { key: 'feed', bn: 'ফিড', emoji: '🌽' },
  { key: 'litter', bn: 'মুরগির বিষ্ঠা / লিটার', emoji: '🌱' },
  { key: 'crop', bn: 'ধান, চাল, ডাল ও ফসল', emoji: '🌾' },
  { key: 'veg', bn: 'সবজি', emoji: '🥬' },
  { key: 'fruit', bn: 'ফল', emoji: '🥭' },
  { key: 'cow', bn: 'গরু / মহিষ', emoji: '🐄' },
  { key: 'goat', bn: 'ছাগল / ভেড়া', emoji: '🐐' },
  { key: 'fish', bn: 'মাছ', emoji: '🐟' },
  { key: 'milk', bn: 'দুধ ও দুগ্ধজাত', emoji: '🥛' },
  { key: 'seed', bn: 'সার, বীজ ও কৃষি উপকরণ', emoji: '🌱' },
  { key: 'equip', bn: 'খাঁচা ও সরঞ্জাম', emoji: '🧰' },
  { key: 'other', bn: 'অন্যান্য', emoji: '📦' }
];

export const PRODUCT_BN = Object.fromEntries(PRODUCT_OPTIONS.map((p) => [p.key, p]));
/** Product info for a listing; a custom name typed under "অন্যান্য" replaces the label. */
export const prodOf = (it) => {
  const base = PRODUCT_BN[it.product] || PRODUCT_BN.other;
  return it.customName ? { ...base, bn: it.customName } : base;
};

// one chick post can offer several breeds, each with its own pieces and price (`bs`, see api/market.js)
const CHICK_BN = { broiler: 'ব্রয়লার', color: 'কালার বার্ড', sonali: 'সোনালী', layer: 'লেয়ার', cock: 'কক', fayoumi: 'ফাওমি', desi: 'দেশি', duck: 'হাঁস', quail: 'কোয়েল', other: 'অন্যান্য' };
export const breedLines = (it) => (Array.isArray(it.bs) ? it.bs.map((x) => `${CHICK_BN[x.b] || ''}${x.c ? ` (${x.c})` : ''}: ${Number(x.q).toLocaleString('bn-BD')} পিস, ${x.p > 0 ? `৳${Number(x.p).toLocaleString('bn-BD')}` : 'দর আলোচনা'}`) : []);

export const UNIT_OPTIONS = [
  { key: 'kg', bn: 'কেজি', per: 'প্রতি কেজি' },
  { key: 'pcs', bn: 'পিস', per: 'প্রতি পিস' },
  { key: 'hali', bn: 'হালি', per: 'প্রতি হালি' },
  { key: 'dozen', bn: 'ডজন', per: 'প্রতি ডজন' },
  { key: 'bag', bn: 'বস্তা', per: 'প্রতি বস্তা' },
  { key: 'mon', bn: 'মণ', per: 'প্রতি মণ' },
  { key: 'litre', bn: 'লিটার', per: 'প্রতি লিটার' }
];

export const AGE_UNITS = [
  { key: 'day', bn: 'দিন' },
  { key: 'week', bn: 'সপ্তাহ' },
  { key: 'month', bn: 'মাস' }
];
export const ageUnitBn = (k) => (AGE_UNITS.find((u) => u.key === k) || AGE_UNITS[0]).bn;

export const UNIT_BN = Object.fromEntries(UNIT_OPTIONS.map((u) => [u.key, u]));
