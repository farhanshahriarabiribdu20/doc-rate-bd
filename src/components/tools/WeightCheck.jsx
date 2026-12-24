import React from 'react';
import { NumField, Stat, Note, Grid, fix, useSaved } from './ui';
import { weightCheck, idealAt, GROWTH_REF, BIRD_TYPES, n } from '../../utils/farmCalc';
import { toBnDigits } from '../../utils/date';

const bn = (v) => toBnDigits(String(v));
const g = (kg) => `${bn(Math.round(kg * 1000))} গ্রাম`;
const pct = (v) => `${v >= 0 ? '+' : '−'}${bn(Math.abs(v).toFixed(0))}%`;

const ADVICE = {
  good: { tone: 'good', title: '👍 চমৎকার! মুরগি আদর্শের চেয়েও ভালো বাড়ছে।', tips: ['এভাবেই খাবার, পানি আর তাপমাত্রা ঠিক রাখুন।', 'বেশি ঘন করে রাখবেন না, শেষ সপ্তাহে জায়গা বেশি লাগে।'] },
  ok: { tone: 'good', title: '✅ ওজন ঠিক আছে — আদর্শের কাছাকাছি।', tips: ['প্রতি সপ্তাহে একই দিনে ১০–২০টা মুরগি মেপে মিলিয়ে নিন।'] },
  'slightly-low': { tone: 'warn', title: '⚠️ ওজন একটু কম (৫–১০%)।', tips: ['ফিডার ও ড্রিংকার যথেষ্ট আছে কিনা দেখুন, খাবার যেন সবসময় থাকে।', 'শেডের তাপমাত্রা ও বাতাস চলাচল দেখুন — বেশি গরমে মুরগি কম খায়।', 'পানি পরিষ্কার ও ঠান্ডা রাখুন।'] },
  'low-underfed': { tone: 'bad', title: '❌ ওজন অনেক কম, আর খাবারও কম খাচ্ছে।', tips: ['ফিডার কম বা উঁচু-নিচু হলে সব মুরগি খেতে পায় না — ফিডার বাড়ান।', 'গরম, অ্যামোনিয়া গ্যাস বা ভেজা লিটারে মুরগি খাওয়া কমায়।', 'মুরগি ঝিমালে বা পায়খানা অস্বাভাবিক হলে দ্রুত ডাক্তার দেখান।'] },
  'low-waste': { tone: 'bad', title: '❌ খাবার ঠিকমতো খাচ্ছে, কিন্তু ওজন বাড়ছে না।', tips: ['খাবার নষ্ট হচ্ছে কিনা দেখুন (ফিডার বেশি ভরা, খাবার পড়ে যাচ্ছে)।', 'কৃমি, ককসিডিওসিস বা অন্য রোগ ওজন আটকে দেয় — ডাক্তারের পরামর্শ নিন।', 'ফিডের মান ও মেয়াদ দেখুন, ভেজা বা ছত্রাক ধরা ফিড দেবেন না।'] },
  'feed-waste': { tone: 'warn', title: '⚠️ ওজন ঠিক আছে, কিন্তু খাবার বেশি লাগছে।', tips: ['ফিডার এক-তৃতীয়াংশের বেশি ভরবেন না, খাবার পড়ে নষ্ট হয়।', 'ফিডারের উচ্চতা মুরগির পিঠ বরাবর রাখুন।', 'ইঁদুর-পাখি খাবার খাচ্ছে কিনা দেখুন।'] }
};

