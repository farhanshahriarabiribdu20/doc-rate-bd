import React, { useEffect, useState } from 'react';
import { Loader2, LineChart } from 'lucide-react';
import { fetchReadyQuick, saveReadyHist } from '../services/api';

// the ten birds of the daily rate picture (HIST_KEYS in api/_readyHist.js)
const ROWS = [['broilerL', 'ব্রয়লার বড়'], ['broilerS', 'ব্রয়লার ছোট'], ['color', 'কালার বার্ড'], ['brown', 'ব্রাউন কক'], ['layerR', 'লাল লেয়ার'], ['layerW', 'সাদা লেয়ার'], ['hybrid', 'হাইব্রিড সোনালী'], ['classic', 'ক্লাসিক সোনালী'], ['original', 'অরিজিনাল সোনালী'], ['parent', 'ব্রয়লার প্যারেন্ট']];
const input = 'w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500';
const BN = '০১২৩৪৫৬৭৮৯';
const clean = (v) => v.replace(/[০-৯]/g, (c) => BN.indexOf(c)).replace(/[^0-9.]/g, '');
const dayOf = (back) => new Date(Date.now() + 6 * 3600e3 - back * 864e5).toISOString().slice(0, 10);
const nice = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const text = (r) => Object.fromEntries(ROWS.map(([k]) => [k, r?.[k] ? String(r[k]) : '']));

/** Admin: the picture's prices as numbers, one day at a time; the app draws the graph under the ready picture from them. One save = one write. */
export default function ReadyGraphCard({ adminKey, showToast }) {
  const [h, setH] = useState(null); // null = not loaded (or not readable): nothing can be saved then
  const [failed, setFailed] = useState(false);
  const [back, setBack] = useState(0);
  const [v, setV] = useState(text());
  const [busy, setBusy] = useState(false);
  const load = () => { setFailed(false); fetchReadyQuick().then((d) => { if (d?.h) { setH(d.h); setV(text(d.h[dayOf(0)])); } else setFailed(true); }); };
  useEffect(load, []);
  const day = dayOf(back);
  const pick = (b) => { setBack(b); setV(text(h?.[dayOf(b)])); };
  const save = async () => {
    setBusy(true);
    const r = await saveReadyHist(adminKey, day, v);
    setBusy(false);
    if (r.ok) { setH(r.h); setV(text(r.h[day])); showToast(`✅ ${nice(day)} তারিখের দর সেভ হয়েছে`); } else showToast(r.error || 'সেভ হয়নি', 'error');
  };
  const before = h?.[dayOf(back + 1)] || {};
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><LineChart className="w-4 h-4 text-emerald-700" /> রেডি মুরগির গ্রাফের দর (কেজি)</h3>
      <div className="grid grid-cols-3 gap-2">
        {['আজ', 'গতকাল', 'পরশু'].map((t, b) => (
          <button key={t} type="button" disabled={!h || busy} onClick={() => pick(b)} aria-pressed={back === b} className={`px-2 py-2 rounded-xl border text-xs font-black cursor-pointer ${back === b ? 'bg-emerald-700 border-emerald-700 text-white' : 'bg-white border-slate-300 text-slate-700'}`}>
            {t}<span className="block text-[11px] font-bold">{nice(dayOf(b))} {h?.[dayOf(b)] ? '✓' : ''}</span>
          </button>
        ))}
      </div>
      {failed ? <button type="button" onClick={load} className="text-xs font-bold text-rose-700 underline cursor-pointer">আগের দর আনা যায়নি, আবার চেষ্টা করুন</button> : (
        <div className="grid grid-cols-2 gap-2">
          {ROWS.map(([k, label]) => (
            <label key={k} className="text-[11px] font-bold text-slate-700">{label}
              <input className={input} inputMode="decimal" disabled={!h} value={v[k]} onChange={(e) => setV({ ...v, [k]: clean(e.target.value) })} placeholder={before[k] ? `আগের দিন ${before[k]}` : '৳'} />
            </label>
          ))}
        </div>
      )}
      <button type="button" disabled={busy || !h} onClick={save} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-xs cursor-pointer">
        {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} {nice(day)} তারিখের দর সেভ করুন
      </button>
    </div>
  );
}
