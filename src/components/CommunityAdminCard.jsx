import React, { useEffect, useState, useCallback } from 'react';
import { Users, RefreshCw, Loader2, Trash2, Ban } from 'lucide-react';
import { fetchCommunityAdmin, communityAdminAction } from '../services/api';

const TOPICS = { rate: 'রেট', dis: 'রোগ', feed: 'ফিড', sell: 'কেনাবেচা', other: 'অন্যান্য' };
const when = (t) => new Date(t).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Admin: the app's community board. Everything older than 30 days is removed by the server on its own; here the admin can delete a post
 *  (its answers and pictures go with it) or ban the sender's device and network (one-way marks, no names or numbers). board 't' = "ডিলার ও পাইকার পোস্ট". */
export default function CommunityAdminCard({ adminKey, board = '' }) {
  const title = board === 't' ? 'ডিলার ও পাইকার পোস্ট' : 'খামারি পোস্ট';
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetchCommunityAdmin(adminKey, board);
    if (r) setData(r);
    setFailed(!r);
    setLoading(false);
  }, [adminKey, board]);

  useEffect(() => { load(); }, [load]);

  const remove = async (m) => {
    setBusy(m.id);
    if (await communityAdminAction(adminKey, { ids: [m.id] })) await load(); else setFailed(true);
    setBusy('');
  };
  const ban = async (m) => {
    if (!window.confirm(`${m.name} এর ডিভাইস ও নেটওয়ার্ক থেকে আর লেখা বন্ধ করবেন? তার সব লেখা মুছে যাবে।`)) return;
    setBusy(m.id);
    if (await communityAdminAction(adminKey, { action: 'ban', dev: m.dev, ip: m.ip })) {
      const mine = data.items.filter((x) => (m.dev && x.dev === m.dev) || (m.ip && x.ip === m.ip)).map((x) => x.id);
      for (let i = 0; i < mine.length; i += 100) await communityAdminAction(adminKey, { ids: mine.slice(i, i + 100) });
      await load();
    } else setFailed(true);
    setBusy('');
  };

  const posts = data?.items ? data.items.filter((m) => !m.re) : [];
  const repliesOf = (id) => (data?.items || []).filter((m) => m.re === id);

  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-black text-slate-900"><Users className="w-5 h-5 text-emerald-700" /> {title}</div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} রিফ্রেশ
        </button>
      </div>
      <p className="text-xs font-semibold text-slate-600">{data?.keepDays || 30} দিনের পুরোনো সব পোস্ট, উত্তর আর ছবি নিজে থেকে মুছে যায়।</p>
      {failed && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">{title} আনা বা বদলানো যায়নি। আবার চেষ্টা করুন।</div>}
      {data && data.enabled === false && <p className="text-xs font-bold text-slate-600">{title} চালু নেই (শুধু Supabase স্টোরে চলে)।</p>}
      {data && data.enabled !== false && (
        posts.length === 0 ? <p className="text-xs font-bold text-slate-500">এখনো কোনো পোস্ট নেই।</p> : (
          <ul className="space-y-2 max-h-[28rem] overflow-y-auto">
            {[...posts].reverse().map((m) => (
              <li key={m.id} className="rounded-xl bg-white border border-slate-200 p-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-bold">
                  <span className="text-slate-800">{m.name}{m.mod ? ' (অ্যাডমিন)' : ''} · {board === 't' ? ({ dealer: 'ডিলার', paikar: 'পাইকার' }[m.pt] || '') : TOPICS[m.c] || 'অন্যান্য'}</span><span>{when(m.t)}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900 mt-1 break-words whitespace-pre-line">{m.text}</p>
                {m.img && <img src={m.img} alt="" loading="lazy" className="mt-2 max-h-40 rounded-lg border border-slate-200" />}
                {repliesOf(m.id).length > 0 && (
                  <ul className="mt-2 space-y-1 border-l-2 border-emerald-200 pl-2">
                    {repliesOf(m.id).map((r) => (
                      <li key={r.id} className="text-xs text-slate-700 break-words">
                        <b>{r.name}:</b> {r.text}{r.img ? ' 📷' : ''}
                        <button disabled={busy === r.id} onClick={() => remove(r)} className="ml-2 text-red-700 font-bold cursor-pointer disabled:opacity-50">মুছুন</button>
                        <button disabled={busy === r.id} onClick={() => ban(r)} className="ml-2 text-slate-600 font-bold cursor-pointer disabled:opacity-50">ব্যান</button>
                      </li>
                    ))}
                  </ul>
                )}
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