export default function WeightCheck() {
  const [v, setV] = useSaved('fn_weight_check', { type: 'broiler', day: 21, weightG: 900, birds: 1000, feedKg: 1200, saleDay: 32 });
  const set = (k) => (x) => setV((o) => ({ ...o, [k]: x }));
  const { type, day, weightG, birds, feedKg, saleDay } = v;
  const [setDay, setWeightG, setBirds, setFeedKg, setSaleDay] = ['day', 'weightG', 'birds', 'feedKg', 'saleDay'].map(set);
  // switching the bird type re-fills the sample numbers with that type's typical figures, so they never look absurd
  const setType = (k) => setV((o) => {
    const day = Math.min(n(o.day) || 1, GROWTH_REF[k].slice(-1)[0].day);
    const id = idealAt(k, day);
    return { ...o, type: k, saleDay: BIRD_TYPES[k].saleDay, day, weightG: Math.round(id.w * 1000), feedKg: Math.round(id.f * n(o.birds)) };
  });

  const maxDay = GROWTH_REF[type].slice(-1)[0].day;
  const r = weightCheck({ type, day, weightG, feedKg, birds });
  const a = ADVICE[r.status];
  // projection: keep today's ratio to the ideal curve up to the sale day
  const ratio = r.ideal.w > 0 && r.w > 0 ? r.w / r.ideal.w : 0;
  const saleIdeal = idealAt(type, saleDay).w;
  const saleProj = saleIdeal * ratio;
  const rows = GROWTH_REF[type].filter((x) => x.day > 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
        {Object.entries(BIRD_TYPES).map(([k, t]) => (
          <button key={k} onClick={() => setType(k)} className={`py-2 text-xs sm:text-sm font-bold rounded-lg cursor-pointer ${type === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>{t.short}</button>
        ))}
      </div>

      <Grid>
        <NumField label="মুরগির বয়স (দিন)" value={day} onChange={setDay} hint={`১ থেকে ${bn(maxDay)} দিন`} />
        <NumField label="গড় ওজন (গ্রাম)" value={weightG} onChange={setWeightG} hint="১০–২০টা মুরগি মেপে গড় করুন" />
        <NumField label="এখন জীবিত মুরগি (পিস)" value={birds} onChange={setBirds} />
        <NumField label="এ পর্যন্ত মোট খাবার (কেজি)" value={feedKg} onChange={setFeedKg} hint={`বস্তা × ৫০ কেজি (এখন ≈ ${bn(fix(n(feedKg) / 50, 1))} বস্তা)`} />
      </Grid>

      <div className="rounded-2xl border border-slate-200 overflow-hidden">
        <div className="grid grid-cols-3 text-center text-[11px] font-black bg-slate-50 text-slate-600">
          <div className="p-2"></div><div className="p-2">আদর্শ</div><div className="p-2">আপনার</div>
        </div>
        <div className="grid grid-cols-3 text-center border-t border-slate-100 items-center">
          <div className="p-2.5 text-xs font-bold text-slate-700 text-left">⚖️ ওজন</div>
          <div className="p-2.5 font-black text-slate-900">{g(r.ideal.w)}</div>
          <div className={`p-2.5 font-black ${r.wDiffPct <= -10 ? 'text-rose-700' : r.wDiffPct <= -5 ? 'text-amber-700' : 'text-emerald-700'}`}>{r.w > 0 ? <>{g(r.w)}<span className="block text-[11px]">{pct(r.wDiffPct)}</span></> : '—'}</div>
        </div>
        <div className="grid grid-cols-3 text-center border-t border-slate-100 items-center">
          <div className="p-2.5 text-xs font-bold text-slate-700 text-left">🌾 মুরগি প্রতি খাবার</div>
          <div className="p-2.5 font-black text-slate-900">{g(r.ideal.f)}</div>
          <div className={`p-2.5 font-black ${r.fDiffPct >= 10 ? 'text-amber-700' : 'text-slate-900'}`}>{r.perBird > 0 ? <>{g(r.perBird)}<span className="block text-[11px]">{pct(r.fDiffPct)}</span></> : '—'}</div>
        </div>
        <div className="grid grid-cols-3 text-center border-t border-slate-100 items-center">
          <div className="p-2.5 text-xs font-bold text-slate-700 text-left">🔁 এফসিআর</div>
          <div className="p-2.5 font-black text-slate-900">{bn(fix(r.idealFcr))}</div>
          <div className={`p-2.5 font-black ${r.fcr > r.idealFcr + 0.1 ? 'text-rose-700' : 'text-emerald-700'}`}>{r.fcr > 0 ? bn(fix(r.fcr)) : '—'}</div>
        </div>
      </div>

      {r.w > 0 && (
        <div className={`rounded-2xl border p-4 ${a.tone === 'good' ? 'bg-emerald-50 border-emerald-200' : a.tone === 'warn' ? 'bg-amber-50 border-amber-200' : 'bg-rose-50 border-rose-200'}`}>
          <p className="font-black text-sm text-slate-900">{a.title}</p>
          <ul className="mt-2 space-y-1">
            {a.tips.map((t) => <li key={t} className="text-xs font-semibold text-slate-700">• {t}</li>)}
          </ul>
        </div>
      )}

      <Grid>
        <NumField label={type === 'layer' || type === 'fayoumi' ? 'কত দিন বয়সে ডিম পাড়া শুরু হবে' : 'কত দিনে বিক্রি করবেন'} value={saleDay} onChange={setSaleDay} />
        <Stat
          label={`${bn(n(saleDay))} দিনে আনুমানিক ওজন (এই গতিতে)`}
          value={r.w > 0 ? g(saleProj) : '—'}
          tone={ratio >= 0.95 ? 'good' : ratio >= 0.9 ? 'warn' : 'bad'}
          sub={r.w > 0 ? `আদর্শ ${g(saleIdeal)} • ১০০০ মুরগিতে ${bn(Math.round(Math.abs(saleIdeal - saleProj) * 1000))} কেজি ${saleProj < saleIdeal ? 'কম' : 'বেশি'}` : undefined}
        />
      </Grid>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-xs text-center">
          <thead className="bg-slate-50 text-slate-600"><tr><th className="p-2">বয়স</th><th className="p-2">আদর্শ ওজন</th><th className="p-2">মোট খাবার (মুরগি প্রতি)</th></tr></thead>
          <tbody>
            {rows.map((x) => (
              <tr key={x.day} className={`border-t border-slate-100 ${Math.abs(x.day - n(day)) < 4 ? 'bg-emerald-50 font-black' : ''}`}>
                <td className="p-2">{bn(x.day)} দিন</td><td className="p-2">{g(x.w)}</td><td className="p-2">{g(x.f)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Note>আদর্শ ওজন ও খাবারের হিসাব আনুমানিক ({{ broiler: 'ব্রয়লার কোম্পানির সাধারণ লক্ষ্যমাত্রা', color: 'কালার বার্ডের সাধারণ মাঠের হিসাব', sonali: 'সোনালীর সাধারণ মাঠের হিসাব', layer: 'লেয়ার বাচ্চার ০–২০ সপ্তাহের সাধারণ লক্ষ্যমাত্রা, সাদা ডিমের জাত একটু হালকা হয়', desi: 'উন্নত দেশি মুরগির সাধারণ মাঠের হিসাব, খোলা পালনে ওজন আরও কম হয়', fayoumi: 'ফাওমি বাচ্চার ০–২০ সপ্তাহের সাধারণ হিসাব, ছোট আকারের ডিমপাড়া জাত' }[type]})। জাত, ফিড, আবহাওয়া ও যত্ন অনুযায়ী কিছুটা কম-বেশি হতে পারে। সকালে খাবার দেওয়ার আগে বিভিন্ন জায়গা থেকে ১০–২০টা মুরগি মেপে গড় নিন।</Note>
    </div>
  );
}
