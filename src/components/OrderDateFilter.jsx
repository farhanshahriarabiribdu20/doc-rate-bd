import React from 'react';

const bn = (n) => Number(n || 0).toLocaleString('bn-BD');
export const dhakaDay = (t) => new Date(t + 6 * 3600000).toISOString().slice(0, 10);
const plus = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86400e3).toISOString().slice(0, 10);
const name = (d, now) => {
  const near = { [now]: 'আজ', [plus(now, 1)]: 'আগামীকাল', [plus(now, -1)]: 'গতকাল' }[d];
  const s = new Date(`${d}T12:00:00+06:00`).toLocaleDateString('bn-BD', { day: 'numeric', month: 'long', ...(d.slice(0, 4) !== now.slice(0, 4) ? { year: 'numeric' } : near ? {} : { weekday: 'long' }), timeZone: 'Asia/Dhaka' }); // short enough for a small phone
  return near ? `${near}, ${s}` : s;
};
/** Which day of an order counts: 'day' = the day the chicks are wanted, 't' = the day it was sent. */
export const dayOf = (o, by) => (by === 'day' ? o.day : dhakaDay(o.t));
/** Orders of the chosen date `v.d`: '' all, 'week' = 7 days (coming ones for delivery, past ones for orders), 'YYYY-MM-DD'. */
export const byDate = (items, v) => {
  if (!v.d) return items;
  const now = dhakaDay(Date.now());
  const [a, b] = v.d !== 'week' ? [v.d, v.d] : v.by === 'day' ? [now, plus(now, 6)] : [plus(now, -6), now];
  return items.filter((o) => { const d = dayOf(o, v.by); return d >= a && d <= b; });
};

/** Date filter of the admin's order lists: only days that have orders, with their number. `delivery` = orders carry a wanted day. */
export default function OrderDateFilter({ items, v, set, delivery }) {
  const now = dhakaDay(Date.now());
  const count = {};
  items.forEach((o) => { const d = dayOf(o, v.by); count[d] = (count[d] || 0) + 1; });
  if (v.d && v.d !== 'week') count[v.d] ||= 0; // the chosen day stays in the list after its last order is gone
  const all = Object.keys(count).sort();
  const coming = all.filter((d) => d >= now);
  const past = all.filter((d) => d < now).reverse();
  const opt = (d) => <option key={d} value={d}>{name(d, now)} ({bn(count[d])}টি)</option>;
  const box = 'w-full min-h-11 rounded-xl border bg-white px-3 py-2 text-base font-bold text-slate-900';
  return (
    <div className="space-y-2">
      {delivery && (
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">{[['day', 'ডেলিভারির তারিখ'], ['t', 'অর্ডারের তারিখ']].map(([k, t]) => (
          <button key={k} type="button" aria-pressed={v.by === k} onClick={() => v.by !== k && set({ by: k, d: '' })} className={`min-h-10 rounded-lg text-xs font-black cursor-pointer ${v.by === k ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'}`}>{t}</button>
        ))}</div>
      )}
      <select aria-label="তারিখ বাছুন" value={v.d} onChange={(e) => set({ ...v, d: e.target.value })} className={`${box} ${v.d ? 'border-emerald-600' : 'border-slate-300'}`}>
        <option value="">সব তারিখ ({bn(items.length)}টি)</option>
        <option value="week">{v.by === 'day' ? 'আজ থেকে ৭ দিন' : 'শেষ ৭ দিন'} ({bn(byDate(items, { by: v.by, d: 'week' }).length)}টি)</option>
        {coming.length > 0 && past.length > 0 ? <><optgroup label={v.by === 'day' ? 'আজ ও সামনে' : 'আজ'}>{coming.map(opt)}</optgroup><optgroup label="আগের দিন">{past.map(opt)}</optgroup></> : [...coming, ...past].map(opt)}
      </select>
    </div>
  );
}
