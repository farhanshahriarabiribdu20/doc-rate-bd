import React, { useState } from 'react';
import NewBadge from './NewBadge';
import { updateTime } from '../data/siteUpdates';

// The Android app is a static file in public/download/ (headers in vercel.json). No API call, no storage use.
// Every new APK: raise APK_VERSION (= its versionCode) and rewrite APK_NEWS. The banner then blinks "নতুন আপডেট" for everybody
// until this browser taps the download button (localStorage fn_apk_seen).
export const APK_VERSION = 20;
export const APK_NEWS = 'নতুন: "দ্রুত নোটিফিকেশন" চালু করলে চ্যাটের নতুন প্রশ্ন, উত্তর ও রেটের খবর প্রায় ১ মিনিটের মধ্যে জানাবে (আগে ২০ মিনিট লাগত)। চ্যাটে বিষয়ভিত্তিক ট্যাব, অ্যাডমিনের নোটিশ আর না-পড়া মেসেজের সংখ্যাও এসেছে।';
export const APK_URL = `/download/FosholNexa-1.0.apk?v=${APK_VERSION}`;
const seenVersion = () => { try { return Number(localStorage.getItem('fn_apk_seen')) || 0; } catch { return 0; } };

const STEPS = [
  ['ফাইল নামান', 'বোতাম চেপে নামান। ফেসবুক বা মেসেঞ্জারের ভেতর থেকে না নামলে সাইটটা Chrome-এ খুলুন।'],
  ['ইনস্টল করুন', 'নামানো ফাইলে চাপ দিন। ফোন চাইলে "এই উৎস থেকে ইনস্টল" (Install unknown apps) চালু করুন।'],
  ['সতর্কবার্তা দেখলে', 'অ্যাপটা প্লে স্টোরের বাইরের, তাই সতর্কবার্তা আসতে পারে। ফাইলটা শুধু fosholnexa.com থেকে নামাবেন।'],
  ['আগে অ্যাপ থাকলে', 'মুছবেন না, ওপরেই ইনস্টল করুন। আগে সেটিংস থেকে হিসাবের ব্যাকআপ রাখুন।']
];

export default function AppDownload() {
  const [fresh, setFresh] = useState(() => seenVersion() < APK_VERSION);
  const downloaded = () => { try { localStorage.setItem('fn_apk_seen', String(APK_VERSION)); } catch { /* private mode */ } setFresh(false); };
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
              {fresh ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white shadow" role="status">
                  <span className="h-2 w-2 rounded-full bg-white" style={{ animation: 'fnApkDot 1s ease-in-out infinite' }} aria-hidden="true" />
                  নতুন আপডেট
                </span>
              ) : <NewBadge t={updateTime('feature:app')} />}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-emerald-100 sm:text-[13px]">খামারের হিসাব, বাজার দর, রোগের গাইড আর মুরগি কেনাবেচা, সব এক অ্যাপে। একদম ফ্রি।</p>
          </div>
        </div>

        {fresh && (
          <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-amber-300/30 bg-white/10 px-3.5 py-3 backdrop-blur-sm">
            <span className="mt-0.5 text-base leading-none" aria-hidden="true">✨</span>
            <div className="text-xs leading-relaxed text-emerald-50">
              <b className="text-amber-200">নতুন ভার্সনে কী আছে:</b> {APK_NEWS}
              <span className="mt-1 block text-[11px] text-emerald-200/90">আগে অ্যাপ থাকলে মুছবেন না, নামিয়ে ওপরেই ইনস্টল করুন।</span>
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <a
            href={APK_URL}
            download="FosholNexa-1.0.apk"
            onClick={downloaded}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-400 px-6 py-3.5 text-sm font-black shadow-lg shadow-black/20 transition hover:from-amber-200 hover:to-amber-300 active:scale-[.98] sm:min-w-[250px]"
            style={{ color: '#1a1a1a' }}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5M4 20h16" /></svg>
            {fresh ? 'নতুন ভার্সন ডাউনলোড করুন' : 'অ্যাপ ডাউনলোড করুন'}
          </a>
          <p className="text-[11px] leading-relaxed text-emerald-200 sm:pl-1">অ্যান্ড্রয়েড ৭ বা নতুন ফোনে চলে · হালকা ও সম্পূর্ণ ফ্রি</p>
        </div>

        <details className="group mt-4 rounded-2xl border border-white/10 bg-black/15">
          <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-3 text-xs font-extrabold text-white">
            <span>📲 কীভাবে ইনস্টল করবেন?</span>
            <span className="text-emerald-200 transition group-open:rotate-180" aria-hidden="true">▾</span>
          </summary>
          <ol className="grid gap-2.5 px-3.5 pb-3.5 sm:grid-cols-2">
            {STEPS.map(([t, d], n) => (
              <li key={t} className="flex items-start gap-2.5 rounded-xl bg-white/5 p-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-300 text-xs font-black" style={{ color: '#1a1a1a' }}>{['১', '২', '৩', '৪'][n]}</span>
                <span className="text-xs leading-relaxed text-emerald-50"><b className="block text-white">{t}</b>{d}</span>
              </li>
            ))}
          </ol>
        </details>

        <p className="mt-3 text-xs text-emerald-100">
          আইফোন? <a href="/app" className="font-bold underline underline-offset-2" style={{ color: '#fde68a' }}>এখানে অ্যাপ খুলুন</a>, তারপর শেয়ার বোতাম থেকে "Add to Home Screen" দিন।
        </p>
      </div>
    </section>
  );
}
