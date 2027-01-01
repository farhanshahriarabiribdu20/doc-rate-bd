import React, { useState } from 'react';
import NewBadge from './NewBadge';
import { updateTime } from '../data/siteUpdates';
import { isIOS } from '../utils/push';

// The Android app is on Google Play (production since 25 Dec 2026). No API call, no storage use.
// The banner blinks "এখন Play Store-এ" until this browser taps the button once (localStorage fn_play_seen).
export const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.fosholnexa.khamari';
const playSeen = () => { try { return !!localStorage.getItem('fn_play_seen'); } catch { return false; } };

// Only for people who installed the old APK file from this site: it has another signature, so Play cannot install over it.
const STEPS = [
  ['আগে ব্যাকআপ নিন', 'পুরোনো অ্যাপে Google দিয়ে লগইন করুন, তারপর "আমার প্রোফাইল"-এ "শেষ সেভ" লেখা দেখে নিন।'],
  ['পুরোনো অ্যাপ মুছুন', 'ব্যাকআপ হয়ে গেলে তবেই ফোন থেকে আনইনস্টল করুন।'],
  ['Play Store থেকে নিন', 'ইনস্টল করে একই Gmail দিয়ে লগইন করুন, আগের হিসাব ফিরে আসবে।']
];

export default function AppDownload() {
  const ios = isIOS(); // an iPhone has no Play Store: there the button opens the web app with the "Add to Home Screen" steps (/app#ios)
  const [fresh, setFresh] = useState(() => !playSeen());
  const opened = () => { try { localStorage.setItem('fn_play_seen', '1'); } catch { /* private mode */ } setFresh(false); };
  return (
    <section className="relative overflow-hidden rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 text-white shadow-xl">
      <style>{'@keyframes fnApkDot{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.3;transform:scale(1.5)}}'}</style>
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-amber-300/10 blur-2xl" aria-hidden="true" />
      <div className="relative p-4 sm:p-6">
        <div className="flex items-start gap-3.5 sm:gap-4">
          <img src="/app/icon-192.png" alt="" width="64" height="64" className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-2xl bg-white p-0.5 shadow-lg ring-2 ring-white/20" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h3 className="text-base font-extrabold leading-tight text-white sm:text-lg">ফসলনেক্সা খামারি অ্যাপ</h3>
              {fresh && !ios ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow" role="status">
                  <span className="h-2 w-2 rounded-full bg-white" style={{ animation: 'fnApkDot 1s ease-in-out infinite' }} aria-hidden="true" />
                  এখন Play Store-এ
                </span>
              ) : <NewBadge t={updateTime('feature:app')} />}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-emerald-100 sm:text-[13px]">খামারের হিসাব, বাজার দর, রোগের গাইড আর মুরগি কেনাবেচা, সব এক অ্যাপে। একদম ফ্রি।</p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <a
            href={ios ? '/app#ios' : PLAY_URL}
            target={ios ? undefined : '_blank'}
            rel="noopener"
            onClick={ios ? undefined : opened}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-400 px-6 py-3.5 text-sm font-black shadow-lg shadow-black/20 transition hover:from-amber-200 hover:to-amber-300 active:scale-[.98] sm:min-w-[250px]"
            style={{ color: '#1a1a1a' }}
          >
            {ios ? 'আইফোনে অ্যাপ বসান' : <><svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M6 3.6v16.8c0 .8.9 1.3 1.6.9l13.6-8.4c.7-.4.7-1.4 0-1.8L7.6 2.7C6.9 2.3 6 2.8 6 3.6z" /></svg>
            Play Store থেকে ইনস্টল করুন</>}
          </a>
          <p className="text-[11px] leading-relaxed text-emerald-200 sm:pl-1">{ios ? 'সম্পূর্ণ ফ্রি' : 'অ্যান্ড্রয়েড ৭ বা নতুন ফোনে চলে · হালকা ও সম্পূর্ণ ফ্রি'}</p>
        </div>

        {!ios && <details className="group mt-4 rounded-2xl border border-white/10 bg-black/15">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 text-xs font-extrabold text-white">
            <span>🔄 আগে এই সাইট থেকে অ্যাপ নামিয়েছিলেন?</span>
            <span className="text-emerald-200 transition group-open:rotate-180" aria-hidden="true">▾</span>
          </summary>
          <ol className="grid gap-2.5 px-3.5 pb-3.5 sm:grid-cols-3">
            {STEPS.map(([t, d], n) => (
              <li key={t} className="flex items-start gap-2.5 rounded-xl bg-white/5 p-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-300 text-xs font-black" style={{ color: '#1a1a1a' }}>{['১', '২', '৩'][n]}</span>
                <span className="text-xs leading-relaxed text-emerald-50"><b className="block text-white">{t}</b>{d}</span>
              </li>
            ))}
          </ol>
        </details>}

        {!ios && <p className="mt-3 text-xs text-emerald-100">
          আইফোন? <a href="/app#ios" className="font-bold underline underline-offset-2" style={{ color: '#fde68a' }}>এখানে অ্যাপ খুলুন</a>, তারপর শেয়ার বোতাম থেকে "Add to Home Screen" দিন।
        </p>}
      </div>
    </section>
  );
}
