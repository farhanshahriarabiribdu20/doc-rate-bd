import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, BellOff, Loader2, X } from 'lucide-react';
import { pushState, enablePush, disablePush, savedKinds, needsHomeScreen } from '../utils/push';

const KINDS = [['doc', '🐥 বাচ্চার রেট'], ['ready', '🐔 ব্রয়লারের রেট'], ['news', '📚 নতুন বই, ফিডের দাম ও খবর']];

/** The open panel. The server is asked only now, not on every page view. */
function Panel({ onClose, onChange }) {
  const [st, setSt] = useState(null); // { state, kinds }
  const [pick, setPick] = useState(() => savedKinds() || ['doc', 'ready', 'news']);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null); // { ok, text }
  const home = needsHomeScreen();

  useEffect(() => {
    let on = true;
    if (!home) pushState().then((s) => { if (!on) return; setSt(s); if (s.kinds) setPick(s.kinds); });
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => { on = false; window.removeEventListener('keydown', esc); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (k) => { setMsg(null); setPick((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k])); };
  const save = async () => {
    if (!pick.length) { setMsg({ ok: false, text: 'অন্তত একটি বেছে নিন' }); return; }
    setBusy(true); setMsg(null);
    const r = await enablePush(pick);
    setBusy(false);
    if (r.ok) { setSt({ state: 'on', kinds: pick }); setMsg({ ok: true, text: '✅ চালু হয়েছে। নতুন রেটের নোটিফিকেশন পাঠালে ফোনে আসবে।' }); onChange(); }
    else { setMsg({ ok: false, text: r.error }); if (r.denied) setSt({ state: 'denied', kinds: null }); }
  };
  const turnOff = async () => { setBusy(true); await disablePush(); setBusy(false); setSt({ state: 'off', kinds: null }); setMsg({ ok: true, text: 'নোটিফিকেশন বন্ধ হয়েছে।' }); onChange(); };

  const on = st?.state === 'on';
  const changed = on && [...pick].sort().join() !== [...(st.kinds || [])].sort().join();
  const note = (text) => <p className="text-sm text-slate-700 leading-relaxed bg-amber-50 border border-amber-200 rounded-xl p-3">{text}</p>;

  return (
    <div className="fixed inset-0 z-[120] bg-black/50 flex items-start justify-center p-3 pt-16 overflow-y-auto" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="নোটিফিকেশন" onClick={(e) => e.stopPropagation()} className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="font-black text-slate-900 flex items-center gap-2"><Bell className="w-5 h-5 text-emerald-700" /> রেটের নোটিফিকেশন</p>
          <button onClick={onClose} aria-label="বন্ধ করুন (প্যানেল)" className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        {home && note('আইফোনে নোটিফিকেশন পেতে Safari-র নিচের শেয়ার (⬆️) বাটন চেপে "Add to Home Screen" দিন। তারপর হোম স্ক্রিন থেকে সাইট খুলে এই ঘণ্টা চাপুন।')}
        {!home && !st && <p className="text-sm text-slate-500 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> দেখা হচ্ছে…</p>}
        {st?.state === 'unavailable' && note('এখন নোটিফিকেশন চালু করা যাচ্ছে না। ফেসবুক বা মেসেঞ্জারের ভেতরে থাকলে সাইটটা Chrome-এ খুলুন, অথবা একটু পরে আবার চেষ্টা করুন।')}
        {st?.state === 'denied' && note('এই ব্রাউজারে সাইটের নোটিফিকেশন আটকানো আছে। ব্রাউজারের সাইট সেটিংস থেকে Notification "Allow" করে পেজ রিফ্রেশ করুন।')}

        {(st?.state === 'off' || on) && (
          <>
            <p className="text-sm text-slate-600 leading-relaxed">{on ? 'নোটিফিকেশন চালু আছে।' : 'নতুন রেটের খবর ফোনে পেতে চালু করুন। একদম বিনামূল্যে, যখন খুশি বন্ধ করতে পারবেন।'}</p>
            <div className="flex flex-wrap gap-2">
              {KINDS.map(([k, t]) => (
                <button key={k} onClick={() => toggle(k)} aria-pressed={pick.includes(k)}
                  className={`px-3.5 py-2 rounded-full text-sm font-black border cursor-pointer transition ${pick.includes(k) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-300'}`}>
                  {pick.includes(k) ? '✓ ' : ''}{t}
                </button>
              ))}
            </div>
            {(!on || changed) && (
              <button onClick={save} disabled={busy} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-sm cursor-pointer">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Bell className="w-4 h-4" />} {on ? 'পছন্দ সেভ করুন' : 'নোটিফিকেশন চালু করুন'}
              </button>
            )}
            {on && (
              <button onClick={turnOff} disabled={busy} className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-60 font-bold text-sm cursor-pointer">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <BellOff className="w-4 h-4" />} বন্ধ করুন
              </button>
            )}
          </>
        )}
        {msg && <p role="status" className={`text-sm font-bold ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
      </div>
    </div>
  );
}

/** Bell icon in the top bar (owner, 30 Nov 2026). A green dot means this browser has notifications on. */
export default function NotifyBell({ lang }) {
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(() => !!savedKinds());
  const label = lang === 'bn' ? 'রেটের নোটিফিকেশন' : 'Rate notifications';
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={label}
        title={label}
        data-testid="notify-bell"
        className="relative flex items-center justify-center w-9 h-9 sm:w-7 sm:h-6 rounded-full bg-emerald-900/80 hover:bg-emerald-800 text-amber-300 border border-emerald-700/60 transition cursor-pointer"
      >
        <Bell className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
        {on && <span data-testid="notify-on" className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-950" />}
      </button>
      {open && createPortal(<Panel onClose={() => { setOpen(false); setOn(!!savedKinds()); }} onChange={() => setOn(!!savedKinds())} />, document.body)}
    </>
  );
}
