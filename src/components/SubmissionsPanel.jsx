import React, { useState } from 'react';
import { Trash2, RefreshCw, Loader2, AlertTriangle, Inbox, Pencil, Check } from 'lucide-react';
import { READY_SUBMIT_FIELDS } from './RateSubmitModal';
import NumInput from './NumInput';
import { ZONE_BY_ID, rateForRegion } from '../data/zones';

const LABEL = Object.fromEntries(READY_SUBMIT_FIELDS.map((f) => [f.key, f.bn]));
LABEL.sonaliSuper = 'সোনালী সুপার';
LABEL.broiler = 'ব্রয়লার';

const TAG = { doc: 'DOC', ready: 'রেডি/ডিম · মোকাম', report: 'রেডি/ডিম · জেলা', feed: 'ফিড' };
const FILTERS = [['all', 'সব'], ['ready', 'রেডি ও ডিম'], ['doc', 'DOC'], ['feed', 'ফিড']];
const groupOf = (kind) => (kind === 'report' ? 'ready' : kind);
const dhakaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
const btn = 'px-3 py-1.5 border rounded-xl text-xs font-black cursor-pointer flex items-center gap-1 disabled:opacity-60';

const when = (iso) => {
  try {
    return new Intl.DateTimeFormat('bn-BD', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dhaka' }).format(new Date(iso));
  } catch { return ''; }
};

/** A submitted value that is far from the current one is flagged so the admin looks twice. */
const far = (now, next) => Number(now) > 0 && Math.abs(Number(next) - Number(now)) / Number(now) > 0.25;

/** One rate somebody sent: the numbers, a "ঠিক করুন" form and a delete button. */
function Row({ row: { sub, item, title, changes }, onDelete, onEdit }) {
  const [edit, setEdit] = useState(null); // { field: text } while correcting
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const ok = await onEdit(sub, Object.fromEntries(Object.entries(edit).filter(([, v]) => String(v).trim() !== '').map(([k, v]) => [k, Number(v)])));
    setBusy(false);
    if (ok) setEdit(null);
  };
  return (
    <div className="border border-slate-200 rounded-2xl p-3.5 bg-white space-y-2.5">
      <div>
        <div className="font-black text-slate-900 text-sm">
          <span className={`mr-1.5 px-2 py-0.5 rounded-full text-[10px] font-black ${groupOf(sub.kind) === 'ready' ? 'bg-emerald-100 text-emerald-800' : sub.kind === 'feed' ? 'bg-sky-100 text-sky-800' : 'bg-amber-100 text-amber-800'}`}>{TAG[sub.kind] || 'DOC'}</span>
          {title}
          {item === null && <span className="ml-1.5 text-[11px] text-red-600 font-bold">(সাইটে আর নেই)</span>}
        </div>
        <div className="text-[11px] text-slate-500 mt-0.5">
          {sub.name}{sub.phone ? ` · 📞 ${sub.phone}` : ''} · {when(sub.createdAt)}{sub.ed ? ' · সংশোধিত' : ''}{sub.rateDate !== dhakaToday() ? ' · আগের দিনের, এখন আর দেখাচ্ছে না' : ''}
        </div>
        {sub.note && <div className="text-[11px] text-slate-600 mt-0.5">💬 {sub.note}</div>}
      </div>
      {edit ? (
        <div className="grid grid-cols-2 gap-2">
          {changes.map((c) => (
            <label key={c.key} className="block text-[11px] font-bold text-slate-700">
              {c.label}
              <NumInput value={edit[c.key]} onChange={(e) => setEdit((p) => ({ ...p, [c.key]: e.target.value }))} className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-xl text-sm font-bold bg-white" />
            </label>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {changes.map((c) => (
            <span key={c.key} className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${c.was !== null && far(c.was, c.next) ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
              {c.was !== null && far(c.was, c.next) && <AlertTriangle className="inline w-3 h-3 mr-0.5 -mt-0.5" />}
              {c.label}: {c.was ? `${c.was} → ` : ''}<b>{c.next}</b>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        {edit ? (
          <>
            <button onClick={save} disabled={busy} className={`${btn} bg-emerald-600 border-emerald-600 text-white`}>{busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} সেভ করুন</button>
            <button onClick={() => setEdit(null)} disabled={busy} className={`${btn} bg-white border-slate-300 text-slate-700`}>বাতিল</button>
          </>
        ) : (
          <>
            <button onClick={() => setEdit(Object.fromEntries(changes.map((c) => [c.key, String(c.next)])))} className={`${btn} bg-emerald-50 border-emerald-200 text-emerald-800`}><Pencil className="w-3.5 h-3.5" /> ঠিক করুন</button>
            <button onClick={() => onDelete(sub)} className={`${btn} bg-red-50 border-red-200 text-red-700`}><Trash2 className="w-3.5 h-3.5" /> মুছুন</button>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Every rate visitors sent: chicks (DOC), ready birds and eggs (per mokam and per district) and feed. They are already
 * live on the site and in the app, no approval needed; the admin can correct or delete a wrong or spam one.
 */
export default function SubmissionsPanel({ subs, loading, error, readyRates, rates, onReload, onDelete, onEdit }) {
  const [flt, setFlt] = useState('all');
  const rows = subs.filter((s) => flt === 'all' || groupOf(s.kind) === flt).map((sub) => {
    if (sub.kind === 'ready' || sub.kind === 'report') {
      const item = sub.kind === 'report' ? undefined : readyRates.find((r) => r.id === sub.targetId) || null;
      const changes = Object.entries(sub.values || {}).map(([key, next]) => ({ key, label: LABEL[key] || key, was: item ? Number(item[key]) : null, next: Number(next) }));
      return { sub, item, title: sub.kind === 'report' ? `${sub.district} জেলা` : item ? (item.regionBn || item.regionEn) : sub.targetLabel, changes };
    }
    if (sub.kind === 'feed') return { sub, title: sub.targetLabel, changes: [{ key: 'rate', label: 'বস্তার দাম', was: null, next: Number(sub.values?.rate) }] };
    const item = rates.find((r) => r.id === sub.targetId) || null;
    const zone = ZONE_BY_ID[sub.zoneId];
    const was = item ? Number(rateForRegion(item, zone ? zone.id : 'all')) : null;
    return {
      sub, item,
      title: item ? `${item.company} — ${item.breed}` : sub.targetLabel,
      changes: [{ key: 'rate', label: zone ? `${zone.bn} জোনের রেট` : 'সারা দেশের রেট', was, next: Number(sub.values?.rate) }]
    };
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-black text-slate-900 text-base flex items-center gap-1.5"><Inbox className="w-4 h-4 text-emerald-700" /> ইউজারদের দেওয়া রেট</h3>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-bold">{subs.length}টি</span>
        </div>
        <button onClick={onReload} disabled={loading} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} রিফ্রেশ
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map(([k, l]) => (
          <button key={k} onClick={() => setFlt(k)} aria-pressed={flt === k} className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${flt === k ? 'bg-emerald-700 border-emerald-700 text-white' : 'bg-white border-slate-300 text-slate-700'}`}>
            {l} {k === 'all' ? subs.length : subs.filter((s) => groupOf(s.kind) === k).length}
          </button>
        ))}
      </div>

      {error && <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded-xl p-2.5">{error}</div>}

      {!loading && !error && rows.length === 0 ? (
        <div className="text-center text-sm text-slate-500 border-2 border-dashed border-slate-200 rounded-2xl p-8">এখানে কোনো রেট নেই।</div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => <Row key={row.sub.id} row={row} onDelete={onDelete} onEdit={onEdit} />)}
        </div>
      )}
    </div>
  );
}
