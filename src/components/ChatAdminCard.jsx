import React, { useEffect, useState, useCallback } from 'react';
import { MessageSquare, RefreshCw, Loader2, Trash2, Ban, Pin, Send } from 'lucide-react';
import { fetchChatAdmin, chatAdminAction } from '../services/api';

const TOPICS = { rate: 'রেট', dis: 'রোগ', feed: 'ফিড', sell: 'কেনাবেচা', other: 'অন্যান্য' };
const when = (t) => new Date(t).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Admin: the app's rate chat. Delete a message, or ban the sender's device and network (marks are one-way codes, no names or numbers). */
export default function ChatAdminCard({ adminKey }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [text, setText] = useState('');
  const [topic, setTopic] = useState('rate');
  const [note, setNote] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetchChatAdmin(adminKey);
    if (r) setData(r);
    setFailed(!r);
    setLoading(false);
  }, [adminKey]);

  useEffect(() => { load(); }, [load]);

  // the admin writes in the room (shown with an "অ্যাডমিন" badge) or pins a notice at the top of the chat
  const post = async () => {
    if (!text.trim()) return;
    setBusy('post'); setNote('');
    if (await chatAdminAction(adminKey, { action: 'admin_post', text, c: topic })) { setText(''); setNote('মেসেজ পাঠানো হয়েছে'); await load(); } else setFailed(true);
    setBusy('');
  };
  const pin = async (value) => {
    setBusy('pin'); setNote('');
    if (await chatAdminAction(adminKey, { action: 'pin', text: value })) { setNote(value ? 'চ্যাটের মাথায় পিন করা হয়েছে (অ্যাপে চ্যাট আবার খুললে দেখাবে)' : 'পিন সরানো হয়েছে'); await load(); } else setFailed(true);
    setBusy('');
  };

  const remove = async (m) => {
    setBusy(m.id);
    if (await chatAdminAction(adminKey, { ids: [m.id] })) setData((d) => ({ ...d, items: d.items.filter((x) => x.id !== m.id) }));
    else setFailed(true);
    setBusy('');
  };
  const ban = async (m) => {
    if (!window.confirm(`${m.name} এর ডিভাইস ও নেটওয়ার্ক থেকে আর মেসেজ পাঠানো বন্ধ করবেন? তার সব মেসেজও মুছে যাবে।`)) return;
    setBusy(m.id);
    const ok = await chatAdminAction(adminKey, { action: 'ban', dev: m.dev, ip: m.ip });
    if (ok) {
      const mine = data.items.filter((x) => x.dev === m.dev || x.ip === m.ip).map((x) => x.id);
      await chatAdminAction(adminKey, { ids: mine });
      await load();
    } else setFailed(true);
    setBusy('');
  };

  return (
    <section className="rounded-2xl border border-sky-200 bg-sky-50 p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-black text-slate-900"><MessageSquare className="w-5 h-5 text-sky-700" /> অ্যাপের ফসল নেক্সা লাইভ চ্যাট</div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} রিফ্রেশ
        </button>
      </div>
      <div className="rounded-xl bg-white border border-sky-200 p-2.5 space-y-2">
        <div className="text-xs font-black text-slate-800">অ্যাডমিন হিসেবে লিখুন বা পিন করুন</div>
        {data?.pin?.text && <div className="text-xs rounded-lg bg-amber-50 border border-amber-200 p-2 font-semibold text-amber-900 break-words">📌 এখন পিন করা: {data.pin.text}</div>}
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={3} placeholder="নিয়ম, জরুরি খবর বা উত্তর লিখুন"
          className="w-full rounded-lg border border-slate-300 p-2 text-sm font-semibold text-slate-900" />
        <div className="flex flex-wrap items-center gap-2">
          <select value={topic} onChange={(e) => setTopic(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-bold">
            {Object.entries(TOPICS).map(([k, v]) => <option key={k} value={k}>বিষয়: {v}</option>)}
          </select>
          <button disabled={busy === 'post' || !text.trim()} onClick={post} className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"><Send className="w-3.5 h-3.5" /> মেসেজ পাঠান</button>
          <button disabled={busy === 'pin' || !text.trim()} onClick={() => pin(text)} className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-bold cursor-pointer disabled:opacity-50"><Pin className="w-3.5 h-3.5" /> পিন করুন</button>
          {data?.pin?.text && <button disabled={busy === 'pin'} onClick={() => pin('')} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50">পিন সরান</button>}
        </div>
        {note && <div className="text-xs font-bold text-emerald-700">{note}</div>}
      </div>
      {failed && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">চ্যাট আনা বা বদলানো যায়নি। আবার চেষ্টা করুন।</div>}
      {data && data.enabled === false && <p className="text-xs font-bold text-slate-600">চ্যাট চালু নেই (শুধু Supabase স্টোরে চলে)।</p>}
      {data && data.enabled !== false && (
        data.items.length === 0 ? <p className="text-xs font-bold text-slate-500">এখনো কোনো মেসেজ নেই।</p> : (
          <ul className="space-y-2 max-h-96 overflow-y-auto">
            {[...data.items].reverse().map((m) => (
              <li key={m.id} className="rounded-xl bg-white border border-slate-200 p-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-bold">
                  <span className="text-slate-800">{m.name}{m.mod ? ' (অ্যাডমিন)' : ''} · {TOPICS[m.c] || 'রেট'}{m.q ? ' · প্রশ্ন' : ''}</span><span>{when(m.t)}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1 break-words">{m.text}</p>
                <div className="flex gap-2 mt-2">
                  <button disabled={busy === m.id} onClick={() => remove(m)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-red-200 text-red-700 text-xs font-bold cursor-pointer disabled:opacity-50"><Trash2 className="w-3.5 h-3.5" /> মুছুন</button>
                  <button disabled={busy === m.id} onClick={() => ban(m)} className="flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"><Ban className="w-3.5 h-3.5" /> ব্যান</button>
                </div>
              </li>
            ))}
          </ul>
        )
      )}
    </section>
  );
}
