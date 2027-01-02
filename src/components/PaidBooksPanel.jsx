import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, BookOpen, Check, Copy, ImagePlus, Loader2, Phone, Plus, RefreshCw, Save, Trash2, UploadCloud, X } from 'lucide-react';
import { paidAdmin } from '../services/api';
import { compressImage } from '../utils/compressImage';
import { pdfPages } from '../utils/pdfSample';
import { putFile } from './BooksAdminPanel';
import OrderDateFilter, { byDate } from './OrderDateFilter';

const WAYS = [['bkash', 'বিকাশ'], ['nagad', 'নগদ'], ['rocket', 'রকেট']]; // = WAYS in api/_paidbooks.js
const way = (k) => (WAYS.find((w) => w[0] === k) || ['', k])[1];
const ST = { new: ['যাচাই বাকি', 'bg-red-600 text-white'], ok: ['নিশ্চিত', 'bg-emerald-600 text-white'], no: ['বাতিল', 'bg-slate-200 text-slate-600'] };
const MAX_PDF = 50 * 1024 * 1024; // Supabase free plan limit per file
const bn = (n) => Number(n || 0).toLocaleString('bn-BD');
const en = (v) => String(v).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
const at = (t) => new Date(t).toLocaleString('bn-BD', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Dhaka' });
const btn = 'flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl border border-slate-300 bg-white text-slate-700 disabled:opacity-50 font-black text-xs cursor-pointer whitespace-nowrap';
const main = `${btn} !bg-emerald-600 !text-white !border-emerald-600`;
const box = 'w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900';
const lab = 'block text-xs font-black text-slate-700';
const blank = { id: '', title: '', author: '', desc: '', price: '', pages: 0, cover: '', smp: [], file: '', kb: 0, on: false };
const nums = (s) => [...new Set((en(s).match(/\d+/g) || []).map(Number))].slice(0, 3);

/** One book: PDF, sample pages made from it, price. Pictures are uploaded on save, one at a time. */
function BookForm({ start, adminKey, showToast, done, close }) {
  const [x, setX] = useState({ ...start, price: start.price ? String(start.price) : '' });
  const [pdf, setPdf] = useState(null); // the picked file, kept for making samples again
  const [pick, setPick] = useState('1, 2, 3');
  const [up, setUp] = useState(-1);
  const [busy, setBusy] = useState('');
  const pdfRef = useRef(null); const smpRef = useRef(null); const covRef = useRef(null);
  const put = (d) => setX((p) => ({ ...p, ...d }));
  const samples = async (file, list) => {
    setBusy('smp');
    try {
      const r = await pdfPages(file, list);
      if (!r.pics.length) showToast(`এই পৃষ্ঠা নেই। বইটি ${bn(r.total)} পৃষ্ঠার।`, 'error');
      const first = r.pics.length && !x.cover ? (await pdfPages(file, [1], false)).pics[0]?.url : '';
      setX((p) => ({ ...p, pages: r.total, ...(r.pics.length ? { smp: r.pics.map((q) => q.url) } : {}), ...(!p.cover && first ? { cover: first } : {}) }));
    } catch (err) { console.error(err); showToast('PDF থেকে নমুনা বানানো যায়নি। নমুনার ছবি নিজে দিন।', 'error'); }
    setBusy('');
  };
  const pickPdf = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    if (await file.slice(0, 5).text().catch(() => '') !== '%PDF-') { showToast('শুধু PDF ফাইল দিন', 'error'); return; }
    if (file.size > MAX_PDF) { showToast('PDF ফাইলটি ৫০ MB-এর বেশি, ছোট করে দিন।', 'error'); return; }
    setUp(0);
    const s = await paidAdmin(adminKey, { action: 'sign' });
    if (!s.ok || !s.r.uploadUrl) { setUp(-1); showToast(s.error || 'আপলোড শুরু করা যায়নি', 'error'); return; }
    try { await putFile(s.r.uploadUrl, file, setUp); } catch (err) { setUp(-1); showToast(`PDF আপলোড হয়নি: ${err.message}`, 'error'); return; }
    setUp(-1); setPdf(file); put({ file: s.r.file, kb: Math.round(file.size / 1024) });
    await samples(file, nums(pick).length ? nums(pick) : [1]);
  };
  const pics = async (e, key) => {
    const files = [...(e.target.files || [])]; e.target.value = '';
    try { const l = []; for (const f of files.slice(0, 3)) l.push(await compressImage(f, key === 'cover' ? 800 : 1200, 0.8)); if (l.length) setX((p) => ({ ...p, ...(key === 'cover' ? { cover: l[0] } : { smp: [...p.smp, ...l].slice(0, 3) }) })); } catch { showToast('ছবিটি পড়া যায়নি', 'error'); }
  };
  const save = async (on) => {
    if (!x.title.trim()) { showToast('বইয়ের নাম লিখুন', 'error'); return; }
    setBusy('save');
    const keep = async (u) => { if (!/^data:/.test(u)) return u; const r = await paidAdmin(adminKey, { action: 'img', image: u }); if (!r.ok) throw new Error(r.error || 'ছবি আপলোড হয়নি'); return r.r.img; };
    try {
      const b = { ...x, on };
      if (b.cover) b.cover = await keep(b.cover);
      b.smp = []; for (const u of x.smp) b.smp.push(await keep(u));
      put({ cover: b.cover, smp: b.smp }); // a second try does not upload them again
      const r = await paidAdmin(adminKey, { action: 'save', book: b });
      if (!r.data) throw new Error(r.error || 'সেভ হয়নি');
      showToast(on ? '✅ বইটি বিক্রির জন্য চালু হয়েছে' : '✅ সেভ হয়েছে'); done(r.data);
    } catch (err) { showToast(err.message, 'error'); setBusy(''); }
  };
  const wait = !!busy || up >= 0;
  return (
    <div className="rounded-2xl border border-emerald-300 bg-emerald-50/60 p-3.5 space-y-3">
      <div className="flex items-center justify-between"><b className="text-sm text-slate-900">{x.id ? 'বই ঠিক করুন' : 'নতুন পেইড বই'}</b><button type="button" aria-label="বন্ধ করুন" className={`${btn} w-11 !px-0`} disabled={wait} onClick={close}><X className="w-4 h-4" /></button></div>
      <input ref={pdfRef} type="file" accept="application/pdf,.pdf" className="hidden" onChange={pickPdf} />
      <button type="button" disabled={wait} onClick={() => pdfRef.current?.click()} className={`${main} w-full`}>{up >= 0 ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />} {up >= 0 ? `আপলোড হচ্ছে… ${bn(up)}%` : x.file ? `✔ PDF আছে (${bn((x.kb / 1024).toFixed(1))} MB) · বদলান` : 'বইয়ের PDF আপলোড করুন'}</button>
      <label className={lab}>বইয়ের নাম *<input className={box} value={x.title} maxLength={120} onChange={(e) => put({ title: e.target.value })} /></label>
      <div className="grid grid-cols-2 gap-2">
        <label className={lab}>দাম (টাকা) *<input className={box} inputMode="numeric" value={x.price} maxLength={7} onChange={(e) => put({ price: en(e.target.value).replace(/\D/g, '') })} /></label>
        <label className={lab}>লেখক<input className={box} value={x.author} maxLength={80} onChange={(e) => put({ author: e.target.value })} /></label>
      </div>
      <label className={lab}>বইয়ে যা আছে (সূচি বা পরিচিতি)<textarea className={box} rows={5} maxLength={1500} value={x.desc} onChange={(e) => put({ desc: e.target.value })} /></label>
      <div className="space-y-2">
        <p className={lab}>নমুনা পৃষ্ঠা (সর্বোচ্চ ৩টি) *</p>
        {pdf && <div className="flex gap-2"><input className={box} aria-label="কোন কোন পৃষ্ঠা" value={pick} onChange={(e) => setPick(e.target.value)} placeholder="যেমন: 1, 5, 8" /><button type="button" className={btn} disabled={wait || !nums(pick).length} onClick={() => samples(pdf, nums(pick))}>এই পৃষ্ঠা দিন</button></div>}
        {busy === 'smp' && <p className="flex items-center gap-2 text-sm font-bold text-slate-700"><Loader2 className="w-4 h-4 animate-spin" /> নমুনা বানানো হচ্ছে…</p>}
        <div className="grid grid-cols-3 gap-2">{x.smp.map((u, i) => (
          <div key={u.slice(-40) + i} className="relative"><img src={u} alt={`নমুনা ${i + 1}`} className="w-full aspect-[3/4] object-cover object-top rounded-lg border border-slate-300 bg-white" /><button type="button" aria-label="নমুনা বাদ দিন" disabled={wait} onClick={() => put({ smp: x.smp.filter((_, k) => k !== i) })} className="absolute top-1 right-1 w-8 h-8 rounded-full bg-white border border-slate-300 flex items-center justify-center text-rose-700"><X className="w-4 h-4" /></button></div>
        ))}</div>
        <input ref={smpRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => pics(e, 'smp')} />
        {x.smp.length < 3 && <button type="button" disabled={wait} className={btn} onClick={() => smpRef.current?.click()}><ImagePlus className="w-4 h-4" /> নমুনার ছবি নিজে দিন</button>}
      </div>
      <div className="flex items-center gap-3">
        {x.cover && <img src={x.cover} alt="কভার" className="w-16 aspect-[3/4] object-cover rounded-lg border border-slate-300 bg-white" />}
        <input ref={covRef} type="file" accept="image/*" className="hidden" onChange={(e) => pics(e, 'cover')} />
        <button type="button" disabled={wait} className={btn} onClick={() => covRef.current?.click()}><ImagePlus className="w-4 h-4" /> {x.cover ? 'কভার বদলান' : 'কভার ছবি দিন'}</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" disabled={wait} className={main} onClick={() => save(true)}>{busy === 'save' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} {x.on ? 'সেভ করুন' : 'বিক্রি চালু করুন'}</button>
        <button type="button" disabled={wait} className={btn} onClick={() => save(false)}><Save className="w-4 h-4" /> {x.on ? 'বিক্রি বন্ধ করুন' : 'শুধু সেভ'}</button>
      </div>
    </div>
  );
}

