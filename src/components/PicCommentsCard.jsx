import React, { useCallback, useEffect, useState } from 'react';
import { MessageCircle, RefreshCw, Loader2 } from 'lucide-react';
import { fetchPicComments, deletePicComments, communityAdminAction } from '../services/api';

const when = (t) => new Date(t).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Admin (picture tab; books tab with `book`): the comments app users wrote under the rate pictures or the books; delete one, or ban its sender (same ban list as the community board). */
export default function PicCommentsCard({ adminKey, images, book = false, ads = false, quiz = false }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true);
    const r = await fetchPicComments(adminKey, quiz ? 'quiz' : ads ? 'ads' : book ? 'books' : 'pics');
    if (r) setData(r);
    setFailed(!r);
    setBusy(false);
  }, [adminKey, ads, book, quiz]);
  useEffect(() => { load(); }, [load]);

  const remove = async (ids) => { setBusy(true); if (await deletePicComments(adminKey, ids)) await load(); else setFailed(true); setBusy(false); };
  const ban = async (m) => {
    if (!window.confirm(`${m.name} এর ডিভাইস ও নেটওয়ার্ক থেকে আর লেখা বন্ধ করবেন? ছবি ও বইয়ের নিচে তার সব কমেন্ট মুছে যাবে।`)) return;
    setBusy(true);
    if (await communityAdminAction(adminKey, { action: 'ban', dev: m.dev, ip: m.ip })) await remove(data.items.filter((x) => x.dev === m.dev || x.ip === m.ip).map((x) => x.id));
    else setFailed(true);
    setBusy(false);
  };
  const items = (data?.items || []).filter((m) => String(m.pic).startsWith(quiz ? 'q-' : ads ? 'ml-' : book ? 'b-' : 'g-'));
  return (
    <section className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-black text-slate-900"><MessageCircle className="w-5 h-5 text-emerald-700" /> {quiz ? 'প্রশ্নের কমেন্ট' : ads ? 'কেনা-বেচার কমেন্ট' : book ? 'বইয়ের কমেন্ট' : 'ছবির কমেন্ট'}</div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer">
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} রিফ্রেশ
        </button>
      </div>
      {failed && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">আনা বা বদলানো যায়নি। আবার চেষ্টা করুন।</div>}
      {data && !items.length && <p className="text-xs font-bold text-slate-500">এখনো কোনো কমেন্ট নেই।</p>}
      <ul className="space-y-2 max-h-96 overflow-y-auto">
        {items.map((m) => (
          <li key={m.id} className="rounded-xl bg-white border border-slate-200 p-2.5 text-sm">
            <div className="flex justify-between gap-2 text-[11px] font-bold text-slate-500"><span className="text-slate-800">{m.name}{m.rp ? ` · ${m.rp}টি রিপোর্ট` : ''}</span><span>{when(m.t)}</span></div>
            <p className="font-semibold text-slate-900 break-words whitespace-pre-line">{m.text}</p>
            <div className="flex items-center gap-3 mt-1 text-xs font-bold">
              <button disabled={busy} onClick={() => remove([m.id])} className="py-1 text-red-700 cursor-pointer disabled:opacity-50">মুছুন</button>
              <button disabled={busy} onClick={() => ban(m)} className="py-1 text-slate-600 cursor-pointer disabled:opacity-50">ব্যান</button>
              <span className="ml-auto truncate font-semibold text-slate-400">{images.find((i) => i.id === m.pic)?.caption || ''}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
