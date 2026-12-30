// Leaderboard ("লিডারবোর্ড"): points for people who give rates, answer, help and share, so everybody stays motivated.
// Supabase only (else enabled:false). One small row per profile `pts/<public id>.json`
//   { n: first name, t: profile type, d: district, tot: all-time points, wk: {k: week key, p: points}, day: {k: day, p}, c: {rate,answer,post,msg counts}, u: ms }
// One write per award (no shared document, so two people never overwrite each other). The public id is the one-way `pubId`, never the profile id.
// Points: rate 5, rate card in chat 5, answer 3, community post 2, chat message 1. At most DAY_CAP points per person per day (no farming by spamming).
// Public GET ?pt=1 (edge cached 120 s) = top lists; POST {action:'me', id, auth} = my own points and rank.
import { getDoc, putDoc, readDocs, isSupabase } from './_store.js';
import { authProfile, pubId, clean } from './_dirlib.js';
import { googleAdmins } from './_adminGoogle.js';
import { parseBody } from './_lib.js';

export const POINTS = { rate: 5, rc: 5, answer: 3, post: 2, msg: 1, quiz: 2 };
const DAY_CAP = 40;
const PREFIX = 'pts/';
const dhaka = () => new Date(Date.now() + 6 * 3600 * 1000);
const dayKey = () => dhaka().toISOString().slice(0, 10);
const weekKey = () => { const d = dhaka(); const m = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5); return m.toISOString().slice(0, 10); }; // Monday of this week (Dhaka)
const pathOf = (profileId) => `${PREFIX}${pubId(profileId)}.json`;
const first = (n) => clean(n, 40).split(' ')[0] || 'সদস্য';

/** Give points for `kind` to the profile (already checked by the caller with authProfile). Never throws; returns the points given (0 when capped). */
export async function award(profileDoc, profileId, kind) {
  try {
    if (!isSupabase() || !profileDoc || !POINTS[kind]) return 0;
    const path = pathOf(profileId);
    const old = (await getDoc(path)) || {};
    const dk = dayKey(); const wk = weekKey();
    const day = old.day?.k === dk ? old.day : { k: dk, p: 0 };
    const room = DAY_CAP - day.p;
    if (room <= 0) return 0;
    const add = Math.min(POINTS[kind], room);
    const week = old.wk?.k === wk ? old.wk : { k: wk, p: 0 };
    const c = { ...(old.c || {}) }; c[kind] = (c[kind] || 0) + 1;
    await putDoc(path, {
      n: first(profileDoc.n), t: ['farmer', 'dealer', 'paikar', 'company', 'vet', 'visitor'].includes(profileDoc.k) ? profileDoc.k : 'farmer', d: clean(profileDoc.dt, 20),
      tot: (old.tot || 0) + add, wk: { k: wk, p: week.p + add }, day: { k: dk, p: day.p + add }, c, u: Date.now()
    });
    return add;
  } catch (err) { console.error('award failed', err); return 0; }
}

/** Verify id + token and award in one go (for handlers that were not already checking the profile). */
export async function awardAuth(id, token, kind) {
  try { const pf = id && token ? await authProfile(id, token) : null; return pf ? await award(pf, id, kind) : 0; } catch { return 0; }
}

async function board() {
  const rows = await readDocs(PREFIX, 3000);
  const wk = weekKey();
  return rows.map((r) => ({ i: r.path.slice(PREFIX.length, -5), ...r.data })).filter((x) => x && x.tot > 0).map((x) => ({ ...x, w: x.wk?.k === wk ? x.wk.p : 0 }));
}
/** Top `n` of the running week (first names + points). Used by the Sunday-evening announcement; reads only. */
export async function weeklyTop(n = 3) {
  const all = await board();
  return all.filter((x) => x.w > 0).sort((a, b) => b.w - a.w || b.tot - a.tot).slice(0, n).map((x) => ({ n: first(x.n), p: x.w }));
}
const pubRow = (x, rank, pts) => ({ r: rank, i: x.i, n: x.n, t: x.t, d: x.d, p: pts });

export default async function pointsHandler(req, res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (!isSupabase()) return res.status(200).json({ success: true, enabled: false });
  try {
    if (req.method === 'GET') {
      const adm = new Set((await googleAdmins().catch(() => [])).map((x) => pubId(x.id)));
      const all = (await board()).map((x) => (adm.has(x.i) ? { ...x, t: 'admin' } : x));
      const wkList = [...all].filter((x) => x.w > 0).sort((a, b) => b.w - a.w || b.tot - a.tot).slice(0, 30).map((x, k) => pubRow(x, k + 1, x.w));
      const totList = [...all].sort((a, b) => b.tot - a.tot).slice(0, 30).map((x, k) => pubRow(x, k + 1, x.tot));
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=300');
      return res.status(200).json({ success: true, enabled: true, week: wkList, total: totList, people: all.length });
    }
    if (req.method === 'POST') {
      const body = parseBody(req) || {};
      const pf = await authProfile(body.id, body.auth);
      if (!pf) return res.status(401).json({ success: false, error: 'login' });
      const me = (await getDoc(pathOf(body.id))) || null;
      const all = await board();
      const i = pubId(body.id);
      const wk = weekKey();
      const mine = me ? { tot: me.tot || 0, w: me.wk?.k === wk ? me.wk.p : 0, today: me.day?.k === dayKey() ? me.day.p : 0, c: me.c || {} } : { tot: 0, w: 0, today: 0, c: {} };
      const rankTot = mine.tot > 0 ? 1 + all.filter((x) => x.i !== i && x.tot > mine.tot).length : 0;
      const rankWk = mine.w > 0 ? 1 + all.filter((x) => x.i !== i && x.w > mine.w).length : 0;
      return res.status(200).json({ success: true, i, ...mine, rankTot, rankWk, cap: DAY_CAP });
    }
    return res.status(405).json({ success: false, error: 'Method not allowed' });
  } catch (err) {
    console.error('points error', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}
