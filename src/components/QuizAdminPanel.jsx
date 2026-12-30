import React, { useEffect, useState } from 'react';
import { Check, HelpCircle, Loader2, Pencil, Play, Plus, Trash2, X } from 'lucide-react';
import { quizAdmin } from '../services/api';

const L = ['ক', 'খ', 'গ', 'ঘ'];
const bn = (n) => Number(n || 0).toLocaleString('bn-BD');
const day = (d) => new Date(`${d}T12:00:00+06:00`).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', timeZone: 'Asia/Dhaka' });
const input = 'w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500';
const small = 'flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 disabled:opacity-50 font-black text-xs cursor-pointer whitespace-nowrap';
const EMPTY = { id: '', q: '', o: ['', '', ''], a: -1, x: '', d: '' };

/** Admin section "আজকের প্রশ্ন": questions with options for the app's Home (api/_quiz.js). One a day; the next one comes by itself on its day. */
export default function QuizAdminPanel({ adminKey, showToast }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [f, setF] = useState(EMPTY);
  const load = () => { setFailed(false); quizAdmin(adminKey).then((r) => (r.ok && r.data ? setData(r.data) : setFailed(true))); };
  useEffect(load, [adminKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (key, body, msg) => {
    setBusy(key);
    const r = await quizAdmin(adminKey, body);
    setBusy('');
    if (r.ok && r.data) { setData(r.data); showToast(msg); } else showToast(r.error || 'সেভ হয়নি', 'error');
    return r.ok;
  };
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const setO = (i, v) => setF((p) => ({ ...p, o: p.o.map((x, j) => (j === i ? v : x)) }));
  const drop = (i) => setF((p) => ({ ...p, o: p.o.filter((_, j) => j !== i), a: p.a === i ? -1 : p.a > i ? p.a - 1 : p.a }));
  const save = async () => {
    if (f.q.trim().length < 5) return showToast('প্রশ্নটি লিখুন', 'error');
    if (f.o.some((v) => !v.trim())) return showToast('খালি অপশন লিখুন বা সরিয়ে দিন', 'error');
    if (f.a < 0) return showToast('সঠিক উত্তরের পাশের গোল ঘরে চাপ দিন', 'error');
    if (await act('save', { action: 'save', id: f.id || undefined, q: f.q, o: f.o, a: f.a, x: f.x, d: f.d || undefined }, '✅ প্রশ্ন সেভ হয়েছে')) setF(EMPTY);
    return undefined;
  };
  const edit = (it) => { setF({ id: it.id, q: it.q, o: [...it.o], a: it.a, x: it.x || '', d: it.d }); document.getElementById('quiz-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const items = data?.items || [];
  const stateOf = (it) => (it.id === data.live ? ['এখন চলছে', 'bg-emerald-600 text-white'] : it.d > data.today ? [`আসবে ${day(it.d)}`, 'bg-amber-100 text-amber-900'] : ['শেষ', 'bg-slate-200 text-slate-700']);
  const order = data ? [...items.filter((x) => x.id === data.live), ...items.filter((x) => x.id !== data.live && x.d > data.today).reverse(), ...items.filter((x) => x.id !== data.live && x.d <= data.today)] : [];
  return (
    <div className="space-y-4">
      <div id="quiz-form" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 space-y-3">
        <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><HelpCircle className="w-4 h-4 text-emerald-700" /> {f.id ? 'প্রশ্ন ঠিক করুন' : 'নতুন প্রশ্ন'}</h3>
        <textarea className={input} rows={2} maxLength={200} value={f.q} onChange={(e) => set('q', e.target.value)} placeholder="যেমন: ব্রয়লার বাচ্চার প্রথম দিন ব্রুডারের তাপ কত থাকা দরকার?" aria-label="প্রশ্ন" />
        <p className="text-xs font-bold text-slate-700">অপশন (সঠিকটার গোল ঘরে চাপ দিন)</p>
        {f.o.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <button type="button" role="radio" aria-checked={f.a === i} aria-label={`${L[i]} সঠিক উত্তর`} onClick={() => set('a', i)} className={`w-10 h-10 shrink-0 rounded-full border-2 flex items-center justify-center font-black text-sm cursor-pointer ${f.a === i ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-300 text-slate-500'}`}>{f.a === i ? <Check className="w-5 h-5" /> : L[i]}</button>
            <input className={input} maxLength={80} value={v} onChange={(e) => setO(i, e.target.value)} placeholder={`অপশন ${L[i]}`} aria-label={`অপশন ${L[i]}`} />
            {f.o.length > 2 && <button type="button" onClick={() => drop(i)} aria-label={`অপশন ${L[i]} সরান`} className="w-9 h-10 shrink-0 flex items-center justify-center text-slate-400 hover:text-rose-600 cursor-pointer"><X className="w-4 h-4" /></button>}
          </div>
        ))}
        {f.o.length < 4 && <button type="button" onClick={() => set('o', [...f.o, ''])} className={small}><Plus className="w-3.5 h-3.5" /> আরেকটা অপশন</button>}
        <textarea className={input} rows={2} maxLength={400} value={f.x} onChange={(e) => set('x', e.target.value)} placeholder="উত্তরের ব্যাখ্যা (উত্তর দেওয়ার পর দেখাবে, না দিলেও চলে)" aria-label="উত্তরের ব্যাখ্যা" />
        <label className="block text-xs font-bold text-slate-700">কোন দিন দেখাবে (খালি রাখলে পরের খালি দিনে)
          <input type="date" className={`${input} mt-1`} value={f.d} onChange={(e) => set('d', e.target.value)} />
        </label>
        <div className="flex gap-2">
          <button type="button" disabled={!!busy} onClick={save} className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs cursor-pointer">{busy === 'save' && <Loader2 className="w-3.5 h-3.5 animate-spin" />} সেভ করুন</button>
          {f.id && <button type="button" onClick={() => setF(EMPTY)} className={small}>বাতিল</button>}
        </div>
      </div>
      {failed && <p className="text-xs font-bold text-rose-700">প্রশ্নগুলো আনা যায়নি। <button type="button" onClick={load} className="underline cursor-pointer">আবার আনুন</button></p>}
      {!data && !failed && <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />}
      {data && (
        <label className="flex items-center gap-2 text-sm font-bold text-slate-800 cursor-pointer">
          <input type="checkbox" className="w-5 h-5 accent-emerald-600" checked={!data.off} disabled={!!busy} onChange={() => act('off', { action: 'off', v: data.off ? 0 : 1 }, data.off ? '✅ অ্যাপে প্রশ্ন দেখানো হবে' : '✅ প্রশ্ন দেখানো বন্ধ')} /> অ্যাপের হোমে প্রশ্ন দেখান
        </label>
      )}
      {data && !items.length && <p className="text-sm text-slate-600">এখনো কোনো প্রশ্ন নেই।</p>}
      {order.map((it) => {
        const [st, cls] = stateOf(it); const tot = (it.n || []).reduce((a, b) => a + b, 0);
        return (
          <div key={it.id} className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs"><span className={`px-2.5 py-1 rounded-full font-black ${cls}`}>{st}</span><span className="text-slate-600">{it.d <= data.today ? `${day(it.d)}${it.n ? ` · ${bn(tot)} জন উত্তর দিয়েছেন` : ''}` : ''}</span></div>
            <p className="text-sm font-bold text-slate-800 break-words">{it.q}</p>
            <ul className="space-y-1">{it.o.map((o, i) => (
              <li key={i} className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-sm ${i === it.a ? 'bg-emerald-50 text-emerald-900 font-bold' : 'text-slate-700'}`}><span className="break-words min-w-0">{i === it.a ? '✓' : L[i]} {o}</span>{it.n && tot > 0 && <span className="text-xs whitespace-nowrap">{bn(it.n[i])} জন ({bn(Math.round((it.n[i] * 100) / tot))}%)</span>}</li>
            ))}</ul>
            {it.x && <p className="text-xs text-slate-600 break-words">{it.x}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!!busy} onClick={() => edit(it)} className={small}><Pencil className="w-3.5 h-3.5" /> ঠিক করুন</button>
              {it.id !== data.live && <button type="button" disabled={!!busy} onClick={() => act(it.id, { action: 'now', id: it.id }, '✅ এখন এই প্রশ্ন চলছে')} className={small}>{busy === it.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />} এখনই দেখান</button>}
              <button type="button" disabled={!!busy} onClick={async () => { if (window.confirm('প্রশ্নটি আর এর সব উত্তর মুছে ফেলবেন?') && await act(it.id, { action: 'del', id: it.id }, '✅ মুছে গেছে') && f.id === it.id) setF(EMPTY); }} className={`${small} text-rose-700`}><Trash2 className="w-3.5 h-3.5" /> মুছুন</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
