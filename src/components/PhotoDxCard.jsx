import React, { useCallback, useEffect, useState } from 'react';
import { Camera, Loader2, RefreshCw } from 'lucide-react';
import { fetchPhotoDx } from '../services/api';

const bn = (n) => new Intl.NumberFormat('bn-BD').format(Number(n) || 0);
const List = ({ title, rows }) => (rows?.length ? (
  <div className="rounded-xl border border-slate-200 bg-white p-3">
    <p className="text-xs font-bold text-slate-500 mb-1.5">{title}</p>
    {rows.map(([k, n]) => <div key={k} className="flex justify-between gap-3 text-sm py-0.5"><span className="text-slate-800">{k}</span><b>{bn(n)}</b></div>)}
  </div>
) : null);

/** Admin: how the photo disease check of the app is used (api/_photodx.js). */
export default function PhotoDxCard({ adminKey }) {
  const [d, setD] = useState(null);
  const [state, setState] = useState('load');
  const load = useCallback(async () => { setState('load'); const r = await fetchPhotoDx(adminKey); if (r) setD(r); setState(r ? 'ok' : 'fail'); }, [adminKey]);
  useEffect(() => { load(); }, [load]);
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-black text-slate-900"><Camera className="w-5 h-5 text-emerald-700" /> ছবি, ভিডিও ও বিবরণ দিয়ে রোগ দেখা</div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 cursor-pointer">{state === 'load' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} রিফ্রেশ</button>
      </div>
      {state === 'fail' && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">হিসাব আনা যায়নি, আবার রিফ্রেশ করুন।</div>}
      {d && (
        <>
          {!d.cf && !d.gemini && <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">এআই এখনো যুক্ত হয়নি, অ্যাপে এই ঘর দেখা যাবে না।</div>}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[['আজ (সীমা ' + bn(d.cap) + ')', d.today], ['৩০ দিনে', d.month], ['ভিডিওসহ (৩০ দিন)', d.vids], ['বিবরণসহ (৩০ দিন)', d.notes], ['ভেটের সাথে মিলেছে', d.ok], ['মেলেনি', d.no]].map(([l, n]) => (
              <div key={l} className="rounded-xl bg-white border border-slate-200 p-3"><p className="text-xs font-bold text-slate-500">{l}</p><p className="text-xl font-black text-slate-900">{bn(n)}</p></div>
            ))}
          </div>
          <div className="grid sm:grid-cols-3 gap-2">
            <List title="কোন রোগ বেশি (৩০ দিন, ধারণা)" rows={d.top} />
            <List title="কোন জেলা থেকে" rows={d.dts} />
            <List title="কোন এআই দেখেছে" rows={d.models} />
          </div>
        </>
      )}
    </section>
  );
}
