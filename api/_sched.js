// Timed jobs that run ON TIME without a paid scheduler. GitHub Actions started them 4-6 hours late (measured 25 Dec 2026), and Cloudflare Pages has no cron.
// So the first phone that has the app open after the hour starts the job (the app pings api/live-visitors every 2 minutes). Exactly once per day:
// whoever creates the row `sched/<job>-<day>.json` first runs it (claimDoc is atomic in the database), everybody else does nothing.
// GitHub Actions stays as a backup for a day on which nobody opens the app. Supabase only. Cost: 1 write + 1 delete per job and day.
import { claimDoc, delDocs, getDoc, isSupabase } from './_store.js';
import { announce, flushHeld } from './_news.js';
import { readReadyTrend } from './_readyTrend.js';
import { weeklyTop } from './_points.js';
import { OWN_BOOKS } from './_ownBooks.js';

const dhaka = (ms = Date.now()) => new Date(ms + 6 * 3600e3);
const dhakaDay = (ms) => dhaka(ms).toISOString().slice(0, 10);
const BN = '০১২৩৪৫৬৭৮৯';
const bn = (n) => String(n).replace(/\d/g, (d) => BN[d]);
/** Morning notification text. With real numbers (last two archived ready days, broiler "বড়" average) a notification gets opened far more than a
 *  generic question; if the trend cannot be read, or has fewer than two days, the old generic text is used. Reads one small doc, writes nothing. */
async function morningText() {
  // no fresh number: the bare question goes out twice a week only (Saturday, Tuesday); the same line every morning only annoys
  const generic = ![6, 2].includes(dhaka().getUTCDay()) ? null : { title: 'আজকের রেডি মুরগির দর কত?', body: 'আপনার এলাকার দরটা জানান: ১০ সেকেন্ডেই হবে, সবাই উপকার পাবে।' };
  try {
    const { days } = await readReadyTrend();
    const keys = Object.keys(days).sort();
    const val = (d) => Number(days[d]?.broilerBig) || Number(days[d]?.broilerGrill) || 0;
    const last = keys[keys.length - 1];
    const now = val(last);
    if (!now || Date.now() - Date.parse(`${last}T00:00:00+06:00`) > 2 * 86400e3) return generic; // empty or stale history: do not print old numbers as news
    const prevKey = [...keys].reverse().slice(1).find((d) => val(d));
    const diff = prevKey ? Math.round(now - val(prevKey)) : 0;
    const dir = diff > 0 ? `আগের দিনের চেয়ে ৳${bn(diff)} বেশি` : diff < 0 ? `আগের দিনের চেয়ে ৳${bn(-diff)} কম` : 'আগের দিনের মতোই';
    return { title: `রেডি ব্রয়লার গড় ৳${bn(Math.round(now))}/কেজি`, body: `${dir}। আজ আপনার এলাকার দর কত? ১০ সেকেন্ডে জানান।` };
  } catch (err) { console.error('morning text failed', err); return generic; }
}

// 10:00 Dhaka: today's ready rate is still missing (no picture for the ready market uploaded today and no five-box price) -> one Telegram message to the
// OWNER only (never the public channel). A failed read sends nothing. Reads only.
async function readyReminder() {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chat) return { skipped: 'not_configured' };
  const today = dhakaDay();
  const [quick, pics] = await Promise.all([getDoc('ready-quick.json'), getDoc('gallery/index.json')]);
  const picToday = (pics?.images || []).some((i) => i?.target !== 'doc' && dhakaDay(Number(i?.createdAt) || 0) === today);
  if (quick?.d === today || picToday) return { skipped: 'done' };
  const text = '🐔 আজকের রেডি মুরগির দরের ছবি এখনো দেওয়া হয়নি।\nfosholnexa.com → অ্যাডমিন → ছবির ট্যাব থেকে "রেডি মুরগি" বেছে আপলোড করুন।';
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text, disable_web_page_preview: true }), signal: AbortSignal.timeout(8000) });
  return { sent: r.ok };
}

