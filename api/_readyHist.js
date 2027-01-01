// Ready-bird prices per day as numbers, for the small graph under the admin's rate picture (owner, 1 Jan 2027).
// Doc ready-hist.json {days:{'YYYY-MM-DD':{broilerL:154,...}}}, last 30 days; typed by the admin (ReadyGraphCard.jsx). Read together with ?rq=1, so the app makes no extra request.
import { readFresh, writeFresh } from './_fresh.js';
import { stable } from './_news.js';

const PATH = 'ready-hist.json';
// the same ten birds as on the picture; keep in step with RGB in app-src/rates.js and ROWS in ReadyGraphCard.jsx
export const HIST_KEYS = ['broilerL', 'broilerS', 'color', 'brown', 'layerR', 'layerW', 'hybrid', 'classic', 'original', 'parent'];
const [MIN, MAX] = [30, 700];
// read off the owner's picture of that day; a day saved in the doc wins
const SEED = { '2027-01-01': { broilerL: 154, broilerS: 146, color: 225, brown: 250, layerR: 253, layerW: 205, hybrid: 250, classic: 260, original: 287, parent: 270 } };
const dayOf = (back = 0) => new Date(Date.now() + 6 * 3600e3 - back * 864e5).toISOString().slice(0, 10);

/** The last 7 days: {day: {bird: price}}. */
export async function readHist() {
  const all = { ...SEED, ...((await readFresh(PATH))?.days || {}) };
  const from = dayOf(6), to = dayOf();
  return Object.fromEntries(Object.entries(all).filter(([d, v]) => d >= from && d <= to && Object.keys(v || {}).length).sort());
}

/** Admin: the prices of one day (today or up to 6 days back). No price at all = the day is taken out. Returns {error} or {h}. */
export async function saveHist({ day, rates }) {
  const d = String(day || '');
  if (!/^\d{4}-\d\d-\d\d$/.test(d) || d > dayOf() || d < dayOf(6)) return { error: 'আজ বা গত ৬ দিনের তারিখ দিন' };
  const r = {};
  for (const k of HIST_KEYS) {
    const raw = String(rates?.[k] ?? '').trim();
    if (!raw) continue;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < MIN || n > MAX) return { error: `দর ${MIN}–${MAX} টাকার মধ্যে হতে হবে` };
    r[k] = Math.round(n * 100) / 100;
  }
  const prev = await readFresh(PATH);
  const old = prev?.days || {};
  if (stable(old[d] ?? SEED[d] ?? {}) !== stable(r)) {
    const keep = dayOf(30);
    const days = Object.fromEntries(Object.entries({ ...old, [d]: r }).filter(([x]) => x >= keep).sort());
    await writeFresh(PATH, { days }, prev?.v);
  }
  return { h: await readHist() };
}
