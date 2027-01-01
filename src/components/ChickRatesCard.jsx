import React, { useEffect, useState } from 'react';
import { Loader2, Egg, EyeOff } from 'lucide-react';
import { fetchChickRates, saveChickRates, setChickOff } from '../services/api';

const ROWS = [['broiler', 'ব্রয়লার'], ['color', 'কালার'], ['sonali', 'সোনালী'], ['layer', 'লেয়ার (ঐচ্ছিক)'], ['cock', 'কক (ঐচ্ছিক)']];
const input = 'w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500';

/** Admin: today's chick (DOC) price per breed. One save = one write; the app Home and the website show it at once. */
export default function ChickRatesCard({ adminKey, showToast }) {
  const [v, setV] = useState({ broiler: '', color: '', sonali: '', layer: '', cock: '' });
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState('');
  const [off, setOff] = useState(false); // no chicks sold today: the app shows no chick price until midnight
  useEffect(() => {
    fetchChickRates().then((d) => {
      if (!d) return;
      setV((x) => ({ ...x, ...Object.fromEntries(Object.entries(d.r || {}).map(([k, n]) => [k, String(n)])) }));
      setOff(!!d.off && d.off === new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10));
      if (d.d) setInfo(`শেষ দেওয়া: ${d.d}`);
    });
  }, []);
  const save = async () => {
    setBusy(true);
    const r = await saveChickRates(adminKey, v);
    setBusy(false);
    if (r.ok) { showToast('✅ বাচ্চার দর সেভ হয়েছে, অ্যাপে এখনই দেখাবে'); setInfo('এইমাত্র সেভ হয়েছে'); setOff(false); } else showToast(r.error || 'সেভ হয়নি', 'error');
  };
  const toggle = async () => {
    setBusy(true);
    const r = await setChickOff(adminKey, !off);
    setBusy(false);
    if (r.ok) { setOff(r.off); showToast(r.off ? '✅ আজ অ্যাপে বাচ্চার দর দেখাবে না' : '✅ বাচ্চার দর আবার দেখাবে'); } else showToast(r.error || 'সেভ হয়নি', 'error');
  };
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><Egg className="w-4 h-4 text-amber-700" /> আজকের বাচ্চার দর (ব্রিড ধরে)</h3>
      <div className="grid grid-cols-2 gap-2">
        {ROWS.map(([k, label]) => (
          <label key={k} className="text-[11px] font-bold text-slate-700">{label}
            <input className={input} inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value.replace(/[^0-9.]/g, '') })} placeholder="৳" />
          </label>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" disabled={busy} onClick={save} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white font-black text-xs cursor-pointer">
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} সেভ করুন
        </button>
        {info && <span className="text-[11px] text-slate-500">{info}</span>}
      </div>
      <div className="border-t border-amber-200 pt-3 space-y-2">
        {off && <p className="text-xs font-black text-rose-700">আজ অ্যাপে বাচ্চার দর বন্ধ আছে। কাল নিজে থেকেই চালু হবে।</p>}
        <button type="button" disabled={busy} onClick={toggle} className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border font-black text-xs disabled:opacity-60 cursor-pointer ${off ? 'bg-emerald-700 border-emerald-700 text-white' : 'bg-white border-rose-300 text-rose-700'}`}>
          {off ? 'আজ আবার দর দেখান' : <><EyeOff className="w-4 h-4" /> আজ বাচ্চা বিক্রি নেই, দর দেখাব না</>}
        </button>
      </div>
    </div>
  );
}
