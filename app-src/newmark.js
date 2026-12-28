// ---------- red "নতুন" mark on top of Home tiles and bottom tabs (owner, 5 Dec 2026) ----------
// A tile/tab shows the mark when its section has something newer than this phone last opened it (localStorage fn_app_seen).
// Content: rates = the admin's last save (site-data updatedAt), books = newest book, sell = newest ad (GET /api/market?latest=1,
// one shared CDN copy). New app features: add {k:<tile/tab key>, t:'YYYY-MM-DD'} to APP_NEW; shown for 7 days or until opened.
// Reads only, no writes. First run: only things from the last 24 h count as new.
const APP_NEW=[{k:'guide',t:'2026-12-26'},{k:'books',t:'2026-12-28'}];
SRC.mkt={u:'/api/market?latest=1',pick:j=>({latest:Number(j.latest)||0})};NET.mkt={data:null,state:'idle',at:0};
const NM={seen:{}};
try{NM.seen=JSON.parse(localStorage.getItem('fn_app_seen')||'{}')||{};if(!NM.seen._0){NM.seen._0=Date.now()-86400000;localStorage.setItem('fn_app_seen',JSON.stringify(NM.seen))}}catch(e){NM.seen={_0:Date.now()-86400000}}
const nmSeen=k=>NM.seen[k]||NM.seen._0||0;
function nmNewest(k){let t=0;
 if(k==='rates'){const d=NET.site.data;t=d&&d.updatedAt?Date.parse(d.updatedAt)||0:0;const f=NET.feed.data;if(f&&f.at)t=Math.max(t,f.at)}
 else if(k==='books'){const b=NET.books.data;if(Array.isArray(b))t=Math.max(0,...b.map(x=>x.createdAt||0))}
 else if(k==='sell'){const m=NET.mkt.data;t=m&&m.latest||0}
 for(const u of APP_NEW)if(u.k===k){const d=Date.parse(u.t);if(d&&Date.now()-d<7*86400000)t=Math.max(t,d)}
 return t>Date.now()+86400000?0:t}
const nmIs=k=>{const t=nmNewest(k);return t>0&&t>nmSeen(k)};
function nmMark(k){NM.seen[k]=Date.now();try{localStorage.setItem('fn_app_seen',JSON.stringify(NM.seen))}catch(e){}}
const NM_PAR={batch:'batch',rates:'rates',rchat:'rates',sell:'sell',books:'books',health:'health',home:'home'};
function paintNew(){const here=NM_PAR[view]||(typeof PARENT==='object'&&PARENT[view])||view;if(['rates','books','sell','home','batch','health'].includes(here)&&nmIs(here))nmMark(here);
 document.querySelectorAll('.grid3 .tile,nav button').forEach(b=>{const k=b.dataset.go||(b.getAttribute('href')||'').includes('tools')&&'tools';let m=b.querySelector('.nmk');
  const show=k&&k!==here&&nmIs(k)&&!(k==='rates'&&b.closest('nav')&&b.querySelector('.ndot'));
  if(!show){if(m)m.remove();return}if(!m){m=document.createElement('span');m.className='nmk';m.textContent='নতুন';b.appendChild(m)}})}
{const prev=LOAD.home;LOAD.home=()=>{prev&&prev();need('books',{quiet:true});need('mkt',{quiet:true});need('feed',{quiet:true})}}
{const prev=PART.home;PART.home=()=>{prev&&prev();paintNew()}}
