import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const Badge = ({ n, corner }) => (n > 0 ? (
  <span className={`${corner ? 'absolute -top-2 -right-1.5 ring-2 ring-white' : ''} min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[11px] font-black flex items-center justify-center shrink-0`}>{n > 99 ? '99+' : n}</span>
) : null);

/** The admin panel's sections: a phone shows only the open one, a tap unfolds the list; from 640 px on they are a row of buttons as before. */
export default function AdminTabs({ tabs, active, onPick }) {
  const [open, setOpen] = useState(false);
  const cur = tabs.find((x) => x.id === active) || tabs[0];
  const waiting = tabs.reduce((s, x) => s + (x.id === active ? 0 : x.n || 0), 0); // red numbers of the hidden sections
  const pick = (id) => { setOpen(false); onPick(id); };
  return (
    <div className="border-b border-slate-200 pb-3 pt-2">
      <div className="sm:hidden relative">
        {open && <button type="button" aria-label="বন্ধ করুন" onClick={() => setOpen(false)} className="fixed inset-0 z-[6] cursor-default" />}
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-haspopup="true"
          className={`relative ${open ? 'z-[7]' : ''} w-full h-12 px-4 rounded-xl bg-emerald-600 text-white text-sm font-bold flex items-center gap-2.5 cursor-pointer`}>
          <cur.icon className="w-5 h-5 shrink-0" /><span className="flex-1 text-left truncate">{cur.t}</span>
          <Badge n={waiting} /><ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <div className="absolute z-[7] left-0 right-0 top-full mt-1.5 max-h-[65dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl py-1">
            {tabs.map((x) => (
              <button key={x.id} type="button" onClick={() => pick(x.id)} aria-current={x.id === active}
                className={`w-full min-h-11 px-4 flex items-center gap-2.5 text-sm font-bold text-left cursor-pointer ${x.id === active ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700'}`}>
                <x.icon className="w-5 h-5 shrink-0 text-emerald-700" /><span className="flex-1">{x.t}</span><Badge n={x.n} />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="hidden sm:flex flex-wrap items-center gap-x-2 gap-y-3">
        {tabs.map((x) => (
          <button key={x.id} type="button" onClick={() => pick(x.id)}
            className={`relative px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${x.id === active ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            <x.icon className="w-4 h-4" /> {x.t}<Badge n={x.n} corner />
          </button>
        ))}
      </div>
    </div>
  );
}
