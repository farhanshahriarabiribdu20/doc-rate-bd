import React, { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Check, Loader2, MessageCircle, Phone, RefreshCw, Trash2 } from 'lucide-react';
import { fetchTrusted, trustedAction } from '../services/api';

const time = (t) => new Date(t).toLocaleTimeString('bn-BD', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });
const wa = (x) => `https://wa.me/${x.ph[0] === '+' ? x.ph.slice(1) : `88${x.ph}`}?text=${encodeURIComponent(`${x.n} ভাই, আজকের ${x.ml} মোকামের রেটটা ফসল নেক্সা অ্যাপে দিয়ে দিন। (বাজার দর → রেট দিন → মোকাম)`)}`;
const btn = 'p-2 rounded-lg border cursor-pointer disabled:opacity-50';

/** Admin: people approved to give one mokam's rate every day. They ask from the app (send a rate -> mokam); call them once before approving. */
export default function TrustedGiversCard({ adminKey }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const load = useCallback(async () => {
    setBusy('load');
    const r = await fetchTrusted(adminKey);
    if (r) setData(r);
    setFailed(!r);
    setBusy('');
  }, [adminKey]);
  useEffect(() => { load(); }, [load]);
  const act = async (x, action) => {
    if (action === 'del' && !window.confirm(`${x.n} (${x.ml}) কে বাদ দেবেন?`)) return;
    setBusy(`${x.i}${x.mk}`); setMsg('');
    const r = await trustedAction(adminKey, { action, i: x.i, mk: x.mk });
    if (r.ok) await load(); else setMsg(r.error || 'হয়নি, আবার চেষ্টা করুন।');
    setBusy('');
  };
  if (data?.enabled === false) return null;
  const items = data?.items || [];
  const waiting = items.filter((x) => x.s !== 1);
  const givers = items.filter((x) => x.s === 1).sort((a, b) => (a.last ? 1 : 0) - (b.last ? 1 : 0));
  const row = (x) => (
    <li key={`${x.i}${x.mk}`} className="rounded-xl bg-white border border-slate-200 p-2.5 flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="text-sm font-black text-slate-900 truncate">{x.n} · {x.ml}</div>
        <div className="text-xs font-semibold text-slate-600">{x.dt} · {x.ph}</div>
        {x.s === 1 && <div className={`text-xs font-bold ${x.last ? 'text-emerald-700' : 'text-rose-700'}`}>{x.last ? `আজ দিয়েছেন · ${time(x.last)}` : 'আজ বাকি'}</div>}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {x.s !== 1 && <a href={`tel:${x.ph}`} aria-label="কল করুন" className={`${btn} border-slate-200 bg-white text-slate-700`}><Phone className="w-4 h-4" /></a>}
        {x.s === 1 && !x.last && <a href={wa(x)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp-এ মনে করিয়ে দিন" className={`${btn} border-emerald-200 bg-white text-emerald-700`}><MessageCircle className="w-4 h-4" /></a>}
        {x.s !== 1 && <button type="button" onClick={() => act(x, 'ok')} disabled={!!busy} aria-label="অনুমোদন দিন" className={`${btn} border-emerald-600 bg-emerald-600 text-white`}><Check className="w-4 h-4" /></button>}
        <button type="button" onClick={() => act(x, 'del')} disabled={!!busy} aria-label="বাদ দিন" className={`${btn} border-red-200 bg-white text-red-600`}><Trash2 className="w-4 h-4" /></button>
      </div>
    </li>
  );
  return (
    <section className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><BadgeCheck className="w-4 h-4 text-sky-700" /> বিশ্বস্ত রেটদাতা ({givers.length})</h3>
        <button type="button" onClick={load} disabled={!!busy} aria-label="রিফ্রেশ" className={`${btn} border-slate-200 bg-white text-slate-700`}>{busy === 'load' ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}</button>
      </div>
      {failed && <div className="text-xs font-bold text-red-700">তালিকা আনা যায়নি। আবার চেষ্টা করুন।</div>}
      {msg && <div className="text-xs font-bold text-red-700">{msg}</div>}
      {waiting.length > 0 && <><div className="text-xs font-black text-amber-800">নতুন আবেদন ({waiting.length})</div><ul className="space-y-2">{waiting.map(row)}</ul></>}
      {givers.length > 0 && <ul className="space-y-2">{givers.map(row)}</ul>}
      {data && !items.length && <p className="text-xs font-bold text-slate-500">এখনো কেউ আবেদন করেননি।</p>}
    </section>
  );
}
