import React, { useState } from 'react';
import { NumField, Stat, Note, Grid, money, signed } from './ui';
import { batchProfit, n } from '../../utils/farmCalc';
import { PRESETS } from './BreakEven';

const loadSaved = () => { try { return JSON.parse(localStorage.getItem('fn_calc_inputs')) || {}; } catch { return {}; } };

export default function PriceRisk() {
  const sv = loadSaved();
  const [chicks, setChicks] = useState(sv.chickCount ?? 1000);
  const [chickPrice, setChickPrice] = useState(sv.chickPrice ?? 40);
  const [bag, setBag] = useState(sv.feedBagPrice ?? 3400);
  const [feedPer, setFeedPer] = useState(sv.feedPerBirdKg ?? 3);
  const [med, setMed] = useState(sv.medCostPerBird ?? 15);
  const [mort, setMort] = useState(sv.mortalityRate ?? 4);
  const [wt, setWt] = useState(sv.targetWeightKg ?? 1.8);
  const [sale, setSale] = useState(sv.sellingPricePerKg ?? 185);

  const preset = (k) => {
    const p = PRESETS[k];
    setChickPrice(p.doc); setWt(p.w); setSale(p.sale); setFeedPer(Math.round(p.fcr * p.w * 100) / 100);
  };
  const base = { chicks, chickPrice, feedBagPrice: bag, feedPerBirdKg: feedPer, medPerBird: med, mortalityPct: mort, weightKg: wt, salePerKg: sale };
  const r = batchProfit(base);
  const saleSteps = [-20, -10, 0, 10, 20];
  const feedSteps = [-300, -150, 0, 150, 300];
  const short = (v) => { const a = Math.abs(Math.round(v)); const t = a >= 100000 ? `${(a / 100000).toFixed(1)}লা` : a.toLocaleString('en-US'); return `${v >= 0 ? '+' : '-'}${t}`; };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-slate-500 mr-1">নমুনা মান বসান:</span>
        {Object.entries(PRESETS).map(([k, p]) => (
          <button key={k} onClick={() => preset(k)} className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">{p.name}</button>
        ))}
      </div>
      <Grid cols={4}>
        <NumField label="কতগুলো বাচ্চা তুলেছেন (পিস)" value={chicks} onChange={setChicks} />
        <NumField label="একটা বাচ্চার দাম (টাকা)" value={chickPrice} onChange={setChickPrice} />
        <NumField label="একটা ফিডের বস্তার দাম (৫০ কেজি, টাকা)" value={bag} onChange={setBag} />
        <NumField label="একটা মুরগির মোট ফিড (কেজি)" hint="বাচ্চা থেকে বিক্রি পর্যন্ত, পুরো ব্যাচে" value={feedPer} onChange={setFeedPer} step="0.1" />
        <NumField label="একটা মুরগির ওষুধ খরচ (টাকা)" value={med} onChange={setMed} />
        <NumField label="কত শতাংশ মুরগি মারা যাবে (%)" value={mort} onChange={setMort} />
        <NumField label="একটা মুরগির গড় ওজন (কেজি)" value={wt} onChange={setWt} step="0.05" />
        <NumField label="মুরগি বিক্রির দর (টাকা/কেজি)" value={sale} onChange={setSale} />
      </Grid>
      <Grid cols={3}>
        <Stat label="যে দরে বেচলে লাভ-ক্ষতি সমান (কেজি)" value={`${money(r.breakEvenPerKg)}/কেজি`} tone="warn" />
        <Stat label="বর্তমান লাভ/ক্ষতি" value={signed(r.profit)} tone={r.profit >= 0 ? 'good' : 'bad'} />
        <Stat label="মোট কত টাকা খরচ হবে" value={money(r.invest)} />
      </Grid>
      <div>
        <p className="text-xs font-bold text-slate-700 mb-2">ফিডের বস্তার দাম বনাম মুরগি বিক্রির দর — লাভ/ক্ষতি (৳)</p>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-[11px] sm:text-xs text-center">
            <thead className="bg-slate-50 text-slate-600">
              <tr><th className="p-2 text-left">ফিড ↓ / বিক্রয় →</th>{saleSteps.map((d) => <th key={d} className="p-2">৳{n(sale) + d}</th>)}</tr>
            </thead>
            <tbody>
              {feedSteps.map((f) => (
                <tr key={f} className="border-t border-slate-100">
                  <td className="p-2 text-left font-bold whitespace-nowrap">বস্তা ৳{n(bag) + f}</td>
                  {saleSteps.map((d) => {
                    const p = batchProfit({ ...base, feedBagPrice: n(bag) + f, salePerKg: n(sale) + d }).profit;
                    return <td key={d} className={`p-2 font-black whitespace-nowrap ${p >= 0 ? 'text-emerald-700 bg-emerald-50/60' : 'text-rose-700 bg-rose-50/60'} ${f === 0 && d === 0 ? 'ring-2 ring-inset ring-amber-400' : ''}`}>{short(p)}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Note>ঘর সবুজ মানে লাভ, লাল মানে ক্ষতি। মাঝের হলুদ ঘেরা ঘর আপনার বর্তমান হিসাব। ক্যালকুলেটরে সর্বশেষ দেওয়া সংখ্যা এখানে স্বয়ংক্রিয়ভাবে আসে।</Note>
    </div>
  );
}
