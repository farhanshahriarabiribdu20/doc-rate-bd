// ---------- Play Store-এ রেটিং (owner, 29 Dec 2026) ----------
// Only in the app installed from the Play Store (appVersion 29+; older APKs came from the website and cannot rate). Asked on Home after the app was used on
// 3 different days, never on top of something else; "পরে" = again after 14 days, at most 3 times, tapping the rating button = never again. Always in the side menu.
// No reward and no "do you like it?" question first: Google Play forbids both. Phone only (fn_rate), no requests.
const RA_KEY='fn_rate',raOk=()=>{try{return !!(window.FNApp&&typeof FNApp.appVersion==='function'&&FNApp.appVersion()>=29)}catch(e){return false}};
const raGet=()=>{const o=store(RA_KEY,{});return o&&typeof o==='object'?{d:Array.isArray(o.d)?o.d:[],last:Number(o.last)||0,n:Number(o.n)||0,done:!!o.done}:{d:[],last:0,n:0,done:false}};
function raDay(){if(!raOk()||!PF.local)return;const o=raGet(),t=dhakaDay();if(!o.done&&!o.d.includes(t)){o.d=[...o.d,t].slice(-5);keep(RA_KEY,o)}}
const raFree=()=>view==='home'&&!document.hidden&&!ask&&!gate&&!shot&&!document.querySelector('#askbox,#locbox,#iosbox,#pcSheet,#bkShare,#drawer.open')&&!/\b(gated|admopen|typing|offline)\b/.test(document.body.className);
function raAsk(){if(!raOk()||!PF.local||!raFree())return;const o=raGet();if(o.done||o.n>=3||o.d.length<3||Date.now()-o.last<14*864e5)return;
 o.last=Date.now();o.n++;keep(RA_KEY,o);
 if(typeof FNApp.review==='function')return FNApp.review(); // v30+: Google's own sheet inside the app, no question of ours before it (Google's rule)
 const d=document.createElement('div');d.id='askbox';d.className='rabox';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Play Store রেটিং');
 d.innerHTML=`<div class="askcard"><div class="rastars" aria-hidden="true">${`<img src="${IMG.star}" alt="">`.repeat(5)}</div><h3>ফসল নেক্সা কেমন লাগছে?</h3><p>Play Store-এ রেটিং দিলে অন্য খামারিরা অ্যাপটি সহজে খুঁজে পাবেন।</p><div class="askbtns"><button class="raLater" data-act="raLater">পরে</button><button class="askno" data-act="rateUs">রেটিং দিন</button></div></div>`;
 document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'))}
Object.assign(A,{raLater(){const d=document.querySelector('.rabox');if(d)d.remove()},
 rateUs(){keep(RA_KEY,{...raGet(),done:true});A.raLater();if(typeof drawerClose==='function')drawerClose();openExt(PLAYLINK)}});
if(raOk())DR_ITEMS.push(['star','#fff3cf','Play Store-এ রেটিং দিন',{act:'rateUs'},DR_ALL,3]);
setTimeout(raDay,20000);setInterval(raDay,60000);
{let n=0;setInterval(()=>{n=raFree()?n+1:0;if(n===4)raAsk()},3000)} // about 12 quiet seconds on Home
