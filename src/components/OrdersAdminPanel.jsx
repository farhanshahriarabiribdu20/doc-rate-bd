import React, { useEffect, useState } from 'react';
import { AlertTriangle, Ban, CalendarDays, Check, Loader2, MapPin, Phone, RefreshCw, Trash2, Truck, X } from 'lucide-react';
import { ordersAdmin } from '../services/api';
import OrderDateFilter, { byDate } from './OrderDateFilter';

const BREED = { broiler: 'ব্রয়লার', layer: 'লেয়ার', cock: 'কক', color: 'কালার', classic: 'সোনালী ক্লাসিক', hybrid: 'সোনালী হাইব্রিড', desi: 'দেশি', sonali: 'সোনালী' }; // = ORDER_BREEDS in api/_orders.js (সোনালী: old orders)
const GRADE = { A: 'এ গ্রেড', M: 'মিডিয়াম', 'B+': 'বি প্লাস' };
const kind = (x) => [GRADE[x.g], x.c].filter(Boolean).join(' · ');
const ST = { new: ['নতুন', 'bg-red-600 text-white'], ok: ['নিশ্চিত', 'bg-emerald-600 text-white'], done: ['ডেলিভারি হয়েছে', 'bg-slate-200 text-slate-700'], no: ['বাতিল', 'bg-slate-200 text-slate-600'] };
const FILTERS = [['new', 'নতুন'], ['ok', 'নিশ্চিত'], ['done', 'ডেলিভারি'], ['no', 'বাতিল'], ['all', 'সব']];
const bn = (n) => Number(n || 0).toLocaleString('bn-BD');
const day = (d) => new Date(`${d}T12:00:00+06:00`).toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' });
const at = (t) => new Date(t).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });
const btn = 'flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl border border-slate-300 bg-white text-slate-700 disabled:opacity-50 font-black text-xs cursor-pointer whitespace-nowrap';
const days = (t) => Math.floor((Date.now() - t) / 86400e3);
const about = (o) => [o.h.done || o.h.no ? `ডেলিভারি নিয়েছেন ${bn(o.h.done)}টি` : 'আগে কোনো অর্ডার শেষ হয়নি', o.h.no ? `বাতিল ${bn(o.h.no)}টি` : '', o.pc ? (days(o.pc) ? `প্রোফাইল ${bn(days(o.pc))} দিনের পুরোনো` : 'আজকের নতুন প্রোফাইল') : ''].filter(Boolean).join(' · ');
const wa = (p) => (p[0] === '+' ? p.slice(1) : `88${p}`);

