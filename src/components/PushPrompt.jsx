import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Loader2 } from 'lucide-react';
import { pushState, enablePush, disablePush, snooze, snoozed, needsHomeScreen } from '../utils/push';

const KINDS = [['doc', '🐥 বাচ্চার রেট'], ['ready', '🐔 ব্রয়লারের রেট']];

/** "Tell me when the new rate comes" card. Hidden when the browser/server cannot send notifications. */
export default function PushPrompt({ kind }) {
  const compact = !!kind; // on the DOC / ready tab the choice is already clear: that tab's rate
  const [st, setSt] = useState(null); // { state, kinds }
  const [pick, setPick] = useState(kind ? [kind] : ['doc', 'ready']);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [hidden, setHidden] = useState(() => snoozed());
  const home = typeof window !== 'undefined' && needsHomeScreen();

  useEffect(() => { let on = true; pushState().then((s) => { if (on) { setSt(s); if (s.kinds) setPick(s.kinds); } }); return () => { on = false; }; }, []);

  const toggle = (k) => setPick((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const turnOn = async (kinds = pick) => {
    if (!kinds.length) { setMsg('অন্তত একটি বেছে নিন'); return; }
    setBusy(true); setMsg('');
    const r = await enablePush(kinds);
    setBusy(false);
    if (r.ok) { setSt({ state: 'on', kinds }); setMsg('✅ চালু হয়েছে — নতুন রেট এলেই আপনাকে জানানো হবে।'); }
    else { setMsg(r.error); if (r.denied) setSt({ state: 'denied', kinds: null }); }
  };
  const turnOff = async () => { setBusy(true); await disablePush(); setBusy(false); setSt({ state: 'off', kinds: null }); setMsg(''); };

  if (home) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 leading-relaxed">
        <p className="font-black text-sm flex items-center gap-1.5"><Bell className="w-4 h-4" /> রেট এলেই ফোনে জানতে চান?</p>
        <p className="mt-1">আইফোনে নোটিফিকেশন পেতে Safari-র নিচের <b>শেয়ার (⬆️)</b> বাটন চেপে <b>"Add to Home Screen"</b> দিন। তারপর হোম স্ক্রিন থেকে সাইটটি খুলে এখানে নোটিফিকেশন চালু করুন।</p>
      </div>
    );
  }
  if (!st || st.state === 'unavailable' || st.state === 'denied') return null;

  if (st.state === 'on') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
        <span className="font-black text-emerald-800 flex items-center gap-1.5"><Bell className="w-4 h-4" /> নোটিফিকেশন চালু আছে</span>
        <span className="text-emerald-700 font-semibold">{KINDS.filter(([k]) => st.kinds?.includes(k)).map(([, t]) => t).join(' • ')}</span>
        {msg && <span className="text-emerald-700 font-bold">{msg}</span>}
        <button onClick={turnOff} disabled={busy} className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-slate-600 font-bold cursor-pointer hover:bg-slate-50">
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BellOff className="w-3.5 h-3.5" />} বন্ধ করুন
        </button>
      </div>
    );
  }

  if (hidden) return null;
  return (
    <div className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 to-white p-4 sm:p-5 shadow-xs">
      <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0"><Bell className="w-6 h-6" /></div>
          <div className="min-w-0">
            <p className="font-black text-slate-900 text-base sm:text-lg leading-snug">আজকের রেট এলেই ফোনে জানুন 🔔</p>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">রেটের ছবি দেওয়া মাত্র আপনার ফোনে নোটিফিকেশন আসবে, সাইটে বারবার ঢুকে দেখতে হবে না। একদম বিনামূল্যে, যখন খুশি বন্ধ করতে পারবেন।</p>
          </div>
        </div>
        <div className="md:w-72 md:shrink-0 space-y-2.5">
          {!compact && (
            <div className="flex flex-wrap gap-2">
              {KINDS.map(([k, t]) => (
                <button key={k} onClick={() => toggle(k)} aria-pressed={pick.includes(k)}
                  className={`px-3.5 py-2 rounded-full text-sm font-black border cursor-pointer transition ${pick.includes(k) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-300'}`}>
                  {pick.includes(k) ? '✓ ' : ''}{t}
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2">
            <button onClick={() => turnOn()} disabled={busy} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-sm sm:text-base cursor-pointer shadow-sm">
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bell className="w-4 h-4" />} নোটিফিকেশন চালু করুন
            </button>
            <button onClick={() => { snooze(); setHidden(true); }} className="px-3 py-3 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 cursor-pointer shrink-0">পরে</button>
          </div>
          {msg && <p className="text-xs font-bold text-red-600">{msg}</p>}
        </div>
      </div>
    </div>
  );
}