async function morning() {
  const text = await morningText();
  if (!text) return { skipped: 'nothing new' };
  const { title, body } = text;
  const sent = await announce({ k: 'note', title, body, url: '/?tab=ready', immediate: true });
  return { sent: !!sent?.ok, skipped: sent?.skipped || '' };
}

// Sunday evening: this week's top 3 rate-givers (first names people typed themselves). Nothing is sent when fewer than 2 people earned points.
async function weekly() {
  const top = await weeklyTop(3).catch(() => []);
  if (top.length < 2) return { skipped: 'few' };
  const medal = ['🥇', '🥈', '🥉'];
  const sent = await announce({ k: 'note', title: 'এই সপ্তাহের সেরা ৩ জন', body: `${top.map((t, i) => `${medal[i]} ${t.n} (${bn(t.p)} পয়েন্ট)`).join('  ')}। দর দিয়ে আপনিও এগিয়ে যান!`, url: '/app#board', immediate: true });
  return { sent: !!sent?.ok, skipped: sent?.skipped || '' };
}

// A book that is built into the app has no admin upload that could announce it: the first phone after the deploy does. Once per book, for ever (its mark is never deleted).
const BOOKS_FROM = Date.parse('2026-12-29T12:00:00+06:00'); // older books were there before this existed
async function ownBooks() {
  for (const b of OWN_BOOKS) {
    const at = Date.parse(b.at) || 0;
    if (at < BOOKS_FROM || Date.now() - at > 5 * 86400e3) continue;
    if (await claimDoc(`sched/book-${b.id}.json`, { t: Date.now() })) await announce({ k: 'book', title: '📚 নতুন বই এসেছে', body: b.title, url: '/?tab=books', immediate: true });
  }
}

// from/to: Dhaka hours in which app traffic may start the job; dow: only on this weekday (0 = Sunday)
const JOBS = {
  held: { from: 7, to: 12, run: flushHeld }, // what the admin published at night
  morning: { from: 8, to: 12, run: morning },
  readycheck: { from: 10, to: 16, run: readyReminder },
  weekly: { from: 21, to: 23, dow: 0, run: weekly }
};
export const JOB_NAMES = Object.keys(JOBS);

/** Runs a job unless it already ran for its day. A weekly backup call that comes after midnight still belongs to Sunday. */
export async function runJob(name) {
  if (name === 'morning' && dhaka().getUTCHours() >= JOBS.morning.to) return { skipped: 'late' }; // the backup caller can be hours late: no "morning" message in the afternoon
  const day = dhakaDay(Date.now() - (name === 'weekly' ? 12 * 3600e3 : 0));
  if (isSupabase()) {
    if (!(await claimDoc(`sched/${name}-${day}.json`, { t: Date.now() }))) return { skipped: 'done' };
    await delDocs([`sched/${name}-${dhakaDay(Date.parse(day) - (name === 'weekly' ? 7 : 1) * 86400e3)}.json`]).catch(() => {}); // the previous mark
  }
  return JOBS[name].run();
}

const tried = new Map(); // job -> day this instance already looked at (no repeated database calls)
/** Called on app traffic: starts whatever is due, in the background. Never throws, never delays the answer. */
export function runDue(req) {
  if (!isSupabase() || typeof req.waitUntil !== 'function') return;
  const d = dhaka();
  const day = d.toISOString().slice(0, 10);
  let chain = Promise.resolve(); // one after the other: they write the same document
  for (const [name, j] of Object.entries(JOBS)) {
    if (d.getUTCHours() < j.from || d.getUTCHours() >= j.to || (j.dow !== undefined && d.getUTCDay() !== j.dow) || tried.get(name) === day) continue;
    tried.set(name, day);
    chain = chain.then(() => runJob(name)).catch((err) => { tried.delete(name); console.error('timed job failed', name, err); });
  }
  if (d.getUTCHours() >= 7 && d.getUTCHours() < 23 && tried.get('books') !== day) { // a deploy starts new instances, so a new book is noticed at once
    tried.set('books', day);
    chain = chain.then(ownBooks).catch((err) => { tried.delete('books'); console.error('book note failed', err); });
  }
  req.waitUntil(chain);
}
