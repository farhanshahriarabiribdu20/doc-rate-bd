import React from 'react';
import { INITIAL_TICKER_NOTICE, OLD_TICKER_NOTICE } from '../data/initialData';

const EXTRA_BN = 'সব রেট আপডেট সবার আগে এই ওয়েবসাইটে, তারপর ফেসবুকে।';
const EXTRA_EN = 'Every rate update goes on this website first, then Facebook.';

// The old default notice was saved in several versions (WhatsApp / হোয়াটসঅ্যাপ, with or without the phone number),
// so match it by its opening words instead of the exact text.
const isOldNotice = (n) => !n || n === OLD_TICKER_NOTICE || /শীর্ষ কোম্পানিগুলোর অফিসিয়াল বাজারদর/.test(n);

export default function Ticker({ notice, lang }) {
  const extra = lang === 'bn' ? EXTRA_BN : EXTRA_EN;
  // The chick-sale (booking) announcement is no longer shown, wherever the notice was saved from.
  // the old default text (saved earlier) is swapped for the new evergreen notice
  const base = ((isOldNotice(notice) ? INITIAL_TICKER_NOTICE : (notice || '')).match(/[^।.!]*[।.!]\s*|[^।.!]+$/g) || []).map((x) => x.trim()).filter((x) => x && !x.includes('বাচ্চার বুকিং')).join(' ');
  const text = base.includes(extra) ? base : `${base}   •   ${extra}`;
  // one notice per item, with a gold diamond between them, so the line reads as a tidy list
  const items = text.split(/\s*•\s*/).map((x) => x.trim()).filter(Boolean);
  return (
    <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-emerald-950 text-white shadow-xs border-y border-emerald-800/50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 py-2 flex items-center gap-3">
        <div className="flex items-center gap-1.5 shrink-0 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-0.5 rounded-full text-[11px] font-black tracking-wider uppercase">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          <span>{lang === 'bn' ? 'লাইভ আপডেট' : 'Live Update'}</span>
        </div>

        <div className="relative w-full overflow-hidden whitespace-nowrap text-xs sm:text-sm font-medium text-emerald-100 tracking-wide">
          <div className="animate-marquee inline-block" style={{ animationDuration: `${Math.max(26, Math.round(text.length * 0.16))}s` }}>
            {items.map((it, i) => (
              <span key={i}>
                {i > 0 && <span aria-hidden="true" className="mx-5 sm:mx-8 text-amber-300">◆</span>}
                {it}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
