import React from 'react';
import NewBadge from './NewBadge';
import { updateTime } from '../data/siteUpdates';

// The Android app is a static file in public/download/ (headers in vercel.json). No API call, no storage use.
export const APK_URL = '/download/FosholNexa-1.0.apk';

export default function AppDownload() {
  return (
    <section className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-emerald-700 text-white p-4 sm:p-6 rounded-3xl border border-emerald-600/40 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div className="flex items-center gap-3.5">
          <img src="/app/icon-192.png" alt="" width="56" height="56" className="w-14 h-14 rounded-2xl bg-white shrink-0" />
          <div>
            <h3 className="font-extrabold text-base sm:text-lg text-white">ফসলনেক্সা খামারি অ্যাপ <NewBadge t={updateTime('feature:app')} /></h3>
            <p className="text-xs text-emerald-50 mt-0.5">খামারের হিসাব, বাজার দর, রোগের গাইড আর মুরগি কেনাবেচা, সব এক অ্যাপে। একদম ফ্রি।</p>
          </div>
        </div>
        <a
          href={APK_URL}
          download="FosholNexa-1.0.apk"
          className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-sm text-center transition shadow-lg shrink-0 cursor-pointer"
          style={{ color: '#111' }}
        >
          ⬇ অ্যাপ ডাউনলোড করুন
        </a>
      </div>
      <p className="text-[11px] text-emerald-100 mt-2.5">অ্যান্ড্রয়েড ৭ বা তার নতুন ফোনের জন্য · সাইজ ১ MB-র কম</p>
      <details className="mt-1.5 text-xs text-emerald-50">
        <summary className="cursor-pointer font-bold py-1">কীভাবে ইনস্টল করবেন?</summary>
        <ol className="list-decimal pl-5 mt-1 space-y-1">
          <li>ওপরের বোতাম চেপে ফাইলটা নামান। ফেসবুক বা মেসেঞ্জারের ভেতর থেকে না নামলে সাইটটা Chrome-এ খুলুন।</li>
          <li>নামানো ফাইলে চাপ দিন। ফোন অনুমতি চাইলে "এই উৎস থেকে ইনস্টল" (Install unknown apps) চালু করুন।</li>
          <li>অ্যাপটা প্লে স্টোরের বাইরের, তাই ফোন সতর্কবার্তা দেখাতে পারে। ফাইলটা শুধু fosholnexa.com থেকে নামাবেন।</li>
          <li>আগে অ্যাপ থাকলে মুছবেন না, ওপরেই ইনস্টল করুন। আগে সেটিংস থেকে হিসাবের ব্যাকআপ রাখুন।</li>
        </ol>
      </details>
      <p className="text-xs text-emerald-50 mt-1.5">
        আইফোন? <a href="/app" className="font-bold underline" style={{ color: '#fde68a' }}>এখানে অ্যাপ খুলুন</a>, তারপর শেয়ার বোতাম থেকে "Add to Home Screen" দিন।
      </p>
    </section>
  );
}
