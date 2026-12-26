import React, { useEffect, useState } from 'react';
import { Smartphone, Trash2 } from 'lucide-react';
import { appAdminGmail } from '../services/api';

/** Website admin settings: which Gmail accounts see the admin panel in the app (api/_adminGoogle.js). */
export default function AppAdminGmail({ adminKey, showToast }) {
  const [list, setList] = useState(null);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = async (payload) => {
    setBusy(true); setErr('');
    const r = await appAdminGmail(adminKey, payload);
    setBusy(false);
    if (r.ok) setList(r.list); else setErr(r.error);
    return r.ok;
  };
  useEffect(() => { appAdminGmail(adminKey, { do: 'list' }).then((r) => { if (r.ok) setList(r.list); else setErr(r.error); }); }, [adminKey]);
  const add = async (e) => {
    e.preventDefault();
    if (!window.confirm(`${email.trim()} দিয়ে অ্যাপে লগইন করলে পুরো অ্যাডমিন প্যানেল খোলা যাবে। যোগ করব?`)) return;
    if (await run({ do: 'add', email })) { setEmail(''); showToast('✅ যোগ হয়েছে। অ্যাপে ওই জিমেইলের প্রোফাইলে অ্যাডমিন প্যানেল দেখা যাবে।'); }
  };
  return (
    <div className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3">
      <div className="flex items-center gap-2 font-black text-slate-900 text-sm"><Smartphone className="w-4 h-4 text-emerald-700" /> অ্যাপের অ্যাডমিন জিমেইল</div>
      {list?.map((x) => (
        <div key={x.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 text-xs font-bold text-emerald-900">
          <span className="truncate">{x.hint}</span>
          <button type="button" disabled={busy} onClick={() => { if (window.confirm(`${x.hint} থেকে অ্যাডমিন অনুমতি সরাব?`)) run({ do: 'del', id: x.id }); }} aria-label="সরান" className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
        </div>
      ))}
      <form onSubmit={add} className="flex gap-2">
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="আপনার জিমেইল" className="flex-1 min-w-0 px-3 py-2 border rounded-xl text-sm" />
        <button disabled={busy} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-black text-xs rounded-xl cursor-pointer">যোগ করুন</button>
      </form>
      {err && <p className="text-xs text-red-600 font-bold">{err}</p>}
    </div>
  );
}
