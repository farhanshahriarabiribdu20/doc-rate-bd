import React, { useEffect, useState } from 'react';
import { Loader2, Megaphone } from 'lucide-react';
import { fetchChickRates, saveAppNote } from '../services/api';

/** Admin: the moving notice board at the top of the app's Home. One save = one write; empty = hidden. */
export default function AppNoteCard({ adminKey, showToast }) {
  const [text, setText] = useState('');
  const [saved, setSaved] = useState(null); // null = not read yet, so an unread notice is never overwritten by an empty box
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = () => {
    setFailed(false);
    fetchChickRates().then((d) => {
      if (!d || typeof d.note !== 'string') { setFailed(true); return; }
      setText(d.note); setSaved(d.note);
    });
  };
  useEffect(load, []);
  const save = async (value) => {
    setBusy(true);
    const r = await saveAppNote(adminKey, value);
    setBusy(false);
    if (!r.ok) { showToast(r.error || 'সেভ হয়নি', 'error'); return; }
    setText(r.note); setSaved(r.note);
    showToast(r.note ? '✅ নোটিশ সেভ হয়েছে, ১-২ মিনিটে অ্যাপে দেখাবে' : '✅ নোটিশ বোর্ড বন্ধ হয়েছে');
  };
  return (
    <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><Megaphone className="w-4 h-4 text-emerald-700" /> অ্যাপের নোটিশ বোর্ড</h3>
        {saved !== null && <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${saved ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>{saved ? 'চলছে' : 'বন্ধ'}</span>}
      </div>
      <textarea rows={3} maxLength={600} disabled={saved === null} value={text} onChange={(e) => setText(e.target.value)} aria-label="অ্যাপের নোটিশ" placeholder="নোটিশ লিখুন। একাধিক হলে আলাদা লাইনে।" className="w-full p-2.5 bg-white border border-emerald-300 rounded-xl text-sm font-medium text-slate-800 disabled:opacity-60" />
      {failed && <p className="text-xs font-bold text-rose-700">আগের নোটিশ আনা যায়নি। <button type="button" onClick={load} className="underline cursor-pointer">আবার আনুন</button></p>}
      <div className="flex items-center gap-2">
        <button type="button" disabled={busy || saved === null || text.trim() === saved} onClick={() => save(text)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs cursor-pointer">
          {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />} সেভ করুন
        </button>
        {saved && <button type="button" disabled={busy} onClick={() => save('')} className="px-4 py-2.5 rounded-xl border border-rose-300 bg-white text-rose-700 disabled:opacity-50 font-black text-xs cursor-pointer">নোটিশ বন্ধ করুন</button>}
      </div>
    </div>
  );
}
