import React, { useEffect, useState } from 'react';
import { Loader2, Drumstick } from 'lucide-react';
import { fetchReadyQuick, saveReadyQuick } from '../services/api';

const ROWS = [['broiler', 'ব্রয়লার (কেজি)'], ['sonali', 'সোনালী (কেজি)'], ['colorBird', 'কালার বার্ড (কেজি)'], ['eggBrown', 'লাল ডিম (পিস)'], ['eggWhite', 'সাদা ডিম (পিস)']];
const input = 'w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500';
const dhakaDay = () => new Date(Date.now() + 6 * 3600e3).toISOString().slice(0, 10);
const BN = '০১২৩৪৫৬৭৮৯';
// numbers typed on a Bengali keyboard are accepted too
const clean = (v) => v.replace(/[০-৯]/g, (c) => BN.indexOf(c)).replace(/[^0-9.]/g, '');

/** Admin: today's ready-bird and egg price for the whole country, five boxes. The boxes start with the last values, so only what changed is typed. One save = one write. */
export default function ReadyQuickCard({ adminKey, showToast }) {
  const [v, setV] = useState({ broiler: '', sonali: '', colorBird: '', eggBrown: '', eggWhite: '' });
  const [busy, setBusy] = useState(false);
  const [day, setDay] = useState(null); // null = not loaded yet
  useEffect(() => {
    fetchReadyQuick().then((d) => {
      if (!d) return;
      setV((x) => ({ ...x, ...Object.fromEntries(Object.entries(d.r || {}).map(([k, n]) => [k, String(n)])) }));
      setDay(d.d || '');
    });
  }, []);
  const save = async () => {
    setBusy(true);
    const r = await saveReadyQuick(adminKey, v);
    setBusy(false);
    if (r.ok) { showToast('✅ আজকের রেডি রেট সেভ হয়েছে'); setDay(dhakaDay()); } else showToast(r.error || 'সেভ হয়নি', 'error');
  };
  const done = day === dhakaDay();
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><Drumstick className="w-4 h-4 text-emerald-700" /> আজকের রেডি মুরগি ও ডিমের গড় দর</h3>
        {day !== null && <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-bold ${done ? 'bg-emerald-600 text-white' : 'bg-rose-100 text-rose-700'}`}>{done ? 'আজ দেওয়া হয়েছে' : 'আজ বাকি'}</span>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {ROWS.map(([k, label]) => (
          <label key={k} className="text-[11px] font-bold text-slate-700">{label}
            <input className={input} inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: clean(e.target.value) })} placeholder="৳" />
          </label>
        ))}
      </div>
      <button type="button" disabled={busy} onClick={save} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-black text-xs cursor-pointer">
        {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} আজকের দর হিসেবে সেভ করুন
      </button>
    </div>
  );
}
