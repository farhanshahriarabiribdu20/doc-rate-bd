import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Loader2 } from 'lucide-react';
import { pushState, disablePush, savedKinds } from '../utils/push';

const KINDS = [['doc', '🐥 বাচ্চার রেট'], ['ready', '🐔 ব্রয়লারের রেট']];

/**
 * The invitation card to turn notifications on was removed (owner, 30 Nov 2026).
 * Browsers that had already turned them on keep this small line, so they can still turn them off.
 */
export default function PushPrompt() {
  const [kinds, setKinds] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!savedKinds()) return undefined; // never subscribed: nothing to show, nothing to ask the server
    let on = true;
    pushState().then((s) => { if (on && s.state === 'on') setKinds(s.kinds); });
    return () => { on = false; };
  }, []);

  if (!kinds) return null;
  const turnOff = async () => { setBusy(true); await disablePush(); setBusy(false); setKinds(null); };
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
      <span className="font-black text-emerald-800 flex items-center gap-1.5"><Bell className="w-4 h-4" /> নোটিফিকেশন চালু আছে</span>
      <span className="text-emerald-700 font-semibold">{KINDS.filter(([k]) => kinds.includes(k)).map(([, t]) => t).join(' • ')}</span>
      <button onClick={turnOff} disabled={busy} className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-slate-600 font-bold cursor-pointer hover:bg-slate-50">
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BellOff className="w-3.5 h-3.5" />} বন্ধ করুন
      </button>
    </div>
  );
}
