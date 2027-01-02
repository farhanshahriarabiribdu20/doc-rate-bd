import React, { useState } from 'react';
import { ImagePlus, Loader2, Pill, Plus, Trash2 } from 'lucide-react';

const KINDS = { vit: 'ভিটামিন ও মিনারেল', liver: 'লিভার টনিক', kidney: 'কিডনি টনিক', gut: 'হজম ও প্রোবায়োটিক', elec: 'ইলেকট্রোলাইট', dis: 'জীবাণুনাশক', other: 'অন্যান্য' }; // = KIND_KEYS in api/_medshop.js, MEDK in app-src/medshop.js
const bn = (n) => Number(n || 0).toLocaleString('bn-BD');
const en = (v) => String(v).replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^0-9]/g, '');
const btn = 'flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-xl border border-slate-300 bg-white text-slate-700 disabled:opacity-50 font-black text-xs cursor-pointer whitespace-nowrap';
const box = 'w-full min-h-11 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-900';
const lab = 'block text-xs font-black text-slate-700';

/** A picture of at most 800 px, about 100 KB. */
async function small(file) {
  const u = URL.createObjectURL(file);
  try {
    const m = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
    const k = Math.min(1, 800 / Math.max(m.width, m.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(m.width * k)); c.height = Math.max(1, Math.round(m.height * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(m, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.82);
  } finally { URL.revokeObjectURL(u); }
}

/** The one list of medicines (api/_medshop.js `meds`): sold one by one in the app and used by the packages. */
export default function MedListEditor({ meds, setMeds, upload, usedIn, onRemove }) {
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState({});
  const [open, setOpen] = useState('');
  const edit = (id, patch) => setMeds((l) => l.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  const pick = async (d, file) => {
    if (!file) return;
    setBusy(d.id); setErr({});
    try { const r = await upload(await small(file), d.img); if (r.img) edit(d.id, { img: r.img }); else setErr({ [d.id]: r.error }); } catch { setErr({ [d.id]: 'ছবিটি পড়া যায়নি, অন্য ছবি দিন' }); }
    setBusy('');
  };
  const add = () => { const id = `d-${Date.now().toString(36)}`; setMeds((l) => [{ id, n: '', u: '', co: '', k: 'vit', w: '', p: '', img: '', off: 0 }, ...l]); setOpen(id); };
  const remove = (d) => { const u = usedIn(d.id); if (window.confirm(`${d.n || 'ওষুধটি'} বাদ দেবেন?${u.length ? ` ${bn(u.length)}টি প্যাকেজ থেকেও বাদ যাবে।` : ''}`)) onRemove(d.id); };
  return (
    <div className="space-y-3">
      <button type="button" className={`${btn} w-full`} onClick={add} disabled={meds.length >= 150}><Plus className="w-4 h-4" /> নতুন ওষুধ</button>
      {meds.map((d) => (
        <div key={d.id} className="rounded-2xl border border-slate-200 bg-white p-3">
          <button type="button" aria-expanded={open === d.id} onClick={() => setOpen(open === d.id ? '' : d.id)} className="w-full flex items-center gap-3 text-left cursor-pointer">
            <span className="w-14 h-14 shrink-0 rounded-xl border border-slate-200 bg-white flex items-center justify-center overflow-hidden">{d.img ? <img src={d.img} alt="" className="w-full h-full object-contain" /> : <Pill className="w-6 h-6 text-slate-400" />}</span>
            <span className="min-w-0 flex-1"><b className="block text-sm text-slate-900 break-words">{d.n || 'নতুন ওষুধ'} {d.u}</b><span className={`text-sm font-black ${d.off ? 'text-slate-500' : Number(d.p) ? 'text-emerald-700' : 'text-rose-700'}`}>{Number(d.p) ? `৳${bn(d.p)}` : 'দাম বসেনি'}{d.off ? ' · এখন নেই' : ''}</span></span>
          </button>
          {open === d.id && (
            <div className="space-y-2.5 mt-3">
              <label className={`${btn} ${busy ? 'opacity-50' : ''}`}>{busy === d.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />} {d.img ? 'ছবি বদলান' : 'ছবি দিন'}<input type="file" accept="image/*" className="sr-only" disabled={!!busy} onChange={(e) => { pick(d, e.target.files[0]); e.target.value = ''; }} /></label>
              {err[d.id] && <p role="alert" className="text-sm font-bold text-rose-700">{err[d.id]}</p>}
              <label className={lab}>ওষুধের নাম<input className={box} maxLength={50} value={d.n} onChange={(e) => edit(d.id, { n: e.target.value })} /></label>
              <div className="grid grid-cols-2 gap-2 items-end">
                <label className={lab}>মাপ<input className={box} maxLength={20} placeholder="১০০ গ্রাম" value={d.u} onChange={(e) => edit(d.id, { u: e.target.value })} /></label>
                <label className={lab}>১টার দাম ৳<input className={box} inputMode="numeric" maxLength={6} value={d.p} onChange={(e) => edit(d.id, { p: en(e.target.value) })} /></label>
                <label className={lab}>কোম্পানি<input className={box} maxLength={40} value={d.co} onChange={(e) => edit(d.id, { co: e.target.value })} /></label>
                <label className={lab}>ধরন<select className={box} value={d.k} onChange={(e) => edit(d.id, { k: e.target.value })}>{Object.entries(KINDS).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
              </div>
              <label className={lab}>কী কাজে লাগে<textarea className={box} rows={3} maxLength={200} value={d.w} onChange={(e) => edit(d.id, { w: e.target.value })} /></label>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" aria-pressed={!!d.off} className={`${btn} ${d.off ? '!bg-amber-100 !border-amber-400' : ''}`} onClick={() => edit(d.id, { off: d.off ? 0 : 1 })}>{d.off ? 'আবার আছে' : 'এখন নেই'}</button>
                <button type="button" className={btn} onClick={() => remove(d)}><Trash2 className="w-3.5 h-3.5" /> বাদ দিন</button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
