import React, { useState } from 'react';
import { NumField, Stat, Note, Grid, TypeSelect, useGuideBird } from './ui';
import { broodingFor, brooderFor, cToF, n, BIRD_TYPES, LAYER_LIGHT } from '../../utils/farmCalc';

// Broilers need less warmth than egg-type chicks. Light differs too: layer pullets are kept on short days so they do not start laying too early.
const lightOf = (type, i, row) => (type === 'layer' || type === 'fayoumi' ? LAYER_LIGHT[Math.min(i, LAYER_LIGHT.length - 1)] : row.lightH);

export default function Brooding() {
  const [age, setAge] = useState(3);
  const [type, setType] = useState('broiler');
  useGuideBird(setType, type);
  const [chicks, setChicks] = useState(1000);
  const table = broodingFor(type);
  const b = brooderFor(age, type);
  const bi = table.indexOf(b);
  const area = Math.round(n(chicks) * 0.3);
  return (
    <div className="space-y-5">
      <TypeSelect value={type} onChange={(k) => setType(k)} options={Object.entries(BIRD_TYPES).map(([k, t]) => [k, t.short])} />
      <Grid>
        <NumField label="বাচ্চার বয়স (দিন)" value={age} onChange={setAge} />
        <NumField label="বাচ্চার সংখ্যা" value={chicks} onChange={setChicks} />
      </Grid>
      <Grid cols={3}>
        <Stat label="আদর্শ তাপমাত্রা" value={`${b.tempC[0]}–${b.tempC[1]}°C`} tone="good" sub={`${cToF(b.tempC[0])}–${cToF(b.tempC[1])}°F`} />
        <Stat label="আর্দ্রতা" value={b.humidity} />
        <Stat label="আলো" value={`${lightOf(type, bi, b)} ঘণ্টা`} />
      </Grid>
      <Stat label="ব্রুডার গার্ডের জায়গা (প্রথম সপ্তাহ)" value={`${area} বর্গফুট`} sub="প্রতি বাচ্চায় প্রায় ০.৩ বর্গফুট, এরপর প্রতিদিন গার্ড বাড়ান" />
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-600"><tr><th className="p-2 text-left">বয়স</th><th className="p-2">তাপমাত্রা</th><th className="p-2">আর্দ্রতা</th><th className="p-2">আলো</th></tr></thead>
          <tbody>
            {table.map((r, ri) => (
              <tr key={r.from} className={`border-t border-slate-100 text-center ${b === r ? 'bg-emerald-50 font-bold' : ''}`}>
                <td className="p-2 text-left">{r.from === 0 ? 1 : r.from}–{r.to > 90 ? 'শেষ' : r.to} দিন</td><td className="p-2">{r.tempC[0]}–{r.tempC[1]}°C</td><td className="p-2">{r.humidity}</td><td className="p-2">{lightOf(type, ri, r)} ঘণ্টা</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Note>থার্মোমিটার বাচ্চার উচ্চতায় (মেঝে থেকে ২ ইঞ্চি) রাখুন। বাচ্চা হিটারের নিচে জড়ো হলে ঠান্ডা, দূরে সরে হাঁপালে গরম। ঘরের আর্দ্রতা কম হলে তাপ একটু বেশি লাগে। {type === 'layer' || type === 'fayoumi' ? 'লেয়ার ও ফাওমি বাচ্চায় আলো কম রাখলে ডিম পাড়া খুব আগে শুরু হয় না: ৮ সপ্তাহের মধ্যে আলো ধীরে কমিয়ে ১২ ঘণ্টায় আনুন (পুরো বন্ধ অন্ধকার ঘরে ১০ ঘণ্টা)। ডিমের আগে আর বাড়াবেন না, তারপর কোম্পানির লাইটিং প্রোগ্রাম মানুন।' : 'আলোর ঘণ্টা ব্রয়লার গাইড অনুযায়ী; সোনালী, কালার ও দেশি বাচ্চায় কোম্পানির পরামর্শ দেখে নিন।'} সব মান আনুমানিক।</Note>
    </div>
  );
}
