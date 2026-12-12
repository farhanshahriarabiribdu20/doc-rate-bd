import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Users, ChevronDown, ChevronUp } from 'lucide-react';
import { fetchRateFeed } from '../services/api';
import { fetchReports } from '../services/reports';
import { ZONE_BY_ID } from '../data/zones';
import { READY_SUBMIT_FIELDS } from './RateSubmitModal';
import { bnNum } from '../utils/contributor';
import { getMyDistrict } from '../utils/myDistrict';

const FIELD_BN = { broiler: 'ব্রয়লার', colorBird: 'কালার বার্ড', sonali: 'সোনালী', eggBrown: 'লাল ডিম', eggWhite: 'সাদা ডিম' };
READY_SUBMIT_FIELDS.forEach((f) => { FIELD_BN[f.key] = f.bn; });
const isEgg = (k) => /^egg/.test(k);
const fmt = (n) => bnNum(Math.round(Number(n) * 100) / 100);

const ago = (t) => {
  const m = Math.max(1, Math.round((Date.now() - t) / 60000));
  if (m < 60) return `${bnNum(m)} মিনিট আগে`;
  return `${bnNum(Math.round(m / 60))} ঘণ্টা আগে`;
};

const SHOW_FIRST = 6;

/** Right under the banner: the rates visitors have just sent (DOC / ready-bird mokam rates and district reports), newest first. */
export default function UserRatesPanel({ kind = 'ready' }) {
  const [feed, setFeed] = useState(null);
  const [reports, setReports] = useState(null);
  const [all, setAll] = useState(false);

  const load = useCallback((fresh = false) => {
    fetchRateFeed(fresh === true).then(setFeed);
    fetchReports().then(setReports);
  }, []);
  useEffect(() => {
    load();
    const timer = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 90000);
    const onSent = () => load(true); // a rate was just sent from this browser: skip the CDN copy
    window.addEventListener('fn-reports-changed', onSent);
    return () => { clearInterval(timer); window.removeEventListener('fn-reports-changed', onSent); };
  }, [load]);

  const rows = useMemo(() => {
    const out = [];
    (feed || []).filter((e) => (kind === 'doc' ? e.kind === 'doc' : e.kind === 'ready')).forEach((e) => {
      const fields = e.kind === 'doc'
        ? [{ k: 'rate', bn: 'রেট', v: e.values?.rate, unit: '' }]
        : Object.entries(e.values || {}).map(([k, v]) => ({ k, bn: FIELD_BN[k] || k, v, unit: isEgg(k) ? '/পিস' : '/কেজি' }));
      const zone = e.zoneId && ZONE_BY_ID[e.zoneId] ? ` · ${ZONE_BY_ID[e.zoneId].bn}` : '';
      out.push({ id: `s${e.t}${e.label}`, t: e.t, icon: e.kind === 'doc' ? '🐣' : '🍗', title: `${e.label || (e.kind === 'doc' ? 'বাচ্চার রেট' : 'রেডি রেট')}${zone}`, name: e.name, fields });
    });
    Object.entries(kind === 'doc' ? {} : reports || {}).forEach(([district, list]) => (list || []).forEach((r) => {
      out.push({
        id: `r${district}${r.t}`, t: r.t, icon: '📍', title: `${district} জেলা`, name: r.n ? String(r.n).split(' ')[0] : '',
        fields: Object.entries(r.f || {}).map(([k, v]) => ({ k, bn: FIELD_BN[k] || k, v, unit: isEgg(k) ? '/পিস' : '/কেজি' }))
      });
    }));
    const mine = getMyDistrict();
    const isMine = (r) => !!mine && r.title === `${mine} জেলা`; // the visitor's own district first
    return out.filter((r) => r.fields.length).sort((a, b) => (isMine(b) - isMine(a)) || (b.t - a.t)).slice(0, 40);
  }, [feed, reports, kind]);

  const shown = all ? rows : rows.slice(0, SHOW_FIRST);
  const loading = feed === null && reports === null;

  return (
    <section aria-labelledby="ur-title" className="bg-white border border-emerald-200 rounded-3xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0"><Users className="w-5 h-5" /></div>
        <div className="min-w-0">
          <h2 id="ur-title" className="font-black text-slate-900 text-base sm:text-lg leading-tight">ইউজারদের দেওয়া রেট</h2>
          <p className="text-[11px] sm:text-xs text-slate-500">{kind === 'doc' ? 'আজ যাঁরা বাচ্চার রেট পাঠিয়েছেন, সবচেয়ে নতুনটি আগে' : 'আজ যাঁরা রেডি মুরগি ও ডিমের রেট পাঠিয়েছেন, সবচেয়ে নতুনটি আগে'}</p>
        </div>
        {rows.length > 0 && <span className="ml-auto text-[11px] font-black px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 shrink-0">{bnNum(rows.length)}টি</span>}
      </div>

      {loading ? (
        <p className="mt-3 text-sm text-slate-500 text-center py-4">লোড হচ্ছে…</p>
      ) : rows.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600 bg-slate-50 border border-dashed border-slate-300 rounded-2xl p-4 text-center">আজ এখনও কেউ রেট দেননি। উপরের বাটন থেকে প্রথম রেটটি আপনি দিন, এখানে সবার আগে আপনার রেট দেখা যাবে।</p>
      ) : (
        <>
          <ul className="mt-3 grid grid-cols-1 lg:grid-cols-2 gap-2">
            {shown.map((r) => (
              <li key={r.id} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-black text-slate-900 text-sm leading-snug break-words">{r.icon} {r.title}</p>
                  <span className="text-[10px] font-bold text-slate-500 shrink-0 pt-0.5">{ago(r.t)}</span>
                </div>
                <p className="text-[11px] text-slate-500">{r.name ? `${r.name} জানিয়েছেন` : 'একজন ভিজিটর জানিয়েছেন'}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {r.fields.map((f) => (
                    <span key={f.k} className="text-xs font-bold px-2 py-1 rounded-lg bg-white border border-emerald-200 text-slate-700">
                      {f.bn} <span className="font-black text-emerald-800">৳{fmt(f.v)}</span><span className="text-[10px] text-slate-500">{f.unit}</span>
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
          {rows.length > SHOW_FIRST && (
            <button onClick={() => setAll((v) => !v)} className="mt-3 w-full flex items-center justify-center gap-1 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-black text-sm cursor-pointer">
              {all ? <>কম দেখুন <ChevronUp className="w-4 h-4" /></> : <>আরও {bnNum(rows.length - SHOW_FIRST)}টি দেখুন <ChevronDown className="w-4 h-4" /></>}
            </button>
          )}
        </>
      )}
      <p className="mt-2 text-[10px] text-slate-400 text-center">এগুলো ভিজিটরদের পাঠানো রেট, সরকারি/কোম্পানির রেট নয়। মিলিয়ে নিয়ে সিদ্ধান্ত নিন।</p>
    </section>
  );
}
