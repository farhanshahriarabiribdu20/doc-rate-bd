import React, { useMemo, useState, useEffect } from 'react';
import NumInput from '../NumInput';
import { ChevronDown, Copy, Share2, Save, RotateCcw, Trash2, Check, TrendingUp, TrendingDown, Download } from 'lucide-react';
import { Field, inputCls, NumField, Note, TypeSelect, useGuideBird } from './ui';
import { n } from '../../utils/farmCalc';

const fmt = (v, d = 0) => (Number.isFinite(v) ? v : 0).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });
const tk = (v) => `৳${fmt(Math.round(v))}`;
const sg = (v) => `${Math.round(v) >= 0 ? '+' : '−'}৳${fmt(Math.abs(Math.round(v)))}`;
const SAVE_KEY = 'fn_breakeven_saved';
const STATE_KEY = 'fn_breakeven_state';

export const PRESETS = {
  broiler: { name: 'ব্রয়লার', w: 2.0, fcr: 1.55, doc: 40, sale: 175 },
  color: { name: 'কালার বার্ড / টাইগার', w: 1.25, fcr: 1.85, doc: 30, sale: 220 },
  sonali: { name: 'সোনালী', w: 0.9, fcr: 2.05, doc: 28, sale: 260 },
  // বাকি ধরনের মান: সাধারণ খামার-গড় (আনুমানিক), নিজের হিসাব বসিয়ে নিন
  layer: { name: 'লেয়ার (২০ সপ্তাহ পর্যন্ত)', w: 1.6, fcr: 4.9, doc: 55, sale: 250 },
  desi: { name: 'দেশি', w: 0.85, fcr: 3.6, doc: 45, sale: 450 },
  fayoumi: { name: 'ফাওমি (২০ সপ্তাহ পর্যন্ত)', w: 1.1, fcr: 5.1, doc: 35, sale: 300 }
};
const DEFAULTS = { cat: 'broiler', chicks: 1000, bag: 3800, mort: 3, med: 13, other: 12, mode: 'fcr', bags: 0, ...{ w: 2.0, fcr: 1.55, doc: 40, sale: 175 } };

/** The exact formulas of the brief. Pure, so the sensitivity table can reuse it with other prices. */
export function calc(s, over = {}) {
  const chicks = Math.max(0, n(s.chicks)); const doc = n(over.doc ?? s.doc); const sale = n(over.sale ?? s.sale);
  const surviving = Math.round(chicks * (1 - Math.min(100, Math.max(0, n(s.mort))) / 100));
  const liveKg = surviving * n(s.w);
  const feedKg = s.mode === 'fcr' ? liveKg * n(s.fcr) : n(s.bags) * 50;
  const feedBags = feedKg / 50;
  const chickCost = chicks * doc;
  const feedCost = feedBags * n(s.bag);
  const otherCost = chicks * (n(s.med) + n(s.other));
  const cost = chickCost + feedCost + otherCost;
  const revenue = liveKg * sale;
  const profit = revenue - cost;
  return {
    surviving, liveKg, feedKg, feedBags, chickCost, feedCost, otherCost, cost, revenue, profit,
    fcrNow: liveKg > 0 ? feedKg / liveKg : 0,
    breakEven: liveKg > 0 ? cost / liveKg : 0,
    maxDoc: chicks > 0 ? (liveKg * sale - (feedCost + otherCost)) / chicks : 0,
    perBird: chicks > 0 ? profit / chicks : 0,
    roi: cost > 0 ? (profit / cost) * 100 : 0
  };
}

const load = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STATE_KEY)) }; } catch { return DEFAULTS; } };

