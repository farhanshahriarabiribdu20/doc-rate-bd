import React, { useEffect, useState } from 'react';
import { BellRing, Loader2, Send } from 'lucide-react';
import { fetchNewsAdmin, fetchPushCount, newsAdmin, pushSend } from '../services/api';

const KINDS = [['note', '📢 নিজের ঘোষণা'], ['ready', '🐔 রেডি মুরগির রেট'], ['doc', '🐥 বাচ্চার (DOC) রেট']];
const KIND = { doc: '🐥 DOC রেট', ready: '🐔 রেডি রেট', book: '📚 বই', feed: '🌾 ফিড', note: '📢 ঘোষণা' };
const input = 'w-full px-3 py-2.5 border border-slate-300 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500';
const bn = (n) => Number(n || 0).toLocaleString('bn-BD');
const when = (t) => new Date(t).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** Admin section "নোটিফিকেশন পাঠান": send one now (own announcement, ready rate or chick rate), the automatic switch, and the last ones sent. */
export default function NotifyAdminPanel({ adminKey, showToast }) {
  const [st, setSt] = useState(null); // { auto, items }
  const [subs, setSubs] = useState(null); // { total, doc, ready }: browsers with notifications on
  const [kind, setKind] = useState('note');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null); // { ok, t }: the result right under the button (the panel's own message bar is at the top, out of sight)
  const load = () => fetchNewsAdmin(adminKey).then(setSt);
  useEffect(() => { load(); fetchPushCount(adminKey).then(setSubs); }, [adminKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async () => {
    if (kind === 'note' && !title.trim()) { setDone({ t: 'শিরোনাম লিখুন' }); return; }
    if (!window.confirm(kind === 'note' ? 'এই ঘোষণা সবার ফোনে যাবে। পাঠাবেন?' : `এখনই ${kind === 'doc' ? 'বাচ্চার (DOC)' : 'রেডি মুরগির'} রেটের নোটিফিকেশন পাঠাবেন?`)) return;
    setBusy(true); setDone(null);
    const r = kind === 'note' ? await newsAdmin(adminKey, { action: 'send', title, body: text }) : await pushSend(adminKey, { kind, body: text.trim() });
    setBusy(false);
    if (!r.ok) { setDone({ t: r.error || 'পাঠানো যায়নি' }); return; }
    setDone({ ok: true, t: `✅ পাঠানো হয়েছে (অ্যাপে + ওয়েবে ${bn(r.sent)} জন)` });
    setTitle(''); setText(''); load();
  };
  const toggle = async (on) => {
    setBusy(true);
    const r = await newsAdmin(adminKey, { action: 'auto', on });
    setBusy(false);
    if (r.ok) setSt((s) => ({ ...s, auto: !!r.auto })); else showToast(r.error || 'বদলানো যায়নি', 'error');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 font-black text-slate-900"><BellRing className="w-5 h-5 text-emerald-700" /> নোটিফিকেশন পাঠান</div>

      <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 space-y-3">
        <div>
          <label htmlFor="ntKind" className="block text-xs font-bold text-slate-700 mb-1">কীসের নোটিফিকেশন</label>
          <select id="ntKind" className={input} value={kind} onChange={(e) => setKind(e.target.value)}>
            {KINDS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}
          </select>
        </div>
        {kind === 'note' && (
          <div>
            <label htmlFor="ntTitle" className="block text-xs font-bold text-slate-700 mb-1">শিরোনাম *</label>
            <input id="ntTitle" className={input} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} placeholder="যেমন: আজ বাজারে ডিমের দাম বেড়েছে" />
          </div>
        )}
        <div>
          <label htmlFor="ntText" className="block text-xs font-bold text-slate-700 mb-1">লেখা <span className="font-normal text-slate-500">(না দিলেও চলবে)</span></label>
          <textarea id="ntText" rows={3} className={input} value={text} maxLength={160} onChange={(e) => setText(e.target.value)} placeholder={kind === 'note' ? 'ছোট করে বিস্তারিত' : kind === 'doc' ? 'যেমন: আজ ব্রয়লার বাচ্চা ৳২৬' : 'যেমন: আজ ব্রয়লার ৳১৬৫ কেজি'} />
        </div>
        <button type="button" disabled={busy} onClick={send} className="w-full sm:w-auto h-12 px-6 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-black text-sm cursor-pointer">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />} এখনই পাঠান
        </button>
        {done && <p role="status" className={`text-sm font-bold ${done.ok ? 'text-emerald-700' : 'text-red-700'}`}>{done.t}</p>}
        {subs && <p className="text-[11px] text-slate-500">ওয়েবসাইটে নোটিফিকেশন চালু আছে {bn(subs.total)} জনের। অ্যাপের ফোনগুলো এই হিসাবের বাইরে।</p>}
      </div>

      <label className="flex items-start gap-2.5 p-4 rounded-2xl border border-slate-200 text-sm font-bold text-slate-800 cursor-pointer">
        <input type="checkbox" disabled={busy || !st} checked={st?.auto !== false} onChange={(e) => toggle(e.target.checked)} className="mt-1 w-4 h-4 accent-emerald-600" />
        <span>নতুন কিছু এলে নিজে থেকে নোটিফিকেশন যাবে
          <span className="block text-xs font-normal text-slate-500">বাচ্চার রেট দিলে শুধু বাচ্চার, রেডি মুরগির রেট দিলে শুধু রেডি মুরগির। একই ধরনেরটা দিনে সর্বোচ্চ ২ বার যায়। রাত ১১টা থেকে সকাল ৭টার মধ্যে দিলে সকালে যায়।</span></span>
      </label>

      {st?.items?.length > 0 && (
        <div className="p-4 rounded-2xl border border-slate-200">
          <h3 className="text-sm font-black text-slate-800 mb-2">আগে যা পাঠানো হয়েছে</h3>
          <ul className="text-xs text-slate-700 divide-y divide-slate-100">
            {st.items.slice(0, 8).map((i) => <li key={i.id + i.t} className="py-2"><b>{i.title}</b>{i.body ? ` · ${i.body}` : ''}<span className="block text-slate-500">{KIND[i.k] || 'নতুন খবর'} · {when(i.t)}</span></li>)}
          </ul>
        </div>
      )}
    </div>
  );
}
