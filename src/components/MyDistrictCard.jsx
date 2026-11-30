import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { DISTRICT_GROUPS } from '../data/districts';
import { fetchReports } from '../services/reports';
import { getMyDistrict, setMyDistrict } from '../utils/myDistrict';
import { ReportModal, summarize, REPORT_FIELDS } from './DistrictReports';
import { bnNum } from '../utils/contributor';

const select = 'px-3 py-2 border border-emerald-300 rounded-xl text-sm font-bold bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500';
const ago = (t) => {
  const m = Math.max(1, Math.round((Date.now() - t) / 60000));
  return m < 60 ? `${bnNum(m)} মিনিট আগে` : `${bnNum(Math.round(m / 60))} ঘণ্টা আগে`;
};

function DistrictSelect({ value, onChange, label }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={select} aria-label={label}>
      <option value="">— জেলা বেছে নিন —</option>
      {DISTRICT_GROUPS.map((g) => (
        <optgroup key={g.division} label={g.division}>{g.districts.map((d) => <option key={d} value={d}>{d}</option>)}</optgroup>
      ))}
    </select>
  );
}

/** "আমার জেলা": pick the district once; every visit shows what farmers there reported today. */
export default function MyDistrictCard() {
  const [district, setDistrict] = useState(getMyDistrict);
  const [changing, setChanging] = useState(false);
  const [reports, setReports] = useState(null);
  const [send, setSend] = useState(false);

  useEffect(() => {
    const load = () => fetchReports().then(setReports);
    load();
    const sync = () => setDistrict(getMyDistrict());
    window.addEventListener('fn-reports-changed', load);
    window.addEventListener('fn-district-changed', sync);
    return () => { window.removeEventListener('fn-reports-changed', load); window.removeEventListener('fn-district-changed', sync); };
  }, []);

  const pick = (d) => { setMyDistrict(d); setChanging(false); };

  if (!district || changing) {
    return (
      <section className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-xs">
        <p className="font-black text-slate-900 text-sm flex items-center gap-1.5"><MapPin className="w-4 h-4 text-emerald-600" /> আপনার জেলা কোনটা?</p>
        <p className="text-xs text-slate-600 mt-0.5 mb-2.5">একবার বেছে নিন, প্রতিবার সাইট খুললেই আপনার জেলার আজকের রেট সবার আগে দেখাবে।</p>
        <div className="flex flex-wrap items-center gap-2">
          <DistrictSelect value={district} onChange={pick} label="আপনার জেলা" />
          {changing && <button onClick={() => setChanging(false)} className="text-xs font-bold text-slate-500 px-2 py-1 cursor-pointer">থাক</button>}
        </div>
      </section>
    );
  }

  const list = reports?.[district] || [];
  const sum = summarize(list);
  const fields = REPORT_FIELDS.filter((f) => sum[f.key]);
  const last = list.length ? Math.max(...list.map((r) => r.t)) : 0;

  return (
    <section className="rounded-2xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 to-white p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <p className="font-black text-slate-900 text-base flex items-center gap-1.5"><MapPin className="w-5 h-5 text-emerald-600" /> {district} জেলার আজকের রেট</p>
        <button onClick={() => setChanging(true)} className="text-[11px] font-bold text-emerald-700 underline shrink-0 cursor-pointer">জেলা বদলান</button>
      </div>
      {reports === null ? (
        <p className="text-xs text-slate-500 mt-2">লোড হচ্ছে…</p>
      ) : fields.length ? (
        <>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {fields.map((f) => (
              <span key={f.key} className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-white border border-emerald-200 text-slate-700">
                {f.bn} <span className="font-black text-emerald-800">৳{bnNum(Math.round(sum[f.key].v * 100) / 100)}</span><span className="text-[10px] text-slate-500">{f.unit.replace('৳', '')}</span>
              </span>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">{bnNum(list.length)} জনের দেওয়া রেট · সর্বশেষ {ago(last)} · অনানুমোদিত, মোকামের অফিসিয়াল রেট নয়</p>
        </>
      ) : (
        <p className="text-xs text-slate-600 mt-2">আজ {district}-এ এখনো কেউ রেট দেননি। আপনি জানালে সবাই উপকৃত হবে।</p>
      )}
      <button onClick={() => setSend(true)} className="mt-3 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer">✍️ {district}-এর রেট দিন</button>
      {send && <ReportModal initialDistrict={district} onClose={() => setSend(false)} onSent={() => window.dispatchEvent(new Event('fn-reports-changed'))} />}
    </section>
  );
}