/** Admin section "পেইড বই": payments to check, the books, the numbers money is sent to (api/_paidbooks.js). */
export default function PaidBooksPanel({ adminKey, showToast, onItems }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [part, setPart] = useState('orders');
  const [f, setF] = useState('new');
  const [when, setWhen] = useState({ by: 't', d: '' });
  const [form, setForm] = useState(null);
  const [pay, setPay] = useState(null);
  const put = (d) => { setData(d); onItems(d.orders); setPay((p) => p || Object.fromEntries(WAYS.map(([k]) => [k, { no: d.pay[k]?.no || '', t: d.pay[k]?.t || 'send' }]))); };
  const load = () => { setFailed(false); setBusy('load'); paidAdmin(adminKey).then((r) => { setBusy(''); if (r.data) put(r.data); else setFailed(true); }); };
  useEffect(load, [adminKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (id, body, msg) => { setBusy(id); const r = await paidAdmin(adminKey, { id, ...body }); setBusy(''); if (r.data) { put(r.data); showToast(msg); } else showToast(r.error || 'সেভ হয়নি', 'error'); return !!r.data; };
  const link = async (b) => { const u = `https://fosholnexa.com/app?pb=${b.id}`; try { await navigator.clipboard.writeText(u); showToast('✅ লিংক কপি হয়েছে'); } catch { window.prompt('লিংকটি কপি করুন', u); } };
  const orders = data?.orders || [];
  const dated = byDate(orders, when);
  const shown = dated.filter((o) => f === 'all' || o.st === f);
  const sum = dated.filter((o) => o.st === 'ok').reduce((s, o) => s + o.p, 0);
  const waiting = orders.filter((o) => o.st === 'new').length;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2"><h3 className="text-base font-black text-slate-800">পেইড বই</h3><button type="button" onClick={load} disabled={!!busy} className={btn}><RefreshCw className={`w-3.5 h-3.5 ${busy === 'load' ? 'animate-spin' : ''}`} /> রিফ্রেশ</button></div>
      {failed && <p className="text-sm font-bold text-rose-700">তথ্য আনা যায়নি। আবার রিফ্রেশ করুন।</p>}
      {!data && !failed && <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />}
      {data && <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1">{[['orders', `পেমেন্ট${waiting ? ` (${bn(waiting)})` : ''}`], ['books', `বই (${bn(data.books.length)})`], ['pay', 'টাকা নেওয়ার নম্বর']].map(([k, t]) => <button key={k} type="button" aria-pressed={part === k} onClick={() => setPart(k)} className={`min-h-11 rounded-lg px-1 text-xs font-black cursor-pointer ${part === k ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}>{t}</button>)}</div>}
      {data && part === 'orders' && <>
        {orders.length > 0 && <OrderDateFilter items={orders} v={when} set={setWhen} />}
        {sum > 0 && <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2.5 text-sm font-black text-slate-900 flex justify-between"><span>নিশ্চিত বিক্রি</span><span>৳ {bn(sum)}</span></p>}
        <div className="flex flex-wrap gap-2">{[['new', 'যাচাই বাকি'], ['ok', 'নিশ্চিত'], ['no', 'বাতিল'], ['all', 'সব']].map(([k, t]) => { const n = k === 'all' ? dated.length : dated.filter((o) => o.st === k).length; return <button key={k} type="button" onClick={() => setF(k)} aria-pressed={f === k} className={`min-h-10 px-3.5 rounded-full text-xs font-black cursor-pointer ${f === k ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{t} {n > 0 && bn(n)}</button>; })}</div>
        {!shown.length && <p className="text-sm text-slate-600">এখানে কোনো পেমেন্ট নেই।</p>}
        {shown.map((o) => (
          <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2"><b className="text-base text-slate-900 break-words min-w-0">{o.n}</b><span className={`px-2.5 py-1 rounded-full text-xs font-black whitespace-nowrap ${(ST[o.st] || ST.new)[1]}`}>{(ST[o.st] || ST.new)[0]}</span></div>
            <p className="flex justify-between gap-3 text-sm font-bold text-slate-900"><span className="break-words min-w-0">{o.title}</span><span className="whitespace-nowrap">৳ {bn(o.p)}</span></p>
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-slate-900"><p className="flex justify-between gap-3"><span>{way(o.m)} TrxID</span><b className="break-all text-right">{o.tx}</b></p><p className="flex justify-between gap-3 mt-1"><span>যে নম্বর থেকে</span><b>{o.from}</b></p></div>
            {o.dup && <p className="flex items-start gap-2 text-sm font-bold text-red-800 bg-red-50 border border-red-200 rounded-lg p-2"><AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> একই TrxID আরেকজনও দিয়েছেন</p>}
            <p className="text-xs text-slate-500">জমা দিয়েছেন {at(o.t)}</p>
            <div className="grid grid-cols-2 gap-2">
              {o.st !== 'ok' && <button type="button" disabled={!!busy} onClick={() => window.confirm(`${way(o.m)} অ্যাপে ${o.tx} আইডিতে ৳${bn(o.p)} এসেছে, মিলিয়ে দেখেছেন?`) && act(o.id, { action: 'st', st: 'ok' }, '✅ নিশ্চিত হয়েছে, ক্রেতা এখন ডাউনলোড করতে পারবেন')} className={main}><Check className="w-3.5 h-3.5" /> টাকা পেয়েছি</button>}
              {o.st !== 'no' && <button type="button" disabled={!!busy} onClick={() => window.confirm(o.st === 'ok' ? 'বাতিল করলে ক্রেতা আর বইটি ডাউনলোড করতে পারবেন না। বাতিল করবেন?' : 'টাকা আসেনি, তাই বাতিল করবেন?') && act(o.id, { action: 'st', st: 'no' }, 'বাতিল হয়েছে')} className={`${btn} !text-rose-700`}><X className="w-3.5 h-3.5" /> {o.st === 'ok' ? 'বাতিল' : 'টাকা আসেনি'}</button>}
              <a href={`tel:${o.ph || o.from}`} className={btn}><Phone className="w-3.5 h-3.5" /> {o.ph || o.from}</a>
              {o.st === 'no' && <button type="button" disabled={!!busy} onClick={() => window.confirm('একেবারে মুছে ফেলবেন?') && act(o.id, { action: 'drop' }, 'মুছে গেছে')} className={`${btn} !text-rose-700`}><Trash2 className="w-3.5 h-3.5" /> মুছুন</button>}
            </div>
          </div>
        ))}
      </>}
      {data && part === 'books' && <>
        {form ? <BookForm key={form.id || 'new'} start={form} adminKey={adminKey} showToast={showToast} close={() => setForm(null)} done={(d) => { put(d); setForm(null); }} /> : <button type="button" className={`${main} w-full`} onClick={() => setForm(blank)}><Plus className="w-4 h-4" /> নতুন পেইড বই</button>}
        {data.books.map((b) => (
          <div key={b.id} className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3">
            <div className="flex gap-3">{b.cover ? <img src={b.cover} alt="" className="w-16 aspect-[3/4] object-cover rounded-lg border border-slate-200" /> : <span className="w-16 aspect-[3/4] rounded-lg bg-emerald-50 flex items-center justify-center shrink-0"><BookOpen className="w-6 h-6 text-emerald-700" /></span>}
              <div className="min-w-0 space-y-1"><b className="block text-sm text-slate-900 break-words">{b.title}</b><p className="text-sm font-black text-slate-800">৳ {bn(b.price)}</p><p className={`text-xs font-black ${b.on ? 'text-emerald-700' : 'text-rose-700'}`}>{b.on ? 'বিক্রি চলছে' : 'বিক্রি বন্ধ'} · {bn(orders.filter((o) => o.b === b.id && o.st === 'ok').length)} জন কিনেছেন</p></div></div>
            <div className="grid grid-cols-3 gap-2"><button type="button" className={btn} disabled={!!busy || !!form} onClick={() => setForm(b)}>ঠিক করুন</button><button type="button" className={btn} disabled={!b.on} onClick={() => link(b)}><Copy className="w-3.5 h-3.5" /> লিংক</button><button type="button" disabled={!!busy || !!form} onClick={() => window.confirm(`"${b.title}" বইটি মুছে ফেলবেন?`) && act(b.id, { action: 'del' }, 'বইটি মুছে গেছে')} className={`${btn} !text-rose-700`}><Trash2 className="w-3.5 h-3.5" /> মুছুন</button></div>
          </div>
        ))}
      </>}
      {data && part === 'pay' && pay && (
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3">
          {WAYS.map(([k, t]) => (
            <div key={k} className="grid grid-cols-[1fr_8.5rem] gap-2 items-end"><label className={lab}>{t} নম্বর<input className={box} type="tel" maxLength={16} value={pay[k].no} placeholder="01XXXXXXXXX" onChange={(e) => setPay({ ...pay, [k]: { ...pay[k], no: en(e.target.value).replace(/\D/g, '') } })} /></label>
              <select aria-label={`${t} নম্বরের ধরন`} className={box} value={pay[k].t} onChange={(e) => setPay({ ...pay, [k]: { ...pay[k], t: e.target.value } })}><option value="send">সেন্ড মানি</option><option value="pay">পেমেন্ট</option></select></div>
          ))}
          <button type="button" disabled={!!busy} className={`${main} w-full`} onClick={() => act('pay', { action: 'pay', pay }, '✅ নম্বর সেভ হয়েছে')}><Save className="w-4 h-4" /> সেভ করুন</button>
        </div>
      )}
    </div>
  );
}
