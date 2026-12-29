import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, Loader2, PlaySquare, Plus } from 'lucide-react';
import { videosAdmin } from '../services/api';

const TOPICS = [['chick', 'বাচ্চা ও ব্রুডিং'], ['grow', 'খাবার ও ওজন'], ['dis', 'রোগ ও মৃত্যু'], ['winter', 'শীতের যত্ন'], ['market', 'বাজার ও দাম'], ['farm', 'খামার পরিচালনা']];
const input = 'w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500';

/** Admin section "ভিডিও": topic of each video, hide / show, add one by its link. New uploads come by themselves (api/_videos.js). */
export default function VideosAdminPanel({ adminKey, showToast }) {
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [askTitle, setAskTitle] = useState(false);
  const load = () => { setFailed(false); videosAdmin(adminKey).then((r) => (r.ok && r.videos ? setList(r.videos) : setFailed(true))); };
  useEffect(load, [adminKey]); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (key, body, msg) => {
    setBusy(key);
    const r = await videosAdmin(adminKey, body);
    setBusy('');
    if (r.videos) setList(r.videos);
    if (r.ok) showToast(msg); else showToast(r.error || 'সেভ হয়নি', 'error');
    return r;
  };
  const add = async () => {
    const r = await act('add', { action: 'add', url: url.trim(), title: title.trim() }, '✅ ভিডিও যোগ হয়েছে, ১০-১৫ মিনিটে অ্যাপে দেখাবে');
    if (r.ok) { setUrl(''); setTitle(''); setAskTitle(false); } else if (r.code === 'TITLE') setAskTitle(true);
  };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 space-y-2">
        <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><Plus className="w-4 h-4 text-emerald-700" /> ভিডিও যোগ করুন</h3>
        <input className={input} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="YouTube ভিডিওর লিংক" aria-label="YouTube ভিডিওর লিংক" />
        {askTitle && <input className={input} value={title} maxLength={160} onChange={(e) => setTitle(e.target.value)} placeholder="ভিডিওর শিরোনাম" aria-label="ভিডিওর শিরোনাম" />}
        <button type="button" disabled={!url.trim() || !!busy} onClick={add} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs cursor-pointer">{busy === 'add' && <Loader2 className="w-3.5 h-3.5 animate-spin" />} যোগ করুন</button>
      </div>
      {failed && <p className="text-xs font-bold text-rose-700">তালিকা আনা যায়নি। <button type="button" onClick={load} className="underline cursor-pointer">আবার আনুন</button></p>}
      {!list && !failed && <Loader2 className="w-5 h-5 animate-spin text-emerald-600" />}
      {list && <h3 className="flex items-center gap-2 text-sm font-black text-slate-800"><PlaySquare className="w-4 h-4 text-rose-600" /> অ্যাপের ভিডিও ({list.filter((v) => !v.h).length.toLocaleString('bn-BD')}টি)</h3>}
      {(list || []).map((v) => (
        <div key={v.i} className={`rounded-2xl border border-slate-200 bg-white p-3 space-y-2 ${v.h ? 'opacity-60' : ''}`}>
          <p className="text-sm font-bold text-slate-800 break-words">{v.t}</p>
          <div className="flex items-center gap-2">
            <select value={v.c} disabled={!!busy} onChange={(e) => act(v.i, { action: 'set', id: v.i, c: e.target.value }, '✅ বিষয় বদলানো হয়েছে')} aria-label="বিষয়" className={`${input} flex-1`}>{TOPICS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
            <button type="button" disabled={!!busy} onClick={() => act(v.i, { action: 'set', id: v.i, h: !v.h }, v.h ? '✅ আবার দেখানো হবে' : '✅ লুকানো হয়েছে')} className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 disabled:opacity-50 font-black text-xs cursor-pointer whitespace-nowrap">{busy === v.i ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : v.h ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}{v.h ? 'দেখান' : 'লুকান'}</button>
          </div>
        </div>
      ))}
    </div>
  );
}
