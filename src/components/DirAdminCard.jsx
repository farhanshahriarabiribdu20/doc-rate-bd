import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Store, RefreshCw, Loader2, BadgeCheck, Trash2, Plus } from 'lucide-react';
import { fetchDirAdmin, dirAdminAction } from '../services/api';
import { DISTRICT_GROUPS } from '../data/districts';

const bn = (n) => Number(n).toLocaleString('bn-BD');
const TYPE = { dealer: 'ডিলার', paikar: 'পাইকার' };

/** Admin: the app's dealer / paikar list. Profiles appear here only when the owner of the profile ticked "show me in the list";
 *  the admin can mark one "✔ যাচাইকৃত", remove it (it cannot list itself again until unblocked) or add a row by hand. */
export default function DirAdminCard({ adminKey }) {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState('');
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('dealer'); // dealers and paikars are never mixed
  const [dist, setDist] = useState(''); // '' = every district, one heading each
  const [form, setForm] = useState({ n: '', t: 'dealer', d: '', p: '', k: false });
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const r = await fetchDirAdmin(adminKey);
    if (r) setData(r);
    setFailed(!r);
    setLoading(false);
  }, [adminKey]);
  useEffect(() => { load(); }, [load]);

  const act = async (id, payload) => {
    setBusy(id); setMsg('');
    const r = await dirAdminAction(adminKey, payload);
    if (r.ok) await load(); else setMsg(r.error || 'হয়নি, আবার চেষ্টা করুন।');
    setBusy('');
  };
  const add = async () => {
    setBusy('add');
    const r = await dirAdminAction(adminKey, { action: 'add', ...form });
    if (r.ok) { setForm({ n: '', t: form.t, d: form.d, p: '' }); setMsg(''); await load(); } else setMsg(r.error || 'হয়নি, আবার চেষ্টা করুন।');
    setBusy('');
  };

  // what the search finds, of both kinds; the numbers on the buttons and in the district list are counted from it
  const found = useMemo(() => {
    const k = q.trim().toLowerCase().replace(/[০-৯]/g, (c) => '০১২৩৪৫৬৭৮৯'.indexOf(c));
    return (data?.items || []).filter((x) => !k || `${x.n} ${x.d} ${x.p} ${x.co || ''}`.toLowerCase().includes(k))
      .sort((a, b) => a.d.localeCompare(b.d, 'bn') || b.v - a.v || (b.u || 0) - (a.u || 0));
  }, [data, q]);
  const ofTab = found.filter((x) => x.t === tab);
  const perDist = new Map();
  for (const x of ofTab) perDist.set(x.d, [...(perDist.get(x.d) || []), x]);
  const groups = [...perDist].filter(([d]) => !dist || d === dist);
  const options = [...perDist].map(([d, l]) => [d, l.length]);
  if (dist && !perDist.has(dist)) options.push([dist, 0]); // the chosen district stays chosen when the other kind has nobody there

  return (
    <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-black text-slate-900"><Store className="w-5 h-5 text-emerald-700" /> ডিলার ও পাইকার তালিকা ({data?.items?.length ?? 0})</div>
        <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />} রিফ্রেশ
        </button>
      </div>
      {failed && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">তালিকা আনা যায়নি। আবার চেষ্টা করুন।</div>}
      {data && data.enabled === false && <p className="text-xs font-bold text-slate-600">তালিকা চালু নেই (শুধু Supabase স্টোরে চলে)।</p>}
      {data && data.enabled !== false && (<>
        <div className="rounded-xl bg-white border border-slate-200 p-2.5 space-y-2">
          <div className="text-xs font-black text-slate-700">হাতে যোগ করুন (সঙ্গে সঙ্গে ✔ যাচাইকৃত)</div>
          <div className="grid grid-cols-2 gap-2">
            <input value={form.n} onChange={(e) => setForm({ ...form, n: e.target.value })} placeholder="নাম" maxLength={40} className="px-2.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold" />
            <select value={form.t} onChange={(e) => setForm({ ...form, t: e.target.value })} className="px-2.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold">
              <option value="dealer">ডিলার</option><option value="paikar">পাইকার</option>
            </select>
            <select value={form.d} onChange={(e) => setForm({ ...form, d: e.target.value })} aria-label="জেলা" className="px-2.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold">
              <option value="">জেলা বাছুন</option>
              {DISTRICT_GROUPS.map((g) => <optgroup key={g.division} label={g.division}>{g.districts.map((d) => <option key={d} value={d}>{d}</option>)}</optgroup>)}
            </select>
            <input value={form.p} onChange={(e) => setForm({ ...form, p: e.target.value })} placeholder="01XXXXXXXXX" inputMode="numeric" maxLength={14} className="px-2.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold" />
          </div>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <input type="checkbox" checked={form.k} onChange={(e) => setForm({ ...form, k: e.target.checked })} /> ফাঁদ নম্বর (আপনার আলাদা সিম; তালিকা কপি করলে কে খুলেছে নিচে দেখা যাবে)
          </label>
          <button onClick={add} disabled={busy === 'add'} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-black cursor-pointer disabled:opacity-50">
            {busy === 'add' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />} যোগ করুন
          </button>
          {msg && <div className="text-xs font-bold text-red-700">{msg}</div>}
        </div>
        {Array.isArray(data.traps) && data.traps.length > 0 && (
          <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-900 space-y-1">
            <div className="font-black">🪤 ফাঁদ নম্বর যারা খুলেছে (সবচেয়ে নতুন আগে)</div>
            {data.traps.slice(0, 10).map((t, i) => <div key={i}>{t.n || 'নামহীন'} · {new Date(t.t).toLocaleString('bn-BD')} · {t.who}</div>)}
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(TYPE).map(([k, t]) => (
            <button key={k} type="button" onClick={() => setTab(k)} aria-pressed={tab === k} className={`py-2.5 rounded-xl border text-sm font-black cursor-pointer ${tab === k ? 'bg-emerald-700 border-emerald-700 text-white' : 'bg-white border-slate-300 text-slate-700'}`}>
              {t} ({bn(found.filter((x) => x.t === k && (!dist || x.d === dist)).length)})
            </button>
          ))}
        </div>
        <select value={dist} onChange={(e) => setDist(e.target.value)} aria-label="কোন জেলার তালিকা" className="w-full px-2.5 py-2.5 rounded-lg border border-slate-300 text-sm font-bold bg-white">
          <option value="">সব জেলা ({bn(ofTab.length)})</option>
          {options.map(([d, n]) => <option key={d} value={d}>{d} ({bn(n)})</option>)}
        </select>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="নাম, কোম্পানি বা নম্বর খুঁজুন" className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-sm font-semibold bg-white" />
        {groups.length === 0 ? <p className="text-xs font-bold text-slate-500">{dist ? `${dist} জেলায় ` : ''}কোনো {TYPE[tab]} {q.trim() ? 'পাওয়া যায়নি' : 'নেই'}।</p> : (
          <div className="space-y-4 max-h-[32rem] overflow-y-auto">
          {groups.map(([d, list]) => (
          <section key={d}>
          <h4 className="sticky top-0 z-[1] bg-emerald-50 py-1.5 text-sm font-black text-emerald-900">📍 {d} ({bn(list.length)})</h4>
          <ul className="space-y-2">
            {list.map((x) => (
              <li key={x.i} className="rounded-xl bg-white border border-slate-200 p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-black text-slate-900 truncate">{x.n} <span className="text-[11px] font-bold text-slate-500">· {x.a === 'm' ? 'হাতে' : 'প্রোফাইল'}</span></div>
                  <div className="text-xs font-semibold text-slate-600">📞 <a href={`tel:${x.p}`} className="underline">{x.p}</a>{x.co ? ` · 🏢 ${x.co}` : ''}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button onClick={() => act(x.i, { action: 'verify', id: x.i, v: x.v ? 0 : 1 })} disabled={busy === x.i} title={x.v ? 'যাচাই তুলে নিন' : 'যাচাইকৃত করুন'}
                    className={`p-2 rounded-lg border cursor-pointer ${x.v ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200'}`}><BadgeCheck className="w-4 h-4" /></button>
                  <button onClick={() => { if (window.confirm(`${x.n} কে তালিকা থেকে সরাবেন?`)) act(x.i, { action: 'remove', id: x.i }); }} disabled={busy === x.i} title="সরান"
                    className="p-2 rounded-lg border border-red-200 bg-white text-red-600 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </li>
            ))}
          </ul>
          </section>
          ))}
          </div>
        )}
        {data.blocked?.length > 0 && (
          <div className="text-xs font-semibold text-slate-600 space-y-1">
            <div className="font-black">সরানো হয়েছে ({data.blocked.length}), আবার যোগ হতে পারবে না:</div>
            {data.blocked.map((b) => (
              <div key={b.i} className="flex items-center justify-between gap-2 rounded-lg bg-white border border-slate-200 px-2 py-1.5">
                <span className="truncate">{b.n} · {TYPE[b.t]} · {b.d}</span>
                <button onClick={() => act(b.i, { action: 'unblock', id: b.i })} className="text-[11px] font-black text-emerald-700 cursor-pointer">ছাড়ুন</button>
              </div>
            ))}
          </div>
        )}
      </>)}
    </section>
  );
}
