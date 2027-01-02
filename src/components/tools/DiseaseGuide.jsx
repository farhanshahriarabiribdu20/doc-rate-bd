import React, { useMemo, useState } from 'react';
import NumInput from '../NumInput';
import { Field, Note, inputCls, useSaved } from './ui';
import { SYMPTOM_GROUPS, SYMPTOM_LABEL, diagnose, isEmergency, rxOf, DISCLAIMER, MED_NOTE } from '../../data/diseases';
import { toBnDigits } from '../../utils/date';

const bn = (v) => toBnDigits(String(v));

function Medicines({ id, type }) {
  const r = rxOf(id, type);
  return (
    <div className="space-y-2 text-xs leading-relaxed">
      {r.virus && <p className="font-bold text-amber-800">এটা ভাইরাসের রোগ, অ্যান্টিবায়োটিকে সারে না।</p>}
      {r.groups.map((g) => (
        <div key={g.t}>
          <p className="font-bold text-slate-700">{g.t}</p>
          <ul className="list-disc pl-5 space-y-1">
            {g.items.map((x) => (
              <li key={x.n}>
                <b>{x.n}</b>{x.ab && <span className="text-amber-800"> (অ্যান্টিবায়োটিক, ভেটের প্রেসক্রিপশনে)</span>}
                {x.b.length > 0 && <span className="block text-slate-600">{x.b.join(' · ')}</span>}
                {x.egg && <span className="block font-bold text-red-700">ডিম পাড়া মুরগিতে দেবেন না</span>}
                {x.w && <span className="block font-bold text-red-700">{x.w}</span>}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {r.notes.length > 0 && <ul className="list-disc pl-5 space-y-1">{r.notes.map((t) => <li key={t}>{t}</li>)}</ul>}
    </div>
  );
}

export default function DiseaseGuide() {
  const [s, setS] = useSaved('fn_tools_disease', { type: 'broiler', age: '' });
  const [sel, setSel] = useState([]);
  const [open, setOpen] = useState('');
  const toggle = (k) => setSel((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const results = useMemo(() => diagnose(sel, s.type, s.age), [sel, s.type, s.age]);
  const emergency = isEmergency(sel);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="মুরগির ধরন">
          <select value={s.type} onChange={(e) => setS({ ...s, type: e.target.value })} className={inputCls}>
            <option value="broiler">ব্রয়লার</option><option value="color">কালার বার্ড</option><option value="sonali">সোনালী</option><option value="layer">লেয়ার (ডিম পাড়া)</option><option value="fayoumi">ফাওমি</option><option value="desi">দেশি</option>
          </select>
        </Field>
        <Field label="মুরগির বয়স (দিন)" hint="না জানলে ফাঁকা রাখুন">
          <NumInput inputMode="numeric" min="0" value={s.age} onChange={(e) => setS({ ...s, age: e.target.value === '' ? '' : Number(e.target.value) })} className={inputCls} />
        </Field>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-black text-slate-800">যা যা দেখছেন তাতে টিক দিন:</p>
        {SYMPTOM_GROUPS.map((g) => (
          <div key={g.title}>
            <p className="text-xs font-bold text-slate-500 mb-1.5">{g.title}</p>
            <div className="flex flex-wrap gap-1.5">
              {g.items.map(([k, label]) => (
                <button key={k} type="button" onClick={() => toggle(k)} aria-pressed={sel.includes(k)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition ${sel.includes(k) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'}`}>
                  {sel.includes(k) ? '✓ ' : ''}{label}
                </button>
              ))}
            </div>
          </div>
        ))}
        {sel.length > 0 && <button onClick={() => setSel([])} className="text-xs font-bold text-slate-500 underline cursor-pointer">সব টিক মুছুন</button>}
      </div>

      {emergency && (
        <div role="alert" className="rounded-2xl border-2 border-red-400 bg-red-50 p-4 text-sm text-red-900 leading-relaxed">
          <p className="font-black text-base">🚨 জরুরি, দেরি করবেন না</p>
          <ul className="list-disc pl-5 mt-1 space-y-0.5 font-semibold">
            <li>এখনই পশুচিকিৎসক বা কোম্পানির টেকনিক্যাল অফিসারকে ডাকুন।</li>
            <li>অসুস্থ ও মরা মুরগি অন্য শেডে বা খামারে নেবেন না, মরা মুরগি গর্তে পুঁতুন।</li>
            <li>বাইরের লোক ও গাড়ি ঢোকা বন্ধ করুন, মুরগি বা ডিম বিক্রি করবেন না।</li>
            <li>একসাথে অনেক মুরগি মরলে উপজেলা প্রাণিসম্পদ অফিসে জানান।</li>
          </ul>
        </div>
      )}

      {sel.length === 0 ? (
        <p className="text-sm text-slate-500 bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-4 text-center">উপরে মুরগির লক্ষণ বেছে নিন, সম্ভাব্য সমস্যা এখানে আসবে।</p>
      ) : results.length === 0 ? (
        <p className="text-sm text-slate-700 bg-amber-50 border border-amber-200 rounded-2xl p-4">এই লক্ষণ দিয়ে কোনো নির্দিষ্ট সমস্যা মেলানো গেল না। আরও লক্ষণ বেছে নিন, অথবা সরাসরি ডাক্তারকে দেখান।</p>
      ) : (
        <div className="space-y-2.5">
          <p className="text-sm font-black text-slate-800">সম্ভাব্য সমস্যা (বেশি মিল থেকে কম):</p>
          {results.map((d, i) => {
            const isOpen = open === d.id;
            return (
              <div key={d.id} className={`rounded-2xl border overflow-hidden ${d.danger ? 'border-red-300' : 'border-slate-200'}`}>
                <button type="button" onClick={() => setOpen(isOpen ? '' : d.id)} className="w-full text-left p-3.5 flex items-start gap-3 cursor-pointer bg-white hover:bg-slate-50">
                  <span className={`w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-black ${i === 0 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}`}>{bn(i + 1)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-black text-slate-900 text-sm">{d.name}{d.danger && <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-black">দ্রুত ছড়ায়</span>}</span>
                    <span className="block text-[11px] text-slate-500">{d.alt}</span>
                    <span className="block text-xs font-bold text-emerald-800 mt-1">{bn(d.matched.length)}টি লক্ষণ মিলেছে: {d.matched.map((k) => SYMPTOM_LABEL[k]).join(', ')}</span>
                    {d.ageNote && <span className="block text-[11px] text-amber-700 font-bold mt-0.5">⚠️ {bn(d.ageNote)}</span>}
                  </span>
                  <span className="text-slate-400 text-xs shrink-0">{isOpen ? '▲' : '▼'}</span>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 pt-1 bg-slate-50 border-t border-slate-100 space-y-3 text-sm text-slate-800">
                    <p className="text-xs text-slate-600">{d.what}</p>
                    <div>
                      <p className="font-black text-xs text-slate-700 mb-1">এখন কী করবেন</p>
                      <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">{d.todo.map((t) => <li key={t}>{t}</li>)}</ul>
                    </div>
                    <div>
                      <p className="font-black text-xs text-emerald-800 mb-1">🌿 প্রাকৃতিক ও সহায়ক যত্ন (আগে)</p>
                      <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed">{(d.natural || []).map((t) => <li key={t}>{t}</li>)}</ul>
                    </div>
                    <div>
                      <p className="font-black text-xs text-rose-800 mb-1">💊 ওষুধ (শুধু ডাক্তারের পরামর্শে)</p>
                      <Medicines id={d.id} type={s.type} />
                      <p className="text-[11px] text-slate-500 mt-1">{MED_NOTE}</p>
                    </div>
                    <div>
                      <p className="font-black text-xs text-slate-700 mb-1">ভবিষ্যতে ঠেকাতে</p>
                      <p className="text-xs leading-relaxed">{d.prevent}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-xs font-semibold text-red-900 leading-relaxed">{DISCLAIMER}</div>
    </div>
  );
}
