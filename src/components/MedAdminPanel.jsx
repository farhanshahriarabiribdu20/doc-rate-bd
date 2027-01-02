import React, { useEffect, useState } from 'react';
import { AlertTriangle, Ban, Check, Loader2, MapPin, Phone, Plus, RefreshCw, Save, Trash2, Truck, X } from 'lucide-react';
import MedListEditor from './MedListEditor';
import { medAdmin } from '../services/api';
import OrderDateFilter, { byDate } from './OrderDateFilter';

const ST = { new: ['নতুন', 'bg-red-600 text-white'], ok: ['নিশ্চিত', 'bg-emerald-600 text-white'], done: ['ডেলিভারি হয়েছে', 'bg-slate-200 text-slate-700'], no: ['বাতিল', 'bg-slate-200 text-slate-600'] };
const FILTERS = [['new', 'নতুন'], ['ok', 'নিশ্চিত'], ['done', 'ডেলিভারি'], ['no', 'বাতিল'], ['all', 'সব']];
const BIRD = { broiler: 'ব্রয়লার', layer: 'লেয়ার', color: 'কালার', sonali: 'সোনালী', cock: 'কক', desi: 'দেশি', fayoumi: 'ফাওমি' }; // = BIRDS in api/_medshop.js
const OPEN = ['broiler']; // only broiler for now (owner, 2 Jan 2027) = OPEN in api/_medshop.js; the others stay stored
// standard packages: k-<kind><bird>, so the same kind of another bird can be found
const kindOf = (id) => id.replace(new RegExp(`(${Object.keys(BIRD).join('|')})$`), '');
const bn = (n) => Number(n || 0).toLocaleString('bn-BD');
const en = (v) => String(v).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^0-9]/g, '');
const at = (t) => new Date(t).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });
const wa = (p) => (p[0] === '+' ? p.slice(1) : `88${p}`);
const btn = 'flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl border border-slate-300 bg-white text-slate-700 disabled:opacity-50 font-black text-xs cursor-pointer whitespace-nowrap';
const box = 'w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900';
// what is typed: numbers as text. meds = the one list of medicines, a package row points to one of them (m); n alone = a name that is not in the list yet
const blank = { m: '', n: '', c: '' };
const toForm = (shop) => ({ meds: shop.meds.map((d) => ({ ...d, p: d.p ? String(d.p) : '' })), items: shop.items.map((x) => ({ ...x, l: x.l.map((y) => ({ ...y, c: y.c ? String(y.c) : '' })) })) });
const toList = (f) => ({ meds: f.meds.map((d) => ({ ...d, p: Number(d.p) })), items: f.items.map((x) => ({ ...x, l: x.l.filter((y) => y.m || y.n).map((y) => ({ ...y, c: Number(y.c) })) })) });
const label = (d) => d.n + (d.u ? ` ${d.u}` : '');

