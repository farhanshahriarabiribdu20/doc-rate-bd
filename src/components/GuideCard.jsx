import React from 'react';

// Home tab card: links to the static guide articles in public/guide/ (plain <a> links, crawlable; no API, no storage).
// Keep in step with scripts/guides-data.mjs when articles are added (title + slug of the ones shown here).
const ARTICLES = [
  ['broiler-palon-guide', 'ব্রয়লার মুরগি পালনের সম্পূর্ণ গাইড'],
  ['brooding-first-week', 'ব্রুডিং: বাচ্চা তোলার প্রথম ৭ দিনের নিয়ম'],
  ['fcr-feed-conversion', 'FCR কী এবং কীভাবে হিসাব করবেন'],
  ['poultry-disease-signs', 'মুরগির সাধারণ রোগের লক্ষণ চেনার গাইড']
];

export default function GuideCard() {
  return (
    <section className="rounded-3xl border border-emerald-200 bg-white p-4 shadow-sm sm:p-6" aria-label="মুরগি পালন গাইড">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-extrabold text-emerald-900 sm:text-lg">📚 মুরগি পালন গাইড</h3>
        <a href="/guide/" className="shrink-0 text-sm font-bold text-emerald-700 hover:underline">সব লেখা →</a>
      </div>
      <ul className="mt-3 divide-y divide-emerald-100">
        {ARTICLES.map(([slug, title]) => (
          <li key={slug}>
            <a href={`/guide/${slug}.html`} className="flex items-center justify-between gap-3 py-2.5 text-sm font-semibold text-slate-800 hover:text-emerald-700">
              <span>{title}</span><span aria-hidden="true" className="text-emerald-600">›</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
