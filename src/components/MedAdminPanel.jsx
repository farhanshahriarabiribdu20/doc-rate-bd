import React, { useEffect, useState } from 'react';
import { AlertTriangle, Ban, Check, Loader2, MapPin, Phone, Plus, RefreshCw, Save, Trash2, Truck, X } from 'lucide-react';
import { medAdmin } from '../services/api';

const ST = { new: ['নতুন', 'bg-red-600 text-white'], ok: ['নিশ্চিত', 'bg-emerald-600 text-white'], done: ['ডেলিভারি হয়েছে', 'bg-slate-200 text-slate-700'], no: ['বাতিল', 'bg-slate-200 text-slate-600'] };
const FILTERS = [['new', 'নতুন'], ['ok', 'নিশ্চিত'], ['done', 'ডেলিভারি'], ['no', 'বাতিল'], ['all', 'সব']];
const BIRD = { broiler: 'ব্রয়লার', layer: 'লেয়ার', color: 'কালার', sonali: 'সোনালী', cock: 'কক', desi: 'দেশি', fayoumi: 'ফাওমি' }; // = BIRDS in api/_medshop.js
// standard packages: k-<kind><bird>, so the same kind of another bird can be found
const kindOf = (id) => id.replace(new RegExp(`(${Object.keys(BIRD).join('|')})$`), '');
const bn = (n) => Number(n || 0).toLocaleString('bn-BD');
const en = (v) => String(v).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^0-9]/g, '');
const at = (t) => new Date(t).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });
const wa = (p) => (p[0] === '+' ? p.slice(1) : `88${p}`);
const btn = 'flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl border border-slate-300 bg-white text-slate-700 disabled:opacity-50 font-black text-xs cursor-pointer whitespace-nowrap';
const box = 'w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900';
// what is typed: contents one per line, numbers as text
const toForm = (items) => items.map((x) => ({ ...x, l: x.l.join('\n'), s: x.s.map((y) => ({ c: String(y.c), p: y.p ? String(y.p) : '' })) }));
const toList = (form) => form.map((x) => ({ ...x, l: x.l.split('\n'), s: x.s.filter((y) => y.c || y.p).map((y) => ({ c: Number(y.c), p: Number(y.p) })) }));