export default function BreakEven({ initialLiveRates }) {
  const [s, setS] = useState(() => { const v = load(); return v.bags ? v : { ...v, bags: Math.round(calc({ ...v, mode: 'fcr' }).feedBags * 10) / 10 }; });
  const [adv, setAdv] = useState(false);
  const [saved, setSaved] = useState(() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || []; } catch { return []; } });
  const [msg, setMsg] = useState('');
  const [busyLive, setBusyLive] = useState(false);
  const set = (k) => (v) => setS((p) => ({ ...p, [k]: v }));
  useEffect(() => { try { localStorage.setItem(STATE_KEY, JSON.stringify(s)); } catch { /* storage unavailable */ } }, [s]);
  useEffect(() => { if (!msg) return undefined; const t = setTimeout(() => setMsg(''), 2500); return () => clearTimeout(t); }, [msg]);

  const r = useMemo(() => calc(s), [s]);
  const good = r.profit >= 0;

  const pick = (cat) => {
    const p = PRESETS[cat];
    setS((prev) => {
      const next = { ...prev, cat, w: p.w, fcr: p.fcr, doc: p.doc, sale: p.sale };
      return { ...next, bags: Math.round(calc({ ...next, mode: 'fcr' }).feedBags * 10) / 10 };
    });
  };
  useGuideBird(pick, s.cat);
  // switching the feed mode keeps the same feed: the other value is filled from what is on screen now
  const switchMode = (mode) => {
    if (mode === s.mode) return;
    setS((p) => (mode === 'bags'
      ? { ...p, mode, bags: Math.round(r.feedBags * 10) / 10 }
      : { ...p, mode, fcr: Math.round((r.fcrNow || p.fcr) * 100) / 100 }));
  };
  const liveRates = async () => {
    setBusyLive(true);
    try {
      let L = initialLiveRates?.[s.cat];
      if (!L) {
        const res = await fetch('/api/rate-trend?kind=ready'); const j = await res.json();
        const days = Object.keys(j?.days || {}).sort(); const d = j?.days?.[days[days.length - 1]] || {};
        const price = { broiler: d.broilerGrill, color: d.colorBird, sonali: d.sonali }[s.cat];
        L = price > 0 ? { sale: Math.round(price) } : null;
      }
      if (!L) { setMsg('আজকের দর পাওয়া যায়নি, নিজে লিখুন'); return; }
      setS((p) => ({ ...p, ...(L.doc > 0 ? { doc: L.doc } : {}), ...(L.sale > 0 ? { sale: L.sale } : {}) }));
      setMsg(L.doc > 0 ? 'আজকের দর বসেছে' : 'বিক্রয় দর বসেছে (ready বাজারের গড়, খামার-দর এর চেয়ে কম হতে পারে)');
    } catch { setMsg('দর আনা যায়নি, নিজে লিখুন'); } finally { setBusyLive(false); }
  };

  const report = () => [
    `🐔 পোল্ট্রি লাভ-ক্ষতির হিসাব (${PRESETS[s.cat].name})`,
    `বাচ্চা: ${fmt(n(s.chicks))} পিস × ${tk(n(s.doc))} | মৃত্যুহার ${fmt(n(s.mort), 1)}%`,
    `জীবিত: ${fmt(r.surviving)} পিস | গড় ওজন ${fmt(n(s.w), 2)} কেজি | মোট ${fmt(r.liveKg, 1)} কেজি`,
    `ফিড: ${fmt(r.feedBags, 1)} বস্তা (${fmt(r.feedKg)} কেজি) | FCR ${fmt(r.fcrNow, 2)}`,
    `মোট খরচ: ${tk(r.cost)} | বিক্রয় মূল্য: ${tk(r.revenue)} (${fmt(n(s.sale))} ৳/কেজি)`,
    `${good ? '✅ নিট লাভ' : '❌ নিট লোকসান'}: ${sg(r.profit)} | প্রতি পিসে ${sg(r.perBird)} | ROI ${fmt(r.roi, 1)}%`,
    `ব্রেক-ইভেন দর: ${tk(r.breakEven)}/কেজি | সর্বোচ্চ নিরাপদ বাচ্চার দাম: ${r.maxDoc > 0 ? tk(r.maxDoc) : 'নেই'}`,
    'fosholnexa.com'
  ].join('\n');
  const copy = async () => { try { await navigator.clipboard.writeText(report()); setMsg('হিসাব কপি হয়েছে'); } catch { setMsg('কপি করা গেল না'); } };
  const share = () => window.open(`https://wa.me/?text=${encodeURIComponent(report())}`, '_blank', 'noopener');
  const saveBatch = () => {
    const item = { id: Date.now(), at: new Date().toISOString(), cat: s.cat, s: { ...s }, profit: r.profit, perBird: r.perBird };
    const next = [item, ...saved].slice(0, 5);
    setSaved(next); try { localStorage.setItem(SAVE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
    setMsg('ব্যাচ সেভ হয়েছে');
  };
  const drop = (id) => { const next = saved.filter((x) => x.id !== id); setSaved(next); try { localStorage.setItem(SAVE_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ } };
  const reset = () => { const v = { ...DEFAULTS }; v.bags = Math.round(calc(v).feedBags * 10) / 10; setS(v); setMsg('শুরুর মানে ফেরানো হয়েছে'); };
  const when = (iso) => new Date(iso).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  const parts = [
    { k: 'ফিড খরচ', v: r.feedCost, c: 'bg-amber-500' },
    { k: 'বাচ্চার খরচ', v: r.chickCost, c: 'bg-emerald-500' },
    { k: 'ওষুধ ও অন্যান্য', v: r.otherCost, c: 'bg-slate-500' }
  ];
  const docSteps = [-10, -5, 0, 5, 10].map((d) => n(s.doc) + d);
  const saleSteps = [-15, 0, 15].map((d) => n(s.sale) + d);

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <TypeSelect label="কোন মুরগির হিসাব" value={s.cat} onChange={pick} options={Object.entries(PRESETS).map(([k, p]) => [k, p.name])} />
        <button onClick={liveRates} disabled={busyLive} className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-black border border-amber-300 bg-amber-50 text-amber-800 cursor-pointer disabled:opacity-60"><Download className="w-3.5 h-3.5" />আজকের বাজারদর বসান</button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <NumField label="বাচ্চার সংখ্যা (পিস)" value={s.chicks} onChange={set('chicks')} />
        <NumField label="প্রতি পিস বাচ্চার দাম (টাকা)" value={s.doc} onChange={set('doc')} step="0.5" />
        <NumField label="প্রতি বস্তা ফিডের দাম (৫০ কেজি)" value={s.bag} onChange={set('bag')} />
        <NumField label="সম্ভাব্য গড় ওজন (কেজি)" value={s.w} onChange={set('w')} step="0.05" />
        <NumField label="সম্ভাব্য বিক্রয় দর (টাকা/কেজি)" value={s.sale} onChange={set('sale')} />
        <div>
          <div className="flex rounded-xl border border-slate-200 overflow-hidden mb-1 text-[11px] font-black">
            {[['fcr', 'সম্ভাব্য FCR'], ['bags', 'মোট ফিড (বস্তা)']].map(([m, l]) => (
              <button key={m} onClick={() => switchMode(m)} aria-pressed={s.mode === m} className={`flex-1 whitespace-nowrap py-1.5 cursor-pointer ${s.mode === m ? 'bg-emerald-600 text-white' : 'bg-white text-slate-600'}`}>{l}</button>
            ))}
          </div>
          {s.mode === 'fcr'
            ? <Field hint={`≈ ${fmt(r.feedBags, 1)} বস্তা ফিড`}><NumInput inputMode="decimal" step="0.01" min="0" value={s.fcr} onChange={(e) => set('fcr')(e.target.value === '' ? '' : Number(e.target.value))} className={inputCls} /></Field>
            : <Field hint={`≈ FCR ${fmt(r.fcrNow, 2)}`}><NumInput inputMode="decimal" step="0.5" min="0" value={s.bags} onChange={(e) => set('bags')(e.target.value === '' ? '' : Number(e.target.value))} className={inputCls} /></Field>}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200">
        <button onClick={() => setAdv(!adv)} aria-expanded={adv} className="w-full flex items-center justify-between gap-2 px-4 py-3 text-sm font-black text-slate-800 cursor-pointer">
          <span>অতিরিক্ত খরচ ও মৃত্যুহার (ঐচ্ছিক)</span><ChevronDown className={`w-4 h-4 transition ${adv ? 'rotate-180' : ''}`} />
        </button>
        {adv && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 px-4 pb-4">
            <NumField label="সম্ভাব্য মৃত্যুহার (%)" value={s.mort} onChange={set('mort')} step="0.5" />
            <NumField label="ওষুধ, ভ্যাকসিন ও জীবাণুনাশক (প্রতি পিস টাকা)" value={s.med} onChange={set('med')} />
            <NumField label="লিটার, বিদ্যুৎ, লেবার ও অন্যান্য (প্রতি পিস টাকা)" value={s.other} onChange={set('other')} />
          </div>
        )}
      </div>

      <div className={`rounded-2xl p-4 sm:p-5 text-white ${good ? 'bg-gradient-to-br from-emerald-600 to-emerald-800' : 'bg-gradient-to-br from-rose-600 to-rose-800'}`} aria-live="polite">
        <div className="flex items-center gap-2 text-xs font-black opacity-90">{good ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}{good ? 'লাভ' : 'লোকসান'}: মোট সম্ভাব্য নিট লাভ/লোকসান</div>
        <div className="text-3xl sm:text-4xl font-black mt-1">{sg(r.profit)}</div>
        <div className="grid grid-cols-2 gap-3 mt-3 text-xs font-bold">
          <div className="rounded-xl bg-white/15 p-2.5"><span className="block opacity-80">প্রতি পিসে লাভ/ক্ষতি</span><span className="text-base font-black">{sg(r.perBird)}</span></div>
          <div className="rounded-xl bg-white/15 p-2.5"><span className="block opacity-80">ROI</span><span className="text-base font-black">{fmt(r.roi, 1)}%</span></div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
          <div className="text-xs font-black text-amber-800">বিক্রয় সীমা</div>
          <p className="text-sm font-bold text-slate-800 mt-1">প্রতি কেজি অন্তত <b className="text-amber-700">{tk(r.breakEven)}</b> টাকা দরে বিক্রি করলে আসল খরচ উঠবে।</p>
        </div>
        <div className={`rounded-2xl border p-3.5 ${r.maxDoc > 0 ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`}>
          <div className={`text-xs font-black ${r.maxDoc > 0 ? 'text-emerald-800' : 'text-rose-800'}`}>বাচ্চা ক্রয় সীমা</div>
          <p className="text-sm font-bold text-slate-800 mt-1">
            {r.maxDoc > 0
              ? <>বিক্রয় দর <b>{fmt(n(s.sale))}</b> টাকা থাকলে বাচ্চা সর্বোচ্চ <b className="text-emerald-700">{tk(r.maxDoc)}</b> টাকা পর্যন্ত কেনা নিরাপদ।</>
              : 'এই বিক্রয় দরে বর্তমান ফিড খরচে লাভ করা কঠিন।'}
          </p>
        </div>
      </div>

      <div>
        <div className="text-xs font-black text-slate-700 mb-1.5">খরচের ভাগ</div>
        <div className="flex h-4 rounded-full overflow-hidden bg-slate-100" role="img" aria-label="খরচের ভাগ">
          {parts.map((p) => <div key={p.k} className={p.c} style={{ width: `${r.cost > 0 ? (p.v / r.cost) * 100 : 0}%` }} />)}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
          {parts.map((p) => (
            <div key={p.k} className="flex items-center gap-2 text-xs font-bold text-slate-700"><span className={`w-2.5 h-2.5 rounded-full ${p.c}`} />
              <span className="whitespace-nowrap">{p.k} ({fmt(r.cost > 0 ? (p.v / r.cost) * 100 : 0, 1)}%)</span><span className="ml-auto font-black text-slate-900">{tk(p.v)}</span></div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {[['জীবিত মুরগি (পিস)', fmt(r.surviving)], ['মোট ওজন (কেজি)', fmt(r.liveKg, 1)], ['মোট ফিড', `${fmt(r.feedBags, 1)} বস্তা (${fmt(r.feedKg)} কেজি)`],
          ['মোট উৎপাদন খরচ', tk(r.cost)], ['মোট বিক্রয় মূল্য', tk(r.revenue)], ['প্রতি কেজি খরচ', `${tk(r.breakEven)}`]].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-slate-200 bg-slate-50 p-3"><span className="block text-[11px] font-bold text-slate-500">{k}</span><span className="block text-sm font-black text-slate-900">{v}</span></div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 p-4 space-y-4">
        <div className="text-xs font-black text-slate-700">ঘুরিয়ে দেখুন: দাম বদলালে কী হয়</div>
        {[['বাচ্চার দাম পরিবর্তন করুন', 'doc', 10, 80, 'টাকা'], ['বিক্রয় দর পরিবর্তন করুন', 'sale', 120, 300, 'টাকা/কেজি']].map(([l, k, lo, hi, u]) => (
          <label key={k} className="block">
            <span className="flex justify-between text-xs font-bold text-slate-700"><span>{l}</span><span className="text-emerald-700 font-black">{fmt(n(s[k]))} {u}</span></span>
            <input type="range" min={lo} max={hi} step="1" value={Math.min(hi, Math.max(lo, n(s[k])))} onChange={(e) => set(k)(Number(e.target.value))} className="w-full accent-emerald-600 h-8" />
          </label>
        ))}
        <div className={`text-center text-sm font-black ${good ? 'text-emerald-700' : 'text-rose-700'}`}>এখন: {sg(r.profit)} ({sg(r.perBird)} প্রতি পিসে)</div>
      </div>

      <div>
        <div className="text-xs font-black text-slate-700 mb-1.5">বাচ্চা বনাম বিক্রয় দর চার্ট <span className="font-semibold text-slate-500">(প্রতি পিসে নিট লাভ/ক্ষতি)</span></div>
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-xs text-center">
            <thead><tr className="bg-slate-50 text-slate-600"><th className="p-2 text-left whitespace-nowrap">বাচ্চার দাম ↓ / বিক্রয় দর →</th>{saleSteps.map((v, i) => <th key={i} className="p-2 whitespace-nowrap">{fmt(v)}</th>)}</tr></thead>
            <tbody>
              {docSteps.map((d, ri) => (
                <tr key={ri} className="border-t border-slate-100">
                  <th className={`p-2 text-left whitespace-nowrap ${ri === 2 ? 'text-emerald-700' : 'text-slate-700'}`}>৳{fmt(d, d % 1 ? 1 : 0)}</th>
                  {saleSteps.map((sv, ci) => { const v = calc(s, { doc: d, sale: sv }).perBird;
                    return <td key={ci} className={`p-2 font-black whitespace-nowrap ${v >= 0 ? 'text-emerald-700' : 'text-rose-600'} ${ri === 2 && ci === 1 ? 'bg-amber-50' : ''}`}>{sg(v)}</td>; })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button onClick={copy} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-black cursor-pointer"><Copy className="w-3.5 h-3.5" />হিসাব কপি</button>
        <button onClick={share} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black cursor-pointer"><Share2 className="w-3.5 h-3.5" />WhatsApp শেয়ার</button>
        <button onClick={saveBatch} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black cursor-pointer"><Save className="w-3.5 h-3.5" />ব্যাচ সেভ করুন</button>
        <button onClick={reset} className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-black cursor-pointer"><RotateCcw className="w-3.5 h-3.5" />রিসেট</button>
      </div>
      {msg && <div className="flex items-center gap-1.5 text-xs font-black text-emerald-700" role="status"><Check className="w-3.5 h-3.5" />{msg}</div>}

      {saved.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-black text-slate-700">সেভ করা ব্যাচ (সর্বোচ্চ ৫টি)</div>
          {saved.map((x) => (
            <div key={x.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-2.5">
              <button onClick={() => { setS({ ...DEFAULTS, ...x.s }); setMsg('ব্যাচ খোলা হয়েছে'); }} className="text-left min-w-0 cursor-pointer">
                <span className="block text-xs font-black text-slate-800 whitespace-nowrap"><span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 mr-1.5">{PRESETS[x.cat]?.name || ''}</span>{fmt(n(x.s.chicks))} পিস</span>
                <span className="block text-[11px] font-semibold text-slate-500">{when(x.at)}</span>
              </button>
              <span className={`text-sm font-black whitespace-nowrap ${x.profit >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{sg(x.profit)}</span>
              <button onClick={() => drop(x.id)} aria-label="মুছুন" className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}
      <Note>এটি অনুমানের হিসাব। ফিড, বাচ্চা ও বিক্রয় দর প্রতিদিন বদলায়, তাই আসল দাম দিয়ে আবার মিলিয়ে নিন। মৃত মুরগির খাওয়া ফিড আলাদা ধরা হয়নি।</Note>
    </div>
  );
}
