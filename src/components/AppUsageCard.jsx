import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw, Loader2, Smartphone } from 'lucide-react';
import { fetchAppUsage } from '../services/api';

const bnNum = (n) => new Intl.NumberFormat('bn-BD').format(Math.round(Number(n) || 0));
const EVERY_MS = 30 * 1000;

/** Admin: how many people are using the farmer app. Refreshes by itself while this tab is open. */
export default function AppUsageCard({ adminKey }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetchAppUsage(adminKey);
    if (r) setData(r); // on failure the last numbers stay, with a warning
    setFailed(!r);
    setLoading(false);
  }, [adminKey]);

  useEffect(() => {
    load();
    const t = setInterval(() => { if (document.visibilityState === 'visible') load(); }, EVERY_MS);
    return () => clearInterval(t);
  }, [load]);

  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-black text-slate-900"><Smartphone className="w-5 h-5 text-emerald-700" /> অ্যাপ ব্যবহার</div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} রিফ্রেশ
        </button>
      </div>

      {failed && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">অ্যাপের হিসাব আনা যায়নি{data ? '। নিচের সংখ্যা আগের' : ''}। একটু পরে আবার চেষ্টা হবে।</div>}

      {data && (
        <>
          <div className="rounded-xl bg-white border border-emerald-200 p-4 text-center">
            <span className="flex items-center justify-center gap-2 text-xs font-bold text-slate-600"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" /> এই মুহূর্তে অ্যাপ ব্যবহার করছেন</span>
            <span className="block text-4xl font-black text-emerald-700 mt-1" data-testid="app-now">{bnNum(data.now)} জন</span>
            <span className="block text-[11px] text-slate-500 mt-1">ইনস্টল করা অ্যাপে {bnNum(data.nowApk)} · ব্রাউজারে (/app) {bnNum(data.nowWeb)}</span>
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {[['আজ', data.today], ['গত ৭ দিন', data.week], ['গত ৩০ দিন', data.month]].map(([l, v]) => (
              <div key={l} className="rounded-xl border border-slate-200 bg-white p-2.5 text-center"><span className="block text-[11px] font-bold text-slate-500">{l}</span><span className="block text-xl font-black text-slate-900">{bnNum(v)}</span></div>
            ))}
          </div>
        </>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500">
        "এই মুহূর্তে" মানে গত ৫ মিনিটে যাঁদের অ্যাপ খোলা ছিল। সংখ্যাগুলো ফোন বা ব্রাউজার হিসেবে গোনা; একজন দুটোয় চালালে দুই ধরা হবে। পুরোনো অ্যাপ নতুন ভার্সনে আপডেট না করলে গোনায় আসবে না। নাম, ফোন নম্বর বা IP রাখা হয় না। ৩০ সেকেন্ড পরপর নিজে আপডেট হয়।
        {data?.mode === 'memory' ? ' এখন সংখ্যা আনুমানিক: Supabase চালু না থাকায় সার্ভার রিস্টার্ট হলে হিসাব মুছে যায়।' : ''}
      </p>
    </section>
  );
}
