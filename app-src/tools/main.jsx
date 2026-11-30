// The farmer app's tools page. It renders the website's own tool components, so a tool added to
// FarmTools.jsx (TOOLS) shows up here after the next deploy. The open tool is kept in the URL hash.
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ChevronLeft, ChevronRight, Calculator as CalcIcon } from 'lucide-react';
import './tools.css';
import { TOOLS } from '../../src/components/FarmTools';
import Calculator from '../../src/components/Calculator';

// inside the Android app the web clipboard is not available: use the app's own
if (window.FNApp) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.FNApp.copy(String(t)); return Promise.resolve(); } } });
}

const current = () => window.location.hash.slice(1);
const toList = () => { window.location.replace('#'); };
const back = () => { if (current()) toList(); else window.location.assign('/app'); };
window.fnBack = () => { back(); return true; }; // Android back button

const PROFIT = { id: 'profit', label: 'লাভ-ক্ষতি ক্যালকুলেটর', icon: CalcIcon, desc: 'বাচ্চা, ফিড ও বিক্রয়দর দিয়ে পুরো ব্যাচের হিসাব' };

function Page() {
  const [id, setId] = useState(current);
  useEffect(() => {
    const on = () => { setId(current()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const tool = TOOLS.find((t) => t.id === id);
  const Body = tool?.C;
  const title = tool ? tool.label : 'খামার টুলস';
  return (
    <div className="mx-auto max-w-[480px] min-h-screen bg-white">
      <header className="sticky top-0 z-10 flex items-center gap-3 px-3.5 py-3 text-white rounded-b-3xl bg-linear-to-br from-[#0a3d19] to-[#1b7a2f]">
        <button onClick={back} aria-label="পেছনে যান" className="w-11 h-11 rounded-2xl bg-white/20 flex items-center justify-center"><ChevronLeft className="w-6 h-6" /></button>
        <h1 className="text-lg font-bold">{title}</h1>
      </header>
      <main className="p-3.5">
        {tool ? (
          <>
            <p className="text-xs text-slate-500 mb-4">{tool.desc}</p>
            <Body key={tool.id} />
          </>
        ) : (
          <div className="flex flex-col gap-2.5">
            {[PROFIT, ...TOOLS].map((t) => {
              const Icon = t.icon;
              return (
                <a key={t.id} href={`#${t.id}`} className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <span className="w-10 h-10 shrink-0 rounded-xl bg-emerald-50 text-emerald-800 flex items-center justify-center"><Icon className="w-5 h-5" /></span>
                  <span className="min-w-0 flex-1"><b className="block text-sm text-slate-900">{t.label}</b><span className="block text-xs text-slate-500">{t.desc}</span></span>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </a>
              );
            })}
          </div>
        )}
      </main>
      <Calculator isOpen={id === 'profit'} onClose={toList} rates={[]} lang="bn" />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<Page />);