/** Admin section "বাচ্চার অর্ডার": chick orders from the app's Home (api/_orders.js). `onItems` keeps the red number of new orders right. */
export default function OrdersAdminPanel({ adminKey, showToast, onItems }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [f, setF] = useState('new');
  const [when, setWhen] = useState({ by: 'day', d: '' });
  const put = (d) => { setData(d); onItems(d.items); };
  const load = () => { setFailed(false); setBusy('load'); ordersAdmin(adminKey).then((r) => { setBusy(''); if (r.data) put(r.data); else setFailed(true); }); };
  useEffect(load, [adminKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (id, body, msg) => {
    setBusy(id);
    const r = await ordersAdmin(adminKey, { ...body, id });
    setBusy('');
    if (r.data) { put(r.data); showToast(msg); } else showToast(r.error || 'সেভ হয়নি', 'error');
  };
  const items = data?.items || [];
  const dated = byDate(items, when);
  const shown = dated.filter((o) => f === 'all' || o.st === f);
  if (when.by === 'day' && (f === 'new' || f === 'ok')) shown.sort((a, b) => a.day.localeCompare(b.day)); // what is due first stands first
  // what has to be delivered from today on, per day and breed + grade + company
  const need = {};
  dated.filter((o) => (o.st === 'new' || o.st === 'ok') && o.day >= data.today).forEach((o) => { const d = (need[o.day] ||= {}); o.items.forEach((x) => { const k = [BREED[x.b] || x.b, kind(x)].filter(Boolean).join(' · '); d[k] = (d[k] || 0) + x.q; }); });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-black text-slate-800">বাচ্চার অর্ডার</h3>
        <button type="button" onClick={load} disabled={!!busy} className={btn}><RefreshCw className={`w-3.5 h-3.5 ${busy === 'load' ? 'animate-spin' : ''}`} /> রিফ্রেশ</button>
      </div>
      {failed && <p className="text-sm font-bold text-rose-700">অর্ডার আনা যায়নি। আবার রিফ্রেশ করুন।</p>}
      {!data && !failed && <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />}
      {data && <OrderDateFilter items={items} v={when} set={setWhen} delivery />}
      {Object.keys(need).length > 0 && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-3 space-y-2">
          <p className="text-sm font-black text-slate-800">কোন দিন কত বাচ্চা লাগবে (নতুন ও নিশ্চিত)</p>
          {Object.keys(need).sort().map((d) => (
            <div key={d} className="text-sm text-slate-800 border-t border-emerald-200 pt-2"><b>{day(d)}</b>{Object.entries(need[d]).map(([k, q]) => <div key={k} className="flex justify-between gap-3 py-0.5"><span className="break-words min-w-0">{k}</span><b className="whitespace-nowrap">{bn(q)} পিস</b></div>)}</div>
          ))}
        </div>
      )}
      {data && (
        <div className="flex flex-wrap gap-2">{FILTERS.map(([k, t]) => {
          const n = k === 'all' ? dated.length : dated.filter((o) => o.st === k).length;
          return <button key={k} type="button" onClick={() => setF(k)} aria-pressed={f === k} className={`min-h-10 px-3.5 rounded-full text-xs font-black cursor-pointer ${f === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{t} {n > 0 && bn(n)}</button>;
        })}</div>
      )}
      {data && !shown.length && <p className="text-sm text-slate-600">এখানে কোনো অর্ডার নেই।</p>}
      {shown.map((o) => (
        <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2"><b className="text-base text-slate-900 break-words min-w-0">{o.n} <span className="text-xs text-slate-500 font-semibold">#{String(o.id).slice(-6).toUpperCase()}</span></b><span className={`px-2.5 py-1 rounded-full text-xs font-black whitespace-nowrap ${(ST[o.st] || ST.new)[1]}`}>{(ST[o.st] || ST.new)[0]}</span></div>
          <ul className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5">{o.items.map((x) => <li key={x.b} className="flex justify-between gap-3 py-1 text-sm font-bold text-slate-900"><span className="break-words min-w-0">{BREED[x.b] || x.b}{kind(x) && <span className="block text-xs text-slate-600">{kind(x)}</span>}</span><span className="whitespace-nowrap">{bn(x.q)} পিস</span></li>)}</ul>
          <p className="flex items-center gap-2 text-sm font-bold text-slate-800"><CalendarDays className="w-4 h-4 shrink-0 text-emerald-700" /> {day(o.day)}</p>
          <p className="flex items-start gap-2 text-sm text-slate-700"><MapPin className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700" /> <span className="break-words min-w-0">{[o.ad, o.dt].filter(Boolean).join(', ')}</span></p>
          {o.note && <p className="text-sm text-slate-700 bg-slate-50 rounded-lg p-2 break-words whitespace-pre-wrap">{o.note}</p>}
          {o.fl.length > 0 && !o.bl && <p className="flex items-start gap-2 text-sm font-bold text-red-800 bg-red-50 border border-red-200 rounded-lg p-2"><AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> <span>যাচাই করুন: {o.fl.join(', ')}</span></p>}
          {o.bl && <p className="flex items-center gap-2 text-sm font-bold text-slate-700 bg-slate-100 rounded-lg p-2"><Ban className="w-4 h-4 shrink-0" /> ব্লক করা</p>}
          <p className="text-xs font-bold text-slate-600">{about(o)}</p>
          <p className="text-xs text-slate-500">অর্ডার দিয়েছেন {at(o.t)}</p>
          <div className="grid grid-cols-2 gap-2">
            <a href={`tel:${o.ph}`} className={btn}><Phone className="w-3.5 h-3.5" /> {o.ph}</a>
            <a href={`https://wa.me/${wa(o.ph)}`} target="_blank" rel="noopener noreferrer" className={btn}>WhatsApp</a>
            {o.st === 'new' && <button type="button" disabled={!!busy} onClick={() => act(o.id, { action: 'st', st: 'ok' }, '✅ অর্ডার নিশ্চিত হয়েছে')} className={`${btn} !bg-emerald-600 !text-white !border-emerald-600`}><Check className="w-3.5 h-3.5" /> নিশ্চিত করুন</button>}
            {o.st === 'ok' && <button type="button" disabled={!!busy} onClick={() => act(o.id, { action: 'st', st: 'done' }, '✅ ডেলিভারি হয়েছে')} className={`${btn} !bg-emerald-600 !text-white !border-emerald-600`}><Truck className="w-3.5 h-3.5" /> ডেলিভারি হয়েছে</button>}
            {(o.st === 'new' || o.st === 'ok') && <button type="button" disabled={!!busy} onClick={() => window.confirm('অর্ডারটি বাতিল করবেন?') && act(o.id, { action: 'st', st: 'no' }, 'অর্ডার বাতিল হয়েছে')} className={`${btn} !text-rose-700`}><X className="w-3.5 h-3.5" /> বাতিল</button>}
            {o.st !== 'done' && !o.bl && <button type="button" disabled={!!busy} onClick={() => window.confirm(`${o.n}-কে ব্লক করবেন? এই প্রোফাইল ও নম্বর থেকে আর অর্ডার আসবে না, অপেক্ষায় থাকা অর্ডারও বাতিল হবে।`) && act(o.id, { action: 'ban' }, 'ব্লক করা হয়েছে')} className={`${btn} !text-rose-700`}><Ban className="w-3.5 h-3.5" /> ব্লক করুন</button>}
            {(o.st === 'done' || o.st === 'no') && <button type="button" disabled={!!busy} onClick={() => act(o.id, { action: 'st', st: 'new' }, 'আবার নতুন অর্ডারে গেছে')} className={btn}>আবার চালু করুন</button>}
            {(o.st === 'done' || o.st === 'no') && <button type="button" disabled={!!busy} onClick={() => window.confirm('অর্ডারটি একেবারে মুছে ফেলবেন? আর ফেরানো যাবে না।') && act(o.id, { action: 'del' }, 'মুছে গেছে')} className={`${btn} !text-rose-700`}><Trash2 className="w-3.5 h-3.5" /> মুছুন</button>}
          </div>
        </div>
      ))}
      {data?.bans?.length > 0 && (
        <details className="rounded-2xl border border-slate-200 bg-white p-3.5">
          <summary className="text-sm font-black text-slate-800 cursor-pointer">ব্লক করা ক্রেতা ({bn(data.bans.length)})</summary>
          {data.bans.map((x) => (
            <div key={x.i} className="flex items-center justify-between gap-2 border-t border-slate-100 mt-2 pt-2"><span className="text-sm text-slate-800 break-words min-w-0">{x.n} <small className="text-slate-500">(নম্বরের শেষ {x.e})</small></span>
              <button type="button" disabled={!!busy} onClick={() => act('', { action: 'unban', b: x.i }, 'ব্লক তুলে নেওয়া হয়েছে')} className={btn}>ব্লক তুলে নিন</button></div>
          ))}
        </details>
      )}
    </div>
  );
}
