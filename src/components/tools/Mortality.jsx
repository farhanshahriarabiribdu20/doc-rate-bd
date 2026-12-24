import React from 'react';
import { NumField, Stat, Note, Grid, money, fix, useSaved } from './ui';
import { mortalityLoss, BIRD_TYPES, n } from '../../utils/farmCalc';

// [average age in days of the period, label] per bird type
const PERIODS = {
  broiler: [[3, '১ম সপ্তাহ'], [10, '২য় সপ্তাহ'], [17, '৩য় সপ্তাহ'], [24, '৪র্থ সপ্তাহ'], [31, '৫ম সপ্তাহ'], [38, '৬ষ্ঠ সপ্তাহ']],
  color: [[3, '১ম সপ্তাহ'], [10, '২য় সপ্তাহ'], [17, '৩য় সপ্তাহ'], [24, '৪র্থ সপ্তাহ'], [31, '৫ম সপ্তাহ'], [41, '৬ষ্ঠ–৭ম সপ্তাহ']],
  sonali: [[7, '১ম–২য় সপ্তাহ'], [21, '৩য়–৪র্থ সপ্তাহ'], [35, '৫ম–৬ষ্ঠ সপ্তাহ'], [49, '৭ম–৮ম সপ্তাহ'], [63, '৯ম–১০ম সপ্তাহ']],
  layer: [[14, '১ম–৪র্থ সপ্তাহ'], [42, '৫ম–৮ম সপ্তাহ'], [70, '৯ম–১২শ সপ্তাহ'], [98, '১৩শ–১৬শ সপ্তাহ'], [126, '১৭শ–২০তম সপ্তাহ']],
  desi: [[14, '১ম–৪র্থ সপ্তাহ'], [42, '৫ম–৮ম সপ্তাহ'], [70, '৯ম–১২শ সপ্তাহ'], [98, '১৩শ–১৬শ সপ্তাহ']]
};
PERIODS.fayoumi = PERIODS.layer;
const OK_PCT = { broiler: [4, 7], color: [5, 8], sonali: [5, 8], layer: [6, 10], desi: [5, 9], fayoumi: [4, 7] };
const OK_TEXT = { broiler: 'ব্রয়লারে ৪–৫%', color: 'কালার বার্ডে ৫%', sonali: 'সোনালীতে ৫%', layer: 'লেয়ার বাচ্চা তোলায় ০–২০ সপ্তাহে ৫–৬%', desi: 'দেশি মুরগিতে ৫–৬%', fayoumi: 'ফাওমিতে ৪–৫% (রোগ সহনশীল জাত)' };

export default function Mortality() {
  const [s, setS] = useSaved('fn_tools_mort', { type: 'broiler', chicks: 1000, chickPrice: 40, bag: 3400, med: 15, w: [12, 6, 5, 5, 8, 4] });
  const set = (k) => (v) => setS({ ...s, [k]: v });
  const type = PERIODS[s.type] ? s.type : 'broiler';
  const WEEKS = PERIODS[type];
  const deaths = WEEKS.map(([day], i) => ({ day, count: n(s.w[i]) }));
  const r = mortalityLoss({ chicks: s.chicks, chickPrice: s.chickPrice, feedPricePerKg: n(s.bag) / 50, medPerBird: s.med, deaths, type });
  const tone = r.mortalityPct <= OK_PCT[type][0] ? 'good' : r.mortalityPct <= OK_PCT[type][1] ? 'warn' : 'bad';
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
        {Object.entries(BIRD_TYPES).map(([k, t]) => (
          <button key={k} onClick={() => setS({ ...s, type: k })} className={`py-2 text-xs sm:text-sm font-bold rounded-lg cursor-pointer ${type === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}>{t.short}</button>
        ))}
      </div>
      <Grid cols={4}>
        <NumField label="কতগুলো বাচ্চা তুলেছেন (পিস)" value={s.chicks} onChange={set('chicks')} />
        <NumField label="একটা বাচ্চার দাম (টাকা)" value={s.chickPrice} onChange={set('chickPrice')} />
        <NumField label="একটা ফিডের বস্তার দাম (৫০ কেজি, টাকা)" value={s.bag} onChange={set('bag')} />
        <NumField label="একটা মুরগির ওষুধ খরচ (টাকা)" value={s.med} onChange={set('med')} />
      </Grid>
      <div>
        <p className="text-xs font-bold text-slate-700 mb-2">কোন সময়ে কয়টি মারা গেছে</p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {WEEKS.map(([, label], i) => (
            <label key={label} className="block text-center">
              <span className="block text-[11px] text-slate-500 mb-1">{label}</span>
              <input type="number" min="0" value={s.w[i]} onChange={(e) => setS({ ...s, w: s.w.map((x, j) => (j === i ? (e.target.value === '' ? '' : Number(e.target.value)) : x)) })} className="w-full px-2 py-2 border border-slate-200 rounded-xl text-sm font-bold text-center focus:ring-2 focus:ring-emerald-500 outline-none" />
            </label>
          ))}
        </div>
      </div>
      <Grid cols={3}>
        <Stat label="মোট মৃত্যু" value={`${r.dead} টি`} sub={`মৃত্যুহার ${fix(r.mortalityPct, 1)}%`} tone={tone} />
        <Stat label="মোট ক্ষতি" value={money(r.loss)} tone="bad" sub="বাচ্চা + এ পর্যন্ত খাওয়া ফিড + ওষুধ" />
        <Stat label="প্রতি জীবিত মুরগিতে ক্ষতি" value={`৳${fix(r.lossPerSurvivor, 1)}`} tone="warn" />
      </Grid>
      <Note>{OK_TEXT[type]} পর্যন্ত মৃত্যুহার সহনীয় ধরা হয়। বড় বয়সে মরলে ক্ষতি বেশি, কারণ তার পেছনের ফিড ও ওষুধের টাকাও যায়। ইনপুট আপনার ফোনে সেভ থাকে।</Note>
    </div>
  );
}
