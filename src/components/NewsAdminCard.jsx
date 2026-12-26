import React, { useEffect, useState } from 'react';
import { BellRing, Loader2 } from 'lucide-react';
import { fetchNewsAdmin, newsAdmin } from '../services/api';

const KIND = { doc: '🐥 DOC রেট', ready: '🐔 রেডি রেট', book: '📚 বই', feed: '🌾 ফিড', note: '📢 ঘোষণা' };
const input = 'w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500';
const when = (t) => new Date(t).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Admin: automatic "new update" notifications (app + website): on/off switch, last items, own announcement. */
export default function NewsAdminCard({ adminKey, showToast }) {
  const [st, setSt] = useState(null); // { auto, items }
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const load = () => fetchNewsAdmin(adminKey).then(setSt);
  useEffect(() => { load(); }, [adminKey]);

  const toggle = async (on) => {
    setBusy(true);
    const r = await newsAdmin(adminKey, { action: 'auto', on });
    setBusy(false);
    if (r.ok) setSt((s) => ({ ...s, auto: !!r.auto })); else showToast(r.error || 'বদলানো যায়নি', 'error');
  };
  const send = async () => {
    if (!title.trim()) { showToast('শিরোনাম লিখুন', 'error'); return; }
    if (!window.confirm('এই ঘোষণা অ্যাপ ও ওয়েবসাইটের সবার ফোনে যাবে। পাঠাবেন?')) return;
    setBusy(true);
    const r = await newsAdmin(adminKey, { action: 'send', title, body: text });
    setBusy(false);
    if (r.ok) { showToast(`📢 ঘোষণা পাঠানো হয়েছে (ওয়েব নোটিফিকেশন ${r.sent} জনকে; অ্যাপে কিছুক্ষণের মধ্যে পৌঁছাবে)`); setTitle(''); setText(''); load(); }
    else showToast(r.error || 'পাঠানো যায়নি', 'error');
  };

  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><BellRing className="w-4 h-4 text-emerald-700" /> অটো নোটিফিকেশন (অ্যাপ + ওয়েবসাইট)</h3>
      <label className="flex items-start gap-2 text-xs font-bold text-slate-800 cursor-pointer">
        <input type="checkbox" disabled={busy || !st} checked={st?.auto !== false} onChange={(e) => toggle(e.target.checked)} className="mt-0.5 accent-emerald-600" />
        <span>নতুন কিছু আপডেট হলেই নিজে থেকে নোটিফিকেশন যাক
          <span className="block font-normal text-slate-500">বাচ্চার রেট দিলে শুধু বাচ্চার, রেডি মুরগির রেট দিলে শুধু রেডি মুরগির নোটিফিকেশন যায়। একই ধরনের নোটিফিকেশন ২ ঘণ্টার মধ্যে দুবার যায় না।</span></span>
      </label>
      <div className="space-y-2">
        <input className={input} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="নিজের ঘোষণা: শিরোনাম (যেমন: আজ বাজারে ডিমের দাম বেড়েছে)" />
        <input className={input} value={text} maxLength={160} onChange={(e) => setText(e.target.value)} placeholder="ছোট বিবরণ (ঐচ্ছিক)" />
        <button type="button" disabled={busy} onClick={send} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-xs cursor-pointer">
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BellRing className="w-3.5 h-3.5" />} ঘোষণা পাঠান
        </button>
      </div>
      {st?.items?.length > 0 && (
        <ul className="text-[11px] text-slate-600 space-y-1">
          {st.items.slice(0, 6).map((i) => <li key={i.id}><b>{KIND[i.k] || i.k}</b> · {i.title} <span className="text-slate-400">({when(i.t)})</span></li>)}
        </ul>
      )}
    </div>
  );
}
