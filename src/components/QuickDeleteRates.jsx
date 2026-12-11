import React, { useMemo, useState } from 'react';
import { Trash2, Undo2, Search } from 'lucide-react';

// Admin: one search box + one list of every DOC rate row the app/site shows, each with its own delete button.
// Deleting removes the row from the rate list (the admin panel then auto-publishes like for any other edit);
// "ফিরিয়ে আনুন" puts the last deleted rows back. No API of its own, so no new writes.
const CAT = { broiler: 'ব্রয়লার', sonali: 'সোনালী', color: 'কালার', layer: 'লেয়ার' };

export default function QuickDeleteRates({ rates, onDelete, trashed, onRestore }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rates || []).filter((r) => !s || `${r.company} ${r.companyEn || ''} ${r.breed || ''} ${r.regionBn || ''} ${CAT[r.category] || ''}`.toLowerCase().includes(s));
  }, [rates, q]);
  return (
    <div className="bg-white border border-red-200 rounded-2xl">
      <button type="button" onClick={() => setOpen((v) => !v)} className="w-full flex items-center justify-between gap-2 px-3.5 py-3 text-left cursor-pointer">
        <span className="flex items-center gap-2 font-black text-sm text-red-700"><Trash2 className="w-4 h-4" /> ভুল রেট দ্রুত মুছুন</span>
        <span className="text-[11px] font-bold text-slate-500">{open ? 'বন্ধ করুন' : `${(rates || []).length} টি রেট`}</span>
      </button>
      {open && (
        <div className="px-3.5 pb-3.5 space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-2.5" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="কোম্পানি, জাত বা অঞ্চল খুঁজুন" className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm" />
          </div>
          {trashed.length > 0 && (
            <button type="button" onClick={onRestore} className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 cursor-pointer">
              <Undo2 className="w-3.5 h-3.5" /> শেষ মোছাটি ফিরিয়ে আনুন ({trashed[0].company})
            </button>
          )}
          <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            {list.map((r) => (
              <li key={r.id} className="flex items-center gap-2 py-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{r.company}</p>
                  <p className="text-[11px] text-slate-500 truncate">{CAT[r.category] || r.category} · {r.breed || '—'}{r.regionBn ? ` · ${r.regionBn}` : ''}</p>
                </div>
                <span className="text-sm font-black text-emerald-800 whitespace-nowrap">৳{r.todayRate}</span>
                <button type="button" onClick={() => onDelete(r)} className="p-2 text-red-600 bg-red-50 rounded-lg cursor-pointer" aria-label={`${r.company} মুছুন`}>
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
            {!list.length && <li className="py-4 text-center text-xs text-slate-500">কিছু পাওয়া যায়নি</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