/** Admin section "মেডিসিন ও প্যাকেজ": packages of the app's medicine tab and their orders (api/_medshop.js). */
export default function MedAdminPanel({ adminKey, showToast, onItems }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [f, setF] = useState('new');
  const [bird, setBird] = useState('broiler');
  const [err, setErr] = useState('');
  const put = (d, withForm) => { setData(d); onItems(d.items); if (withForm) setForm(toForm(d.shop.items)); };
  const load = () => { setFailed(false); setBusy('load'); medAdmin(adminKey).then((r) => { setBusy(''); if (r.data) put(r.data, !form); else setFailed(true); }); };
  useEffect(load, [adminKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (id, body, msg) => {
    setBusy(id);
    const r = await medAdmin(adminKey, { ...body, id });
    setBusy('');
    if (r.data) { put(r.data); showToast(msg); } else showToast(r.error || 'সেভ হয়নি', 'error');
  };
  const save = async (on) => {
    setBusy('save'); setErr('');
    const r = await medAdmin(adminKey, { action: 'shop', on, items: toList(form) });
    setBusy('');
    if (r.data) { put(r.data, true); showToast(on === data.shop.on ? '✅ সেভ হয়েছে' : on ? '✅ চালু হয়েছে, ২-৩ মিনিটে সবাই দেখবে' : 'বন্ধ করা হয়েছে'); } else setErr(r.error || 'সেভ হয়নি, আবার চেষ্টা করুন');
  };
  const edit = (i, patch) => setForm(form.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  // the same prices for the same kind of package of every other bird
  const copyPrices = (x) => {
    const same = form.filter((y) => y.id !== x.id && kindOf(y.id) === kindOf(x.id));
    if (!window.confirm(`এই দাম ও মাপ ${same.map((y) => y.b.map((k) => BIRD[k]).join(', ')).join(', ')}: সবগুলোর একই ধরনের প্যাকেজে বসাবেন?`)) return;
    setForm(form.map((y) => (same.includes(y) ? { ...y, s: x.s.map((z) => ({ ...z })) } : y)));
    showToast('দাম বসেছে, এবার সেভ করুন');
  };
  const size = (i, j, patch) => edit(i, { s: form[i].s.map((y, k) => (k === j ? { ...y, ...patch } : y)) });
  const items = data?.items || [];
  const shown = items.filter((o) => f === 'all' || o.st === f);
  const on = !!data?.shop.on;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-black text-slate-800">মেডিসিন অর্ডার</h3>
        <button type="button" onClick={load} disabled={!!busy} className={btn}><RefreshCw className={`w-3.5 h-3.5 ${busy === 'load' ? 'animate-spin' : ''}`} /> রিফ্রেশ</button>
      </div>
      {failed && <p className="text-sm font-bold text-rose-700">তথ্য আনা যায়নি। আবার রিফ্রেশ করুন।</p>}
      {!data && !failed && <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />}
      {data && (
        <div className="flex flex-wrap gap-2">{FILTERS.map(([k, t]) => {
          const n = k === 'all' ? items.length : items.filter((o) => o.st === k).length;
          return <button key={k} type="button" onClick={() => setF(k)} aria-pressed={f === k} className={`min-h-10 px-3.5 rounded-full text-xs font-black cursor-pointer ${f === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{t} {n > 0 && bn(n)}</button>;
        })}</div>
      )}
      {data && !shown.length && <p className="text-sm text-slate-600">এখানে কোনো অর্ডার নেই।</p>}
      {shown.map((o) => (
        <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
          <div className="flex items-start justify-between gap-2"><b className="text-base text-slate-900 break-words min-w-0">{o.n}</b><span className={`px-2.5 py-1 rounded-full text-xs font-black whitespace-nowrap ${(ST[o.st] || ST.new)[1]}`}>{(ST[o.st] || ST.new)[0]}</span></div>
          <ul className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5">
            {BIRD[o.b] && <li className="py-1 text-sm font-black text-emerald-800">{BIRD[o.b]} মুরগির জন্য</li>}
            {o.items.map((x) => <li key={x.id} className="flex justify-between gap-3 py-1 text-sm font-bold text-slate-900"><span className="break-words min-w-0">{x.n}<span className="block text-xs text-slate-600">{bn(x.c)} মুরগির জন্য · {bn(x.k)}টি</span></span><span className="whitespace-nowrap">৳ {bn(x.p * x.k)}</span></li>)}
            <li className="flex justify-between gap-3 py-1 text-sm font-black text-slate-900 border-t border-amber-200"><span>মোট</span><span>৳ {bn(o.sum)}</span></li>
          </ul>
          <p className="flex items-start gap-2 text-sm text-slate-700"><MapPin className="w-4 h-4 mt-0.5 shrink-0 text-emerald-700" /> <span className="break-words min-w-0">{[o.ad, o.dt].filter(Boolean).join(', ')}</span></p>
          {o.note && <p className="text-sm text-slate-700 bg-slate-50 rounded-lg p-2 break-words whitespace-pre-wrap">{o.note}</p>}
          {o.fl.length > 0 && !o.bl && <p className="flex items-start gap-2 text-sm font-bold text-red-800 bg-red-50 border border-red-200 rounded-lg p-2"><AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> <span>যাচাই করুন: {o.fl.join(', ')}</span></p>}
          {o.bl && <p className="flex items-center gap-2 text-sm font-bold text-slate-700 bg-slate-100 rounded-lg p-2"><Ban className="w-4 h-4 shrink-0" /> ব্লক করা</p>}
          <p className="text-xs font-bold text-slate-600">{o.h.done ? `মেডিসিন ডেলিভারি নিয়েছেন ${bn(o.h.done)}টি` : 'আগে কোনো মেডিসিন অর্ডার শেষ হয়নি'}{o.h.no ? ` · বাতিল ${bn(o.h.no)}টি` : ''}</p>
          <p className="text-xs text-slate-500">অর্ডার দিয়েছেন {at(o.t)}</p>
          <div className="grid grid-cols-2 gap-2">
            <a href={`tel:${o.ph}`} className={btn}><Phone className="w-3.5 h-3.5" /> {o.ph}</a>
            <a href={`https://wa.me/${wa(o.ph)}`} target="_blank" rel="noopener noreferrer" className={btn}>WhatsApp</a>
            {o.st === 'new' && <button type="button" disabled={!!busy} onClick={() => act(o.id, { action: 'st', st: 'ok' }, '✅ অর্ডার নিশ্চিত হয়েছে')} className={`${btn} !bg-emerald-600 !text-white !border-emerald-600`}><Check className="w-3.5 h-3.5" /> নিশ্চিত করুন</button>}
            {o.st === 'ok' && <button type="button" disabled={!!busy} onClick={() => act(o.id, { action: 'st', st: 'done' }, '✅ ডেলিভারি হয়েছে')} className={`${btn} !bg-emerald-600 !text-white !border-emerald-600`}><Truck className="w-3.5 h-3.5" /> ডেলিভারি হয়েছে</button>}
            {(o.st === 'new' || o.st === 'ok') && <button type="button" disabled={!!busy} onClick={() => window.confirm('অর্ডারটি বাতিল করবেন?') && act(o.id, { action: 'st', st: 'no' }, 'অর্ডার বাতিল হয়েছে')} className={btn}><X className="w-3.5 h-3.5" /> বাতিল করুন</button>}
            {(o.st === 'done' || o.st === 'no') && <button type="button" disabled={!!busy} onClick={() => window.confirm('অর্ডারটি তালিকা থেকে মুছবেন?') && act(o.id, { action: 'del' }, 'মুছে ফেলা হয়েছে')} className={btn}><Trash2 className="w-3.5 h-3.5" /> মুছুন</button>}
            {!o.bl && <button type="button" disabled={!!busy} onClick={() => window.confirm(`${o.n}-কে ব্লক করবেন? বাচ্চা বা মেডিসিন কোনো অর্ডারই আর দিতে পারবেন না।`) && act(o.id, { action: 'ban' }, 'ব্লক করা হয়েছে')} className={btn}><Ban className="w-3.5 h-3.5" /> ব্লক করুন</button>}
          </div>
        </div>
      ))}
      {data?.bans.length > 0 && <p className="text-xs text-slate-600">ব্লক তুলতে "বাচ্চার অর্ডার" অংশের শেষে যান।</p>}

      {form && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <h3 className="text-base font-black text-slate-800">প্যাকেজ ও দাম</h3>
          <div className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${on ? 'border-emerald-300 bg-emerald-50' : 'border-amber-300 bg-amber-50'}`}>
            <p className="text-sm font-black text-slate-800">{on ? 'অ্যাপে সবাই দেখছে' : 'এখন শুধু আপনি দেখছেন'}</p>
            <button type="button" disabled={!!busy} onClick={() => save(!on)} className={`${btn} ${on ? '' : '!bg-emerald-600 !text-white !border-emerald-600'}`}>{on ? 'বন্ধ করুন' : 'সবার জন্য চালু করুন'}</button>
          </div>
          <label className="block text-xs font-black text-slate-700">কোন মুরগির প্যাকেজ<select className={box} value={bird} onChange={(e) => setBird(e.target.value)}>{Object.entries(BIRD).map(([k, t]) => {
            const l = form.filter((x) => x.b.includes(k));
            return <option key={k} value={k}>{t} ({bn(l.length)}টির মধ্যে {bn(l.filter((x) => x.s.some((y) => y.p)).length)}টির দাম বসেছে)</option>;
          })}</select></label>
          {form.map((x, i) => (x.b.includes(bird) || !x.b.length) && (
            <details key={x.id} className="rounded-2xl border border-slate-200 bg-white p-3.5">
              <summary className="min-h-8 text-sm font-black text-slate-800 cursor-pointer">{x.n || 'নতুন প্যাকেজ'} <span className={`font-bold ${x.s.some((y) => y.p) ? 'text-emerald-700' : 'text-rose-700'}`}>· {x.s.some((y) => y.p) ? x.s.filter((y) => y.p).map((y) => `৳${bn(y.p)}`).join(', ') : 'দাম বসেনি'}</span></summary>
              <div className="space-y-2.5 mt-3">
                <label className="block text-xs font-black text-slate-700">প্যাকেজের নাম<input className={box} maxLength={60} value={x.n} onChange={(e) => edit(i, { n: e.target.value })} /></label>
                <div className="text-xs font-black text-slate-700">কোন কোন মুরগির জন্য<div className="flex flex-wrap gap-2 mt-1">{Object.entries(BIRD).map(([k, t]) => {
                  const has = x.b.includes(k);
                  return <button key={k} type="button" aria-pressed={has} onClick={() => edit(i, { b: has ? x.b.filter((y) => y !== k) : [...x.b, k] })} className={`min-h-10 px-3.5 rounded-full border text-xs font-black cursor-pointer ${has ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-slate-700'}`}>{t}</button>;
                })}</div></div>
                <label className="block text-xs font-black text-slate-700">কাদের বা কখনের জন্য<input className={box} maxLength={60} value={x.w} onChange={(e) => edit(i, { w: e.target.value })} /></label>
                <label className="block text-xs font-black text-slate-700">ভেতরে কী কী আছে (এক লাইনে একটা)<textarea className={box} rows={5} value={x.l} onChange={(e) => edit(i, { l: e.target.value })} /></label>
                <div className="grid grid-cols-[1fr_1fr_2.75rem] gap-2 items-center text-xs font-black text-slate-700"><span>কত মুরগির জন্য</span><span>দাম ৳</span><span />
                  {x.s.map((y, j) => (
                    <React.Fragment key={j}>
                      <input className={box} inputMode="numeric" maxLength={7} aria-label="কত মুরগির জন্য" value={y.c} onChange={(e) => size(i, j, { c: en(e.target.value) })} />
                      <input className={box} inputMode="numeric" maxLength={7} aria-label="দাম" value={y.p} onChange={(e) => size(i, j, { p: en(e.target.value) })} />
                      <button type="button" aria-label="মাপটি সরান" className={`${btn} !px-0`} onClick={() => edit(i, { s: x.s.filter((_, k) => k !== j) })}><X className="w-4 h-4" /></button>
                    </React.Fragment>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {x.s.some((y) => y.p) && form.some((y) => y.id !== x.id && kindOf(y.id) === kindOf(x.id)) && <button type="button" className={btn} onClick={() => copyPrices(x)}>একই দাম অন্য মুরগিতেও বসান</button>}
                  {x.s.length < 4 && <button type="button" className={btn} onClick={() => edit(i, { s: [...x.s, { c: '', p: '' }] })}><Plus className="w-3.5 h-3.5" /> আরেকটা মাপ</button>}
                  <button type="button" className={btn} onClick={() => window.confirm('প্যাকেজটি বাদ দেবেন?') && setForm(form.filter((_, k) => k !== i))}><Trash2 className="w-3.5 h-3.5" /> প্যাকেজ বাদ দিন</button>
                </div>
              </div>
            </details>
          ))}
          {err && <p role="alert" className="text-sm font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-3">{err}</p>}
          <div className="flex flex-wrap gap-2">
            {form.length < 90 && <button type="button" className={btn} onClick={() => setForm([...form, { id: `k-${Date.now().toString(36)}`, n: '', w: '', b: [bird], l: '', s: [{ c: '500', p: '' }, { c: '1000', p: '' }] }])}><Plus className="w-3.5 h-3.5" /> নতুন প্যাকেজ</button>}
            <button type="button" disabled={!!busy} onClick={() => save(on)} className={`${btn} flex-1 !bg-emerald-600 !text-white !border-emerald-600`}>{busy === 'save' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} সেভ করুন</button>
          </div>
        </div>
      )}
    </div>
  );
}
