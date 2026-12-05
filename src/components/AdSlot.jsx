import React, { useEffect, useRef } from 'react';
import { ADSENSE_CLIENT, ADSENSE_SLOT } from '../data/ads';

// One responsive AdSense unit. Shows nothing until ADSENSE_CLIENT and ADSENSE_SLOT are set (src/data/ads.js).
// Website only: never used inside the app (/app, APK).
let loaded = false;
function loadScript() {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADSENSE_CLIENT;
  document.head.appendChild(s);
}

export default function AdSlot({ className = '' }) {
  const ref = useRef(null);
  const on = !!(ADSENSE_CLIENT && ADSENSE_SLOT);
  useEffect(() => {
    if (!on || !ref.current) return;
    loadScript();
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* blocked by an ad blocker: fine */ }
  }, [on]);
  if (!on) return null;
  return (
    <div className={'max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 mt-8 ' + className}>
      <div className="text-[10px] text-slate-400 text-center mb-1">বিজ্ঞাপন</div>
      <ins ref={ref} className="adsbygoogle" style={{ display: 'block', minHeight: 100 }}
        data-ad-client={ADSENSE_CLIENT} data-ad-slot={ADSENSE_SLOT} data-ad-format="auto" data-full-width-responsive="true" />
    </div>
  );
}
