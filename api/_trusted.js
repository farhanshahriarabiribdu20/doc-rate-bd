// বিশ্বস্ত রেটদাতা: people the admin approved to give ONE mokam's rate every day. Reached as /api/rate-submissions?tr=1. Supabase only (profiles live there).
//   POST {action:'mine', id, auth}               -> my own rows (mokam id, approved or waiting)
//   POST {action:'ask', id, auth, mk, ml}        -> ask to become the giver of a mokam (one write)
//   GET ?tr=1&admin=1 (admin)                    -> all rows with phone + when each one last gave a rate today
//   POST {action:'ok'|'del', i, mk} (admin)      -> approve / remove
// A person is recognised by the logged-in profile (id + the phone's own token), never by the phone number: a number is typed by the user and proves nothing.
import { noStore, parseBody, requireAdmin } from './_lib.js';
import { isSupabase } from './_store.js';
import { readFresh, writeFresh } from './_fresh.js';
import { authProfile, authProfileLite, clean, dtOf, phOf, pubId } from './_dirlib.js';

const PATH = 'trusted.json'; // {items:[{i: public profile id, n, ph, dt, mk: mokam id, ml: mokam name, s: 1 approved | 0 waiting, t}]}
const RECENT_PATH = 'rate-submissions/recent.json';
const MAX_ROWS = 300;
const MAX_MINE = 3; // mokams one person can ask for
const MK_RE = /^[\w.-]{1,64}$/;
const dhakaDay = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);

async function load() {
  const d = await readFresh(PATH);
  return { items: Array.isArray(d?.items) ? d.items : [], v: Number(d?.v) || 0 };
}

/** { pb, name } when this logged-in profile is the approved giver of `mokam`, else null. Never throws: a failed check just means "an ordinary visitor's rate". */
export async function trustedFor(gid, gauth, mokam) {
  if (!isSupabase() || !gid || !gauth) return null;
  try {
    if (!(await authProfileLite(gid, gauth))) return null;
    const pb = pubId(gid);
    const row = (await load()).items.find((x) => x.i === pb && x.mk === mokam && x.s === 1);
    return row ? { pb, name: row.n } : null;
  } catch (err) { console.error('trusted check failed', err); return null; }
}

export default async function handler(req, res) {
  noStore(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false, items: [] });
  try {
    if (req.method === 'GET') {
      if (!(await requireAdmin(req, res))) return;
      const [{ items }, recent] = await Promise.all([load(), readFresh(RECENT_PATH)]);
      const today = dhakaDay();
      const last = {};
      for (const e of recent?.items || []) if (e?.pb && e.rateDate === today) last[`${e.pb}|${e.targetId}`] = Math.max(last[`${e.pb}|${e.targetId}`] || 0, Date.parse(e.createdAt) || 0);
      return res.status(200).json({ success: true, enabled: true, items: items.map((x) => ({ ...x, last: last[`${x.i}|${x.mk}`] || 0 })) });
    }
    if (req.method !== 'POST') return res.status(405).json({ success: false, error: 'Method not allowed' });
    const body = parseBody(req);
    if (!body) return res.status(400).json({ success: false, error: 'Invalid JSON body' });

    if (body.action === 'ok' || body.action === 'del') {
      if (!(await requireAdmin(req, res))) return;
      const { items, v } = await load();
      const row = items.find((x) => x.i === body.i && x.mk === body.mk);
      if (!row) return res.status(404).json({ success: false, error: 'তালিকায় পাওয়া যায়নি' });
      const next = body.action === 'del' ? items.filter((x) => x !== row) : items.map((x) => (x === row ? { ...x, s: 1 } : x));
      await writeFresh(PATH, { items: next }, v, 'admin');
      return res.status(200).json({ success: true });
    }

    const pf = await authProfile(body.id, body.auth);
    if (!pf) return res.status(401).json({ success: false, error: 'আগে প্রোফাইলে লগইন করুন' });
    const i = pubId(body.id);
    const { items, v } = await load();
    const mineOf = (list) => list.filter((x) => x.i === i).map((x) => ({ mk: x.mk, s: x.s }));
    if (body.action === 'mine') return res.status(200).json({ success: true, mine: mineOf(items) });
    if (body.action === 'ask') {
      const mk = String(body.mk || '');
      const ml = clean(body.ml, 80);
      if (!MK_RE.test(mk) || !ml) return res.status(400).json({ success: false, error: 'মোকাম বেছে নিন' });
      if (items.some((x) => x.i === i && x.mk === mk)) return res.status(200).json({ success: true, mine: mineOf(items) });
      if (items.filter((x) => x.i === i).length >= MAX_MINE) return res.status(400).json({ success: false, error: `একজন সর্বোচ্চ ${'০১২৩'[MAX_MINE]}টি মোকামের দায়িত্ব নিতে পারেন` });
      if (items.length >= MAX_ROWS) return res.status(400).json({ success: false, error: 'এখন আর আবেদন নেওয়া যাচ্ছে না' });
      const ph = phOf(pf.ph);
      if (!ph) return res.status(400).json({ success: false, error: 'আগে প্রোফাইলে মোবাইল নম্বর দিন' });
      const next = [...items, { i, n: clean(pf.n, 40) || 'নামহীন', ph, dt: dtOf(pf.dt), mk, ml, s: 0, t: Date.now() }];
      await writeFresh(PATH, { items: next }, v, 'other');
      return res.status(201).json({ success: true, mine: mineOf(next) });
    }
    return res.status(400).json({ success: false, error: 'Unknown action' });
  } catch (err) {
    console.error('trusted givers API error:', err);
    return res.status(500).json({ success: false, error: 'এখন করা যাচ্ছে না, একটু পরে চেষ্টা করুন' });
  }
}