/** Admin section "মেডিসিন ও প্যাকেজ": packages of the app's medicine tab and their orders (api/_medshop.js). */
export default function MedAdminPanel({ adminKey, showToast, onItems }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [f, setF] = useState('new');
  const [when, setWhen] = useState({ by: 't', d: '' });
  const [bird, setBird] = useState(OPEN[0]);
  const [part, setPart] = useState('meds');
  const [err, setErr] = useState('');
  const put = (d, withForm) => { setData(d); onItems(d.items); if (withForm) setForm(toForm(d.shop)); };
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
    const r = await medAdmin(adminKey, { action: 'shop', on, ...toList(form) });
    setBusy('');
    if (r.data) { put(r.data, true); showToast(on === data.shop.on ? '✅ সেভ হয়েছে' : on ? '✅ চালু হয়েছে, ২-৩ মিনিটে সবাই দেখবে' : 'বন্ধ করা হয়েছে'); } else setErr(r.error || 'সেভ হয়নি, আবার চেষ্টা করুন');
  };
  const packs = form?.items || [];
  const setPacks = (l) => setForm({ ...form, items: l });
  const edit = (i, patch) => setPacks(packs.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const row = (i, j, patch) => edit(i, { l: packs[i].l.map((y, h) => (h === j ? { ...y, ...patch } : y)) });
  const priceOf = (y) => Number(form.meds.find((d) => d.id === y.m)?.p) || 0;
  const named = (x) => x.l.filter((y) => y.m || y.n);
  const left = (x) => named(x).filter((y) => !priceOf(y) || !Number(y.c)).length;
  const ready = (x) => named(x).length > 0 && !left(x);
  // what keeps a package away from the farmers, in words
  const why = (x) => {
    const l = named(x);
    if (!l.length) return ['কোনো ওষুধ বাছা হয়নি'];
    const name = (y) => { const d = form.meds.find((z) => z.id === y.m); return d ? label(d) : y.n; };
    const part = (t, f) => { const g = l.filter(f).map(name); return g.length ? [`${t}: ${g.join(', ')}`] : []; };
    const has = (y) => form.meds.some((d) => d.id === y.m);
    return [...part('তালিকা থেকে বেছে দিন', (y) => !has(y)), ...part('ওষুধের তালিকায় দাম নেই', (y) => has(y) && !priceOf(y)), ...part('কয়টা মুরগির জন্য তা লেখা নেই', (y) => has(y) && !Number(y.c))];
  };
  const mineP = packs.filter((x) => x.b.some((k) => OPEN.includes(k)));
  const hidden = mineP.filter((x) => !ready(x)).length;
  const total = (x, n) => named(x).reduce((a, y) => a + Math.ceil(n / y.c) * priceOf(y), 0); // = priceOf() in api/_medshop.js
  const upload = async (image, d) => { const r = await medAdmin(adminKey, { action: 'img', image, id: d.id, old: d.img }); if (r.img) showToast(r.saved ? '✅ ছবি বসেছে' : 'ছবি উঠেছে, এবার নাম ও দাম দিয়ে সেভ করুন'); return r.img ? { img: r.img } : { error: r.error || 'ছবি ওঠেনি, আবার চেষ্টা করুন' }; };
  // the same medicines for the same kind of package of every other bird
  const copyList = (x) => {
    const to = packs.filter((y) => y.b.some((k) => OPEN.includes(k)) && y.id !== x.id && kindOf(y.id) === kindOf(x.id));
    if (!window.confirm(`এই ওষুধের তালিকা ${to.map((y) => y.b.map((k) => BIRD[k]).join(', ')).join(', ')}: সবগুলোর একই ধরনের প্যাকেজে বসাবেন? আগের তালিকা বদলে যাবে।`)) return;
    setPacks(packs.map((y) => (to.includes(y) ? { ...y, l: x.l.map((z) => ({ ...z })) } : y)));
    showToast('তালিকা বসেছে, এবার সেভ করুন');
  };
  const items = data?.items || [];
  const dated = byDate(items, when);
  const shown = dated.filter((o) => f === 'all' || o.st === f);
  const on = !!data?.shop.on;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-black text-slate-800">মেডিসিন অর্ডার</h3>
        <button type="button" onClick={load} disabled={!!busy} className={btn}><RefreshCw className={`w-3.5 h-3.5 ${busy === 'load' ? 'animate-spin' : ''}`} /> রিফ্রেশ</button>
      </div>
      {failed && <p className="text-sm font-bold text-rose-700">তথ্য আনা যায়নি। আবার রিফ্রেশ করুন।</p>}
      {!data && !failed && <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />}
      {items.length > 0 && <OrderDateFilter items={items} v={when} set={setWhen} />}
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
          <ul className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5">
            {BIRD[o.b] && <li className="py-1 text-sm font-black text-emerald-800">{BIRD[o.b]} মুরগির জন্য</li>}
            {o.items.map((x, i) => <li key={`${x.id}-${i}`} className="flex justify-between gap-3 py-1 text-sm font-bold text-slate-900"><span className="break-words min-w-0">{x.n}<span className="block text-xs text-slate-600">{x.c ? `${bn(x.c)} মুরগির জন্য${x.k > 1 ? ` · ${bn(x.k)}টি` : ''}` : `${bn(x.k)}টি, ৳${bn(x.p)} করে`}</span>{x.l?.map((y) => <span key={y.n} className="block text-sm text-emerald-800">{y.n}: {bn(y.k)}টি</span>)}</span><span className="whitespace-nowrap">৳ {bn(x.p * x.k)}</span></li>)}
            {o.dl > 0 && <li className="flex justify-between gap-3 py-1 text-sm font-bold text-slate-900 border-t border-amber-200"><span>ডেলিভারি চার্জ</span><span>৳ {bn(o.dl)}</span></li>}
            <li className="flex justify-between gap-3 py-1 text-sm font-black text-slate-900 border-t border-amber-200"><span>মোট</span><span>৳ {bn(o.sum + (o.dl || 0))}</span></li>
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
          <h3 className="text-base font-black text-slate-800">ওষুধ ও প্যাকেজ</h3>
          <div className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 ${on ? 'border-emerald-300 bg-emerald-50' : 'border-amber-300 bg-amber-50'}`}>
            <p className="text-sm font-black text-slate-800">{on ? 'অ্যাপে সবাই দেখছে' : 'এখন শুধু আপনি দেখছেন'}</p>
            <button type="button" disabled={!!busy} onClick={() => save(!on)} className={`${btn} ${on ? '' : '!bg-emerald-600 !text-white !border-emerald-600'}`}>{on ? 'বন্ধ করুন' : 'সবার জন্য চালু করুন'}</button>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">{[['meds', `ওষুধের তালিকা (${bn(form.meds.length)})`], ['packs', `প্যাকেজ (${bn(mineP.length - hidden)}/${bn(mineP.length)})`]].map(([k, t]) => <button key={k} type="button" aria-pressed={part === k} onClick={() => setPart(k)} className={`min-h-11 rounded-lg text-sm font-black cursor-pointer ${part === k ? 'bg-emerald-700 text-white' : 'text-slate-700'}`}>{t}</button>)}</div>
          {hidden > 0 && <button type="button" onClick={() => setPart('packs')} className="w-full text-left rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-black text-rose-800 cursor-pointer">{bn(hidden)}টি প্যাকেজ খামারিরা দেখছে না, তথ্য বাকি{part === 'packs' ? '' : ' ›'}</button>}
          {!mineP.length && <button type="button" onClick={() => setPart('packs')} className="w-full text-left rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-black text-rose-800 cursor-pointer">কোনো প্যাকেজ নেই, নতুন প্যাকেজ বানান{part === 'packs' ? '' : ' ›'}</button>}
          {part === 'meds' && <MedListEditor meds={form.meds} setMeds={(fn) => setForm((f) => ({ ...f, meds: fn(f.meds) }))} upload={upload} usedIn={(id) => packs.filter((x) => x.l.some((y) => y.m === id)).map((x) => x.n)} onRemove={(id) => setForm((f) => ({ meds: f.meds.filter((d) => d.id !== id), items: f.items.map((x) => ({ ...x, l: x.l.filter((y) => y.m !== id) })) }))} />}
          {part === 'packs' && <>
          {OPEN.length === 1 && <p className="text-sm font-black text-emerald-800">{BIRD[bird]} মুরগির প্যাকেজ</p>}
          {OPEN.length > 1 && <label className="block text-xs font-black text-slate-700">কোন মুরগির প্যাকেজ<select className={box} value={bird} onChange={(e) => setBird(e.target.value)}>{Object.entries(BIRD).filter(([k]) => OPEN.includes(k)).map(([k, t]) => {
            const l = packs.filter((x) => x.b.includes(k));
            return <option key={k} value={k}>{t} ({bn(l.length)}টির মধ্যে {bn(l.filter(ready).length)}টির দাম বসেছে)</option>;
          })}</select></label>}
          {packs.map((x, i) => (x.b.includes(bird) || !x.b.length) && (
            <details key={x.id} className="rounded-2xl border border-slate-200 bg-white p-3.5">
              <summary className="min-h-8 text-sm font-black text-slate-800 cursor-pointer">{x.n || 'নতুন প্যাকেজ'} <span className={`font-bold ${ready(x) ? 'text-emerald-700' : 'text-rose-700'}`}>· {ready(x) ? `১,০০০ মুরগি ৳${bn(total(x, 1000))}` : 'দেখা যাচ্ছে না'}</span>{!ready(x) && why(x).map((t) => <span key={t} className="block mt-1 text-xs font-bold text-rose-700">{t}</span>)}</summary>
              <div className="space-y-2.5 mt-3">
                <label className="block text-xs font-black text-slate-700">প্যাকেজের নাম<input className={box} maxLength={60} value={x.n} onChange={(e) => edit(i, { n: e.target.value })} /></label>
                {OPEN.length > 1 && <div className="text-xs font-black text-slate-700">কোন কোন মুরগির জন্য<div className="flex flex-wrap gap-2 mt-1">{Object.entries(BIRD).filter(([k]) => OPEN.includes(k)).map(([k, t]) => {
                  const has = x.b.includes(k);
                  return <button key={k} type="button" aria-pressed={has} onClick={() => edit(i, { b: has ? x.b.filter((y) => y !== k) : [...x.b, k] })} className={`min-h-10 px-3.5 rounded-full border text-xs font-black cursor-pointer ${has ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-slate-700'}`}>{t}</button>;
                })}</div></div>}
                <label className="block text-xs font-black text-slate-700">কাদের বা কখনের জন্য<input className={box} maxLength={60} value={x.w} onChange={(e) => edit(i, { w: e.target.value })} /></label>
                <p className="text-xs font-black text-slate-700">ভেতরের ওষুধ ও দাম</p>
                {x.l.map((y, j) => (
                  <div key={j} className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-2">
                    <div className="flex items-end gap-2">
                      <label className="block flex-1 min-w-0 text-xs font-black text-slate-700">ওষুধ<select className={box} value={y.m} onChange={(e) => row(i, j, { m: e.target.value, n: '' })}><option value="">{y.n ? `${y.n} (তালিকায় নেই)` : 'তালিকা থেকে বেছে নিন'}</option>{form.meds.map((d) => <option key={d.id} value={d.id}>{label(d)}{d.p ? ` · ৳${bn(d.p)}` : ''}</option>)}</select></label>
                      <button type="button" aria-label="ওষুধ বাদ দিন" className={`${btn} w-11 !px-0 shrink-0`} onClick={() => edit(i, { l: x.l.filter((_, h) => h !== j) })}><Trash2 className="w-4 h-4" /></button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 items-end">
                      <label className="block text-xs font-black text-slate-700">১টা কয়টা মুরগির জন্য<input className={`${box} ${Number(y.c) ? '' : '!border-rose-400 !bg-rose-50'}`} inputMode="numeric" maxLength={6} value={y.c} onChange={(e) => row(i, j, { c: en(e.target.value) })} /></label>
                      <p className={`min-h-11 flex items-center text-sm font-black ${priceOf(y) ? 'text-emerald-700' : 'text-rose-700'}`}>{priceOf(y) ? `১টার দাম ৳${bn(priceOf(y))}` : y.m ? 'তালিকায় দাম বসান' : ''}</p>
                    </div>
                  </div>
                ))}
                {x.l.length < 15 && <button type="button" className={btn} onClick={() => edit(i, { l: [...x.l, { ...blank }] })}><Plus className="w-3.5 h-3.5" /> আরেকটা ওষুধ</button>}
                {ready(x) && <p className="text-xs font-bold text-slate-600">{[100, 500, 1000, 2000].map((c) => `${bn(c)} মুরগি ৳${bn(total(x, c))}`).join(' · ')}</p>}
                <div className="flex flex-wrap gap-2">
                  {OPEN.length > 1 && ready(x) && packs.some((y) => y.id !== x.id && kindOf(y.id) === kindOf(x.id)) && <button type="button" className={btn} onClick={() => copyList(x)}>একই ওষুধ অন্য মুরগিতেও বসান</button>}
                  <button type="button" className={btn} onClick={() => window.confirm('প্যাকেজটি বাদ দেবেন?') && setPacks(packs.filter((_, k) => k !== i))}><Trash2 className="w-3.5 h-3.5" /> প্যাকেজ বাদ দিন</button>
                </div>
              </div>
            </details>
          ))}
          {packs.length < 90 && <button type="button" className={btn} onClick={() => setPacks([...packs, { id: `k-${Date.now().toString(36)}`, n: '', w: '', b: [bird], l: [{ ...blank }] }])}><Plus className="w-3.5 h-3.5" /> নতুন প্যাকেজ</button>}
          </>}
          {err && <p role="alert" className="text-sm font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-3">{err}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!!busy} onClick={() => save(on)} className={`${btn} flex-1 !bg-emerald-600 !text-white !border-emerald-600`}>{busy === 'save' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} সেভ করুন</button>
          </div>
        </div>
      )}
    </div>
  );
}
