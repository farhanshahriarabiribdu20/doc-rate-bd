// The farmer app's tools page. It renders the website's own tool components, so a tool added to
// FarmTools.jsx (TOOLS) shows up here after the next deploy. The open tool is kept in the URL hash.
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ChevronLeft } from 'lucide-react';
import rooster from '../assets/rooster.webp';
import clip from '../assets/clip.webp';
import money from '../assets/money.webp';
import steth from '../assets/steth.webp';
import book from '../assets/book.webp';
import alarm from '../assets/alarm.webp';
import chick from '../assets/chick.webp';
import graph from '../assets/graph.webp';
import grain from '../assets/grain.webp';
import egg from '../assets/egg.webp';
import toolIcon from '../assets/tool.webp';
import './tools.css';
import { TOOLS } from '../../src/components/FarmTools';

// inside the Android app the web clipboard is not available: use the app's own
if (window.FNApp) document.documentElement.classList.add('apk'); // the APK pads the system bars itself
if (window.FNApp) {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { window.FNApp.copy(String(t)); return Promise.resolve(); } } });
}

// the same "someone is using the app" signal as the app's own screens (see net.js appPing)
function appPing() {
  if (document.hidden || window.fnAway) return; // fnAway: set by the Android app when it leaves the screen
  let id;
  try {
    id = localStorage.getItem('fn_app_uid');
    if (!/^[a-z0-9]{16,40}$/.test(id || '')) { id = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem('fn_app_uid', id); }
    const last = Number(localStorage.getItem('fn_app_ping')) || 0;
    if (Date.now() - last < 115000 && Date.now() >= last) return;
    localStorage.setItem('fn_app_ping', String(Date.now()));
  } catch { return; }
  let who = {};
  try { const l = JSON.parse(localStorage.getItem('fn_pf') || 'null'); if (l?.id && l?.auth) who = { gid: l.id, gauth: l.auth }; } catch { /* not logged in */ }
  fetch('/api/live-visitors', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'app', id, src: window.FNApp ? 'apk' : 'web', ...who }) }).catch(() => {});
}
setTimeout(appPing, 1500);
setInterval(appPing, 15000);
document.addEventListener('visibilitychange', appPing);

const current = () => window.location.hash.slice(1);
const toList = () => { window.location.replace('#'); };
// opened from a guide chapter (?g=<chapter>): back returns to that chapter
const fromGuide = (new URLSearchParams(window.location.search).get('g') || '').replace(/[^a-z]/g, '');
const back = () => { if (fromGuide) window.location.assign(`/app#topic-${fromGuide}`); else if (current()) toList(); else window.location.assign('/app'); };
window.fnBack = () => { back(); return true; }; // Android back button

// the app's own 3D icons; a new website tool without one gets the general tool icon
const ICONS = { breakeven: money, disease: steth, weight: rooster, fcr: grain, diary: book, vaccine: alarm, brooding: chick, space: clip, risk: graph, layer: egg, mix: grain, mort: rooster };
const iconOf = (id) => ICONS[id] || toolIcon;

// the same bottom bar as the rest of the app (line icons)
const NAV = [
  ['', 'হোম', 'M3 11l9-8 9 8v10H3z'],
  ['rchat', 'লাইভ চ্যাট', 'M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 20.5l1.4-5A8.5 8.5 0 1 1 21 11.5zM8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01'],
  ['rates', 'বাজার দর', 'M3 3h9l9 9-9 9-9-9zM8 6.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3z'],
  ['sell', 'কেনা-বেচা', 'M3 9l2-5h14l2 5M5 9v11h14V9M3 9h18'],
  ['tools', 'টুলস', 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z']
];
const AppNav = () => (
  <nav className="appnav" aria-label="প্রধান মেনু">
    {NAV.map(([v, label, d]) => (
      <a key={label} href={v === 'tools' ? '/app/tools.html' : v ? `/app#${v}` : '/app'} className={v === 'tools' ? 'on' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
        {label}
      </a>
    ))}
  </nav>
);

// "ব্যাচের হিসাব" in the app does the diary's job. Keep the diary listed only where it already holds entries.
const hasDiary = () => { try { return JSON.parse(localStorage.getItem('fn_tools_diary') || '[]').length > 0; } catch { return true; } };
const shown = (t) => t.id !== 'diary' || hasDiary();

// the same two always-there buttons as the rest of the app
const Fabs = () => (
  <div id="fabs">
    <a className="wa" href="https://chat.whatsapp.com/B9A22d7rAQ4HfQyaRPwn4o" target="_blank" rel="noopener noreferrer" aria-label="হোয়াটসঅ্যাপ গ্রুপে ঢুকুন">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5z"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 13.5c3 .3 4.5 2.3 4.5 5.5h-4.5c0-2.2-.8-4-2.2-5.2z"/></svg>WhatsApp
    </a>
    <a className="fbk" href="/app#feedback" aria-label="মতামত দিন">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16a2 2 0 012 2v11a2 2 0 01-2 2H9l-5 4v-4a2 2 0 01-2-2V5a2 2 0 012-2zm3 6.5h10V8H7zm0 4h7V12H7z" /></svg>মতামত
    </a>
  </div>
);

function Page() {
  const [id, setId] = useState(current);
  useEffect(() => {
    const on = () => { setId(current()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const tool = TOOLS.find((t) => t.id === id);
  const Body = tool?.C;
  const title = tool ? tool.label : 'খামার টুলস';
  return (
    <div className="shell">
      <header className="apphead">
        <button onClick={back} aria-label="পেছনে যান"><ChevronLeft className="w-6 h-6" /></button>
        <div><h1>{title}</h1><small>{tool ? tool.desc : 'হিসাব ও গাইড'}</small></div>
        <img src={iconOf(tool?.id)} alt="" />
      </header>
      <main className="p-3">
        {tool ? (
          <div className="card p-3.5"><Body key={tool.id} /></div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {TOOLS.filter(shown).map((t) => (
              <a key={t.id} href={`#${t.id}`} className="card toolrow">
                <img src={iconOf(t.id)} alt="" />
                <span><b>{t.label}</b><small>{t.desc}</small></span>
                <i aria-hidden="true">›</i>
              </a>
            ))}
          </div>
        )}
      </main>
      <AppNav />
      <Fabs />
    </div>
  );
}

createRoot(document.getElementById('root')).render(<Page />);
