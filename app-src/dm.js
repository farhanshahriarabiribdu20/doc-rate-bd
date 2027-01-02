// ---------- বার্তা: ডিলার/পাইকারকে অ্যাপের ভেতর থেকে মেসেজ (api/_dm.js, ?dm=1) ----------
// No phone number is shown: a farmer writes from the directory, the dealer answers from "আমার বার্তা" (drawer). Needs the profile login
// (id + auth in fn_pf). "আমার বার্তা" = one row per person, view dmw = the conversation with DM.to (Messenger-like, owner, 2 Jan 2027).
// Polled while one of the two is open and in front; on every other screen of an app in front only the newer messages are asked for, once a minute (dmWatch).
// Unread = messages to me after my mark for that person (kept on the server); fn_dm_seen = everything read before marks existed.
const DM_URL='/api/rate-submissions?dm=1',DM_MID=/^\d{13}-[a-f0-9]{6}$/;
const DM={to:null,items:[],sent:[],marks:{},peer:{},draft:{},wait:[],full:false,timer:0,hot:0,state:'idle',unread:0,sp:false,busy:false,at:0,enabled:true};
const dmAuth=()=>{try{const l=JSON.parse(localStorage.getItem('fn_pf')||'null');return l&&l.id&&l.auth?{id:l.id,auth:l.auth}:null}catch(e){return null}};
const dmSeen=()=>{try{return localStorage.getItem('fn_dm_seen')||''}catch(e){return ''}};
const DM_ID=/^p-[a-f0-9]{16}$/,DM_MAX=1000;
const dmNew=x=>x.mid>(DM.marks[x.f]?.s||'')&&x.mid>dmSeen();
const dmShown=(x,p)=>x.mid>(DM.marks[p]?.c||'');
const dmCount=()=>DM.items.filter(x=>dmNew(x)&&dmShown(x,x.f)).length;
const dmText=t=>String(t||'').slice(0,DM_MAX);
const dmIn=l=>arr(l).filter(x=>x&&DM_MID.test(x.mid||'')&&DM_ID.test(x.f||'')).map(x=>({mid:x.mid,f:x.f,fn:txt(x.fn,40),ft:x.ft,fd:txt(x.fd,60),text:dmText(x.text),ph:PH_ANY.test(x.ph||'')?x.ph:'',t:Number(x.t)||0}));
const dmAgo=t=>{const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?'এইমাত্র':m<60?bn(m)+' মিনিট আগে':m<1440?bn(Math.round(m/60))+' ঘণ্টা আগে':bn(Math.round(m/1440))+' দিন আগে'};
// Android: this profile's own Firebase topics (public id, and the secret one `nt` from the server that carries name and text); left again on logout
const dmTopicSet=on=>{if(!window.FNApp||typeof FNApp.setTopic!=='function')return;try{const p=localStorage.getItem('fn_dm_topic')||'',n=localStorage.getItem('fn_dm_nt')||'';if(DM_ID.test(p))FNApp.setTopic('u-'+p,on);if(/^u-n[a-f0-9]{30}$/.test(n))FNApp.setTopic(n,on)}catch(e){}};
function dmTopic(me,nt){try{const old=localStorage.getItem('fn_dm_topic')||'';if(old&&old!==me){dmTopicSet(false);localStorage.removeItem('fn_dm_nt')}
 if(!DM_ID.test(me||'')){localStorage.removeItem('fn_dm_topic');DM.join=DM.tp='';DM.unread=0;DM.at=0;return dmBadge()}
 localStorage.setItem('fn_dm_topic',me);if(/^u-n[a-f0-9]{30}$/.test(nt||''))localStorage.setItem('fn_dm_nt',nt);dmTopicSet(!noteOff())}catch(e){}}
// right after the login and at every start: the phone joins at once (the public id is worked out here), then reads the box
async function dmLogin(){const a=dmAuth();if(!a||DM.join===a.id)return;DM.join=a.id;
 try{const h=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('fn-dir:'+a.id))).slice(0,8),b=>b.toString(16).padStart(2,'0')).join('');if(dmAuth()?.id===a.id)dmTopic('p-'+h)}catch(e){}
 DM.at=0;dmWatch()}
// unread number on the menu button of every screen
function dmBadge(){const n=dmAuth()?DM.unread:0;document.querySelectorAll('[data-act="menuOpen"]').forEach(b=>{if(n)b.dataset.n=n>9?'৯+':bn(n);else delete b.dataset.n})}
async function dmFetch(full){const a=dmAuth();if(!a)return false;const at=Date.now(),r=await postJSON(DM_URL,{action:'inbox',...a,...(full?{out:1}:{})},15000);
 if(!r.ok||dmAuth()?.id!==a.id)return false;if(r.enabled===false){DM.enabled=false;return true}
 if(DM.owner!==r.me){DM.owner=r.me;DM.sent=[];DM.wait=[];DM.peer={};DM.draft={};DM.tel={}}
 const marks={};for(const [p,m] of Object.entries(r.marks||{}))if(DM_ID.test(p)&&m)marks[p]={s:DM_MID.test(m.s||'')?m.s:'',c:DM_MID.test(m.c||'')?m.c:''};
 for(const [p,m] of Object.entries(DM.marks))if(m.at>at-60000)marks[p]={s:[m.s,marks[p]?.s||''].sort()[1],c:[m.c,marks[p]?.c||''].sort()[1],at:m.at}; // a mark set while this answer was on its way
 DM.marks=marks;DM.items=dmIn(r.items);
 if(full){const got=arr(r.sent).filter(x=>x&&DM_MID.test(x.mid||'')&&DM_ID.test(x.to||'')).map(x=>({mid:x.mid,to:x.to,tn:txt(x.tn,40),text:dmText(x.text),ph:PH_ANY.test(x.ph||'')?x.ph:'',t:Number(x.t)||0})),ids=new Set(got.map(x=>x.mid));
  DM.sent=[...got,...DM.sent.filter(x=>x.at>at&&!ids.has(x.mid))];DM.full=true}
 if(DM.tp!==r.nt){DM.tp=r.nt;dmTopic(r.me,r.nt)}admSet(r.adm===1);DM.at=Date.now();DM.unread=dmCount();dmBadge();return true}
// a new message while another screen is open: the bar of the live chat comes down with name and text, a tap opens that conversation
function dmBar(l){const x=l.filter(y=>dmNew(y)&&dmShown(y,y.f)).sort((a,b)=>a.mid<b.mid?1:-1)[0];if(x&&!noteOff())cwBar({n:x.fn||'নতুন বার্তা',x:x.text.replace(/\s+/g,' ').slice(0,90),ic:'mail',p:x.f})}
async function dmWatch(){if(document.hidden||window.fnAway||DM.look||!DM.enabled||navigator.onLine===false||!dmAuth()||view==='inbox'||view==='dmw'&&DM.to)return;DM.look=true;
 try{const have=new Set(DM.items.map(x=>x.mid));let add=[];
  if(Date.now()-DM.at>900000){if(await dmFetch())add=DM.items.filter(x=>!have.has(x.mid))}
  else{const a=dmAuth(),r=await postJSON(DM_URL,{action:'new',...a,after:DM.items.reduce((m,x)=>x.mid>m?x.mid:m,'')},10000);
   if(r.ok&&dmAuth()?.id===a.id){const now=new Set(DM.items.map(x=>x.mid));add=dmIn(r.items).filter(x=>!now.has(x.mid));DM.items.push(...add);DM.unread=dmCount();dmBadge()}}
  if(add.length&&view!=='inbox'&&view!=='dmw')dmBar(add)}catch(e){}DM.look=false}
setTimeout(dmLogin,2500);setInterval(dmWatch,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(dmWatch,1500)});
if(location.hash==='#inbox')DM.auto=Date.now();
// one button, only while this phone would stay silent
const dmQuiet=()=>{try{return CNATIVE()?!!FNApp.notifState&&FNApp.notifState()!=='on':CPUSH_OK()&&cpush.ready&&!cpush.on}catch(e){return false}};
const dmBellPaint=()=>{if($('#dmbell'))fill('#dmbell',dmAuth()&&dmQuiet()?`<button class="btn gold dmbell" data-act="dmBell">${IC_BELL} নোটিফিকেশন চালু করুন</button>`:'')};
A.dmBell=()=>{if(CNATIVE())A.enableNotif();else A.notifBell();for(const t of [1500,5000,12000])setTimeout(dmBellPaint,t)};
// everybody I talked with, newest first: {p, last, me (last one is mine), n unread}
function dmTalks(){const by={};const add=(p,x,me)=>{if(!dmShown(x,p))return;const o=by[p]||(by[p]={p,last:null,me:false,n:0});if(!o.last||x.mid>o.last.mid){o.last=x;o.me=me}if(!me&&dmNew(x))o.n++};
 for(const x of DM.items)add(x.f,x,false);for(const x of DM.sent)add(x.to,x,true);
 return Object.values(by).sort((a,b)=>a.last.mid<b.last.mid?1:-1)}
// who it is: what he wrote himself (newest), else the name I saw when I wrote
const dmWho=p=>{const x=DM.items.filter(y=>y.f===p).sort((a,b)=>a.mid<b.mid?1:-1)[0];return x?{n:x.fn||'ইউজার',ft:x.ft,fd:x.fd}:{n:(DM.to&&DM.to.id===p&&DM.to.n)||(DM.sent.find(y=>y.to===p&&y.tn)||{}).tn||'ইউজার',ft:'',fd:''}};
// the number of the person I talk with: the one he sent in this conversation, else one he opened to everybody (or I am the admin): DM.tel[p], 'no' = he has not opened it
const DM_ASK='আপনার মোবাইল নম্বরটি দেবেন? ফোনে কথা বলতে চাই।'; // = ASK_TEL in api/_dm.js; the receiver gets a button under it
DM.tel={};
const dmTel=p=>{const x=DM.items.filter(y=>y.f===p&&y.ph).sort((a,b)=>a.mid<b.mid?1:-1)[0];return x?x.ph:DM.tel[p]&&DM.tel[p]!=='no'?DM.tel[p]:''};
async function dmTelLoad(p){const a=dmAuth();if(!a||dmTel(p)||DM.tel[p]==='no')return;const r=await postJSON(DIR_URL,{action:'tel',id:a.id,auth:a.auth,to:p},15000).catch(()=>({}));
 if(dmAuth()?.id!==a.id)return;if(r.ok&&PH_ANY.test(r.p||''))DM.tel[p]=r.p;else if(r.status===404||r.status===429)DM.tel[p]='no'}
function dmCallPaint(){if(view!=='dmw'||!DM.to)return;const p=DM.to.id,t=dmTel(p),h=t?`<a class="on" href="tel:${t}" aria-label="ফোন করুন">${PH_SVG}</a>`:`<button data-act="dmCall" aria-label="ফোন করুন">${PH_SVG}</button>`,e=$('#dmcall');if(e&&e._h!==h){e._h=h;e.innerHTML=h}}
const DM_TAG={farmer:'খামারি',dealer:'ডিলার',paikar:'পাইকার',company:'কোম্পানি',vet:'চিকিৎসক',visitor:'ভিজিটর'};
const dmTag=t=>t==='admin'?ADMB:DM_TAG[t]?`<span class="chip">${DM_TAG[t]}</span>`:'';

// ---- the list of conversations ----
V.inbox=()=>head('আমার বার্তা','mail','home')+'<main><div id="dmbell"></div><div id="dmstat"></div><div id="dmlist"></div></main>';
function dmPaint(){if(view!=='inbox')return;dmBellPaint();
 if(!DM.enabled)return fill('#dmlist','<div class="card">বার্তা এখন চালু নেই। পরে আবার দেখুন।</div>');
 if(!dmAuth())return fill('#dmlist',empty('mail','বার্তা দেখতে প্রোফাইলে লগইন করুন',`<button class="btn gold" data-act="pfOpen">প্রোফাইল</button>`));
 const l=DM.full?dmTalks():[];
 fill('#dmstat',DM.full?'':DM.state==='loading'?'<div class="skel" aria-busy="true"><i></i><i></i><i></i></div>':DM.state==='fail'?'<button class="rtdot" data-act="dmReload" aria-label="আবার আনুন">↻ আবার আনুন</button>':'');
 fill('#dmlist',l.length?`<div class="card dmrows">${l.map(o=>{const w=dmWho(o.p);return `<button class="dmrow${o.n?' new':''}" data-act="dmOpen" data-id="${o.p}">${av(w.n,'cmav',o.p)}<span class="dmrm"><span class="dmrt"><b>${esc(w.n)}</b>${dmTag(w.ft)}</span><span class="dmrx">${o.me?'আপনি: ':''}${esc(o.last.text.replace(/\s+/g,' ').slice(0,90))}</span></span><span class="dmrs"><small>${chatDay(o.last.t)==='আজ'?chatClock(o.last.t):chatDay(o.last.t)}</small>${o.n?`<i>${bn(o.n)}</i>`:''}</span></button>`}).join('')}</div>`:DM.full?empty('mail','এখনো কোনো বার্তা নেই'):'')}
PART.inbox=dmPaint;
LOAD.inbox=async()=>{clearTimeout(DM.timer);cwHide();if(!CNATIVE()&&!cpush.ready)cpushState().then(dmBellPaint);if(!dmAuth()){dmPaint();return}DM.state='loading';dmPaint();
 try{DM.state=await dmFetch(true)?'ok':'fail'}catch(e){DM.state='fail'}
 if(DM.state==='fail'&&DM.full&&view==='inbox')toast('নেট সমস্যা, নতুন বার্তা আনা যায়নি');
 const un=DM.auto&&Date.now()-DM.auto<20000?dmTalks().filter(o=>o.n):[];DM.auto=0; // from a notification: one person wrote = straight into that conversation
 if(view==='inbox'&&un.length===1)return A.dmOpen({dataset:{id:un[0].p}});
 dmPaint();dmTick()};

// ---- one conversation ----
V.dmw=()=>{if(!DM.to)return V.inbox();const p=DM.to.id,w=dmWho(p);return `<header class="head dmhead"><button class="back" data-act="goBack" aria-label="পেছনে যান">${svg('back')}</button>${av(w.n,'cmav',p)}<div><h1 id="dmnm">${esc(w.n)}</h1><small id="dmsub"></small></div><span id="dmcall"></span><button class="back dmbin" data-act="dmClear" aria-label="কথোপকথন মুছুন">${IC_BIN}</button></header>
<main class="chatmain"><div id="dmbell"></div><div id="dmstat"></div><div id="dmlog" class="chat" aria-live="polite"></div><div id="cform"><div class="cbar"><div class="cin"><button class="cplus" data-act="dmPhone" aria-label="আমার নম্বর পাঠান">${PH_SVG}</button><div class="cpill"><textarea id="dmText" rows="1" class="plain chatin" data-input="dmt" maxlength="${DM_MAX}" placeholder="বার্তা লিখুন…" aria-label="বার্তা">${esc(DM.draft[p]||'')}</textarea></div><button class="csendbtn" data-act="dmSend" aria-label="পাঠান">${CI.send}</button></div></div></div></main>`};
const dmGrow=()=>{const t=$('#dmText');if(!t)return;t.style.height='auto';const h=Math.max(150,Math.min(240,innerHeight*.4));t.style.height=Math.min(h,t.scrollHeight)+'px';t.style.overflowY=t.scrollHeight>h?'auto':'hidden'};
function dmMsgs(p){return [...DM.items.filter(x=>x.f===p),...DM.sent.filter(x=>x.to===p).map(x=>({...x,me:1}))].filter(x=>dmShown(x,p)).sort((a,b)=>a.mid<b.mid?-1:1).concat(DM.wait.filter(x=>x.to===p).map(x=>({...x,me:1})))}
function dmLine(x,prev,lastMine){const day=!prev||chatDayKey(prev.t)!==chatDayKey(x.t),cont=!day&&!!prev.me===!!x.me&&x.t-prev.t<300000;
 const st=!x.me?'':x.bad?`<button class="dmbad" data-act="dmAgain" data-id="${x.cid}">পাঠানো যায়নি, আবার পাঠান</button>`:x.cid&&!x.mid?'<span class="seenb">পাঠানো হচ্ছে…</span>':x.mid===lastMine?(DM.peer[x.to]>=x.mid?'<span class="seenb on">✓✓ দেখেছেন</span>':'<span class="seenb">✓ পাঠানো হয়েছে</span>'):'';
 return `${day?`<div class="dsep"><span>${chatDay(x.t)}</span></div>`:''}<div class="crow ${x.me?'me':''} ${cont?'cont':''}"><div class="msg ${x.me?'me':''}" data-mid="${x.mid||''}">${x.text?`<p>${chatText(x.text)}</p>`:''}${x.ph?`<a class="dmtel" href="tel:${x.ph}">${PH_SVG} ${bn(x.ph)}</a>`:''}${!x.me&&x.text===DM_ASK&&!DM.sent.some(y=>y.to===x.f&&y.ph&&y.mid>x.mid)?`<button class="dmgive" data-act="dmPhone">${PH_SVG} আমার নম্বর দিন</button>`:''}<div class="mf2">${st}<small class="tm">${chatClock(x.t)}</small></div></div></div>`}
const dmLow=()=>innerHeight+scrollY>document.documentElement.scrollHeight-180;
function dmTalk(jump){if(view!=='dmw'||!DM.to)return;const p=DM.to.id,w=dmWho(p),l=dmMsgs(p),low=jump||dmLow();
 const nm=$('#dmnm');if(!nm)return;nm.textContent=w.n;dmCallPaint();const sub=[dmTel(p),w.ft==='admin'?'অ্যাডমিন':DM_TAG[w.ft]||'',w.fd].filter(Boolean).join(' · ');$('#dmsub').textContent=sub;
 const mine=l.filter(x=>x.me&&x.mid),last=mine.length?mine[mine.length-1].mid:'';
 fill('#dmstat',DM.full?'':DM.state==='fail'?'<button class="rtdot" data-act="dmReload" aria-label="আবার আনুন">↻ আবার আনুন</button>':'<div class="skel" aria-busy="true"><i></i><i></i><i></i></div>');
 const h=l.map((x,i)=>dmLine(x,l[i-1],last)).join('');if(h!==DM.html||!$('#dmlog').firstChild){DM.html=h;fill('#dmlog',h);if(low)scrollTo(0,document.documentElement.scrollHeight)}
 dmMark(p)}
PART.dmw=()=>{if(DM.to){dmBellPaint();dmTalk();dmGrow()}else dmPaint()};
// "দেখেছেন": only what is really on the screen of an open app
function dmMark(p){if(document.hidden||window.fnAway)return;const l=DM.items.filter(x=>x.f===p&&dmNew(x));if(!l.length)return;const mid=l.reduce((m,x)=>x.mid>m?x.mid:m,''),a=dmAuth(),old=DM.marks[p]||{s:'',c:''};if(!a)return;
 DM.marks[p]={...old,s:mid,at:Date.now()};DM.unread=dmCount();
 postJSON(DM_URL,{action:'seen',...a,with:p,mid},10000).then(r=>{if(!r.ok&&DM.marks[p]?.s===mid)DM.marks[p]={...DM.marks[p],s:old.s}}).catch(()=>{})}
LOAD.dmw=async()=>{clearTimeout(DM.timer);cwHide();if(!DM.to)return LOAD.inbox();if(!dmAuth())return;const p=DM.to.id;DM.hot=Date.now();DM.html='';DM.state='loading';if(!CNATIVE()&&!cpush.ready)cpushState().then(dmBellPaint);dmTalk(true);
 try{DM.state=await dmFetch(true)?'ok':'fail'}catch(e){DM.state='fail'}
 if(view!=='dmw'||DM.to?.id!==p)return;dmTalk(true);dmPoll();await dmTelLoad(p);if(view==='dmw'&&DM.to?.id===p)dmTalk()};
async function dmPoll(){clearTimeout(DM.timer);if(view!=='dmw'||!DM.to)return;const a=dmAuth(),p=DM.to.id;
 if(a&&DM.full&&!document.hidden&&!window.fnAway&&!DM.busy){DM.busy=true;
  try{const after=DM.items.reduce((m,x)=>x.mid>m?x.mid:m,''),r=await postJSON(DM_URL,{action:'talk',...a,with:p,after},10000);
   if(r.ok&&dmAuth()?.id===a.id){const have=new Set(DM.items.map(x=>x.mid)),l=dmIn(r.items).filter(x=>!have.has(x.mid));if(l.length)DM.hot=Date.now();DM.items.push(...l);if(DM_MID.test(r.seen||''))DM.peer[p]=r.seen;DM.unread=dmCount();const o=l.filter(x=>x.f!==p);if(o.length)dmBar(o);
    if(view==='dmw'&&DM.to?.id===p){const low=dmLow();dmTalk();if(!low&&l.some(x=>x.f===p))toast('নিচে নতুন বার্তা এসেছে')}}}catch(e){}DM.busy=false}
 else if(a&&!DM.full&&!document.hidden){try{if(await dmFetch(true)){DM.state='ok';dmTalk(true)}}catch(e){}}
 dmTick()}
// open conversation: every 4 s while it is lively (2 minutes), else 12 s; the list: every 20 s
function dmTick(){clearTimeout(DM.timer);if(view==='dmw'&&DM.to)DM.timer=setTimeout(dmPoll,Date.now()-DM.hot<120000?4000:12000);
 else if(view==='inbox'&&dmAuth())DM.timer=setTimeout(async()=>{if(!document.hidden&&!window.fnAway)try{if(await dmFetch(true)){DM.state='ok';dmPaint()}}catch(e){}dmTick()},20000)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='dmw'&&DM.to)dmPoll()});
addEventListener('resize',()=>{if(view==='dmw'&&DM.to&&document.activeElement?.id==='dmText')scrollTo(0,document.documentElement.scrollHeight)});
// one message: shown at once, then confirmed by the server; a lost one stays with a button to try again (cid: never twice)
async function dmPut(w,again){const a=dmAuth();if(!a)return toast('আগে প্রোফাইলে লগইন করুন');w.bad=false;dmTalk(true);DM.hot=Date.now();
 let r={};try{r=await postJSON(DM_URL,{action:'send',...a,to:w.to,tn:w.tn,text:w.text,sp:!!w.sp,cid:w.cid,...(again?{again:1}:{})},15000)}catch(e){}
 if(r.ok&&r.mid){DM.wait=DM.wait.filter(x=>x!==w);DM.sent.unshift({mid:r.mid,to:w.to,tn:w.tn,text:w.text,ph:PH_ANY.test(r.ph||'')?r.ph:'',t:Number(r.mid.slice(0,13)),at:Date.now()})}
 else if(r.status>=400&&r.status<500){DM.wait=DM.wait.filter(x=>x!==w);if(!w.sp&&!DM.draft[w.to]){DM.draft[w.to]=w.text;const t=$('#dmText');if(t&&DM.to?.id===w.to){t.value=w.text;dmGrow()}}
  toast(r.error&&/[া-৿]/.test(r.error)?r.error:r.status===401?'আবার লগইন করুন':r.status===404?'এই ব্যক্তিকে বার্তা পাঠানো যাচ্ছে না':'এখন হলো না, আবার চেষ্টা করুন')}
 else w.bad=true;
 dmTalk();dmTick()}
function dmAdd(text,sp){const p=DM.to.id,w={to:p,tn:dmWho(p).n,text,sp,t:Date.now(),cid:Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>b.toString(16).padStart(2,'0')).join('')};DM.wait.push(w);dmPut(w)}
// hold a message: copy / delete
function dmMenu(mid){const x=DM.to&&dmMsgs(DM.to.id).find(y=>y.mid===mid);if(!x)return;chatMenuClose();const d=document.createElement('div');d.id='cmenu';d.className='cmenu';
 d.innerHTML=`<div class="cm-back" data-act="chatMenuX"></div><div class="cm-box"><button class="cm-i" data-act="dmCopy" data-id="${mid}">📋 কপি করুন</button><button class="cm-i del" data-act="dmDel" data-id="${mid}">🗑 ${x.me?'সবার কাছ থেকে মুছুন':'মুছুন'}</button></div>`;document.body.appendChild(d);try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}}
{let tm=0,sx=0,sy=0;const at=t=>{const el=t.closest&&t.closest('#dmlog .msg');return el?el.dataset.mid:''};
 document.addEventListener('touchstart',e=>{const m=at(e.target);if(!m||e.target.closest('a,button'))return;sx=e.touches[0].clientX;sy=e.touches[0].clientY;clearTimeout(tm);tm=setTimeout(()=>dmMenu(m),480)},{passive:true});
 document.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientX-sx)+Math.abs(e.touches[0].clientY-sy)>10)clearTimeout(tm)},{passive:true});
 document.addEventListener('touchend',()=>clearTimeout(tm));document.addEventListener('touchcancel',()=>clearTimeout(tm));
 document.addEventListener('contextmenu',e=>{const m=at(e.target);if(m){e.preventDefault();dmMenu(m)}})}
Object.assign(INPUT,{dmt(el){if(DM.to)DM.draft[DM.to.id]=el.value;dmGrow();if(el.value.length>=DM_MAX)toast(`এক বার্তায় সর্বোচ্চ ${bn(DM_MAX)} অক্ষর`)}});
Object.assign(A,{
 dmWrite(e){if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন');const x=(view==='people'?PPL.items:view==='netw'?NW.items:DIR.items||[]).find(y=>y.id===e.dataset.id);if(!x)return;DM.to={id:x.id,n:x.n};go('dmw')},
 dmOpen(e){const p=e.dataset.id;if(!DM_ID.test(p))return;DM.to={id:p,n:dmWho(p).n};go('dmw')},
 dmSend(){const t=$('#dmText');if(!t||!DM.to)return;const text=t.value.trim();if(!text)return t.focus();if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন');
  t.value='';DM.draft[DM.to.id]='';dmGrow();t.focus();dmAdd(text,false)},
 dmAgain(e){const w=DM.wait.find(x=>x.cid===e.dataset.id);if(w&&w.bad)dmPut(w,true)},
 // no number yet: ask him for it in the conversation; his answer makes this button a direct call
 async dmCall(){if(!DM.to)return;if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন');const p=DM.to.id,n=dmWho(p).n;if(!dmTel(p)&&DM.tel[p]!=='no'){await dmTelLoad(p);if(DM.to?.id!==p||view!=='dmw')return;dmTalk()}
  const t=dmTel(p);if(t){const l=document.createElement('a');l.href='tel:'+t;document.body.appendChild(l);l.click();l.remove();return}
  if(DM.tel[p]!=='no')return toast('নেট সমস্যা, আবার চাপুন');
  if(dmMsgs(p).some(x=>x.me&&!x.bad&&x.text===DM_ASK))return toast('নম্বর চাওয়া হয়েছে। উনি দিলে এখান থেকেই কল করতে পারবেন।');
  askYesNo('dmask',{title:'নম্বর চাইবেন?',text:`${n} এখনো নম্বর দেখাননি। চাইলে উনি এক চাপে নম্বর দিতে পারবেন।`,yes:'হ্যাঁ, চাই',no:'না, থাক'},()=>{if(DM.to?.id===p)dmAdd(DM_ASK,false)})},
 dmPhone(){if(!DM.to)return;if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন');askYesNo('dmph',{title:'আপনার নম্বর পাঠাবেন?',text:`${dmWho(DM.to.id).n} আপনাকে কল করতে পারবেন।`,yes:'হ্যাঁ, পাঠান',no:'না, থাক'},()=>dmAdd('আমার মোবাইল নম্বর',true))},
 dmCopy(e){const x=DM.to&&dmMsgs(DM.to.id).find(y=>y.mid===e.dataset.id);chatMenuClose();if(x)chatCopyStr(x.text)},
 dmDel(e){const mid=e.dataset.id,x=DM.to&&dmMsgs(DM.to.id).find(y=>y.mid===mid);chatMenuClose();if(!x)return;
  askYesNo('dmdel',{title:'বার্তাটি মুছবেন?',text:x.me?'দুজনের কাছ থেকেই মুছে যাবে।':'শুধু আপনার কাছ থেকে মুছবে।',yes:'হ্যাঁ, মুছুন',no:'না, থাক',danger:true},async()=>{const a=dmAuth();if(!a)return;const r=await postJSON(DM_URL,x.me?{action:'unsend',...a,to:x.to,mid}:{action:'del',...a,mid},15000);if(!r.ok)return toast('এখন মোছা গেল না');DM.items=DM.items.filter(y=>y.mid!==mid);DM.sent=DM.sent.filter(y=>y.mid!==mid);dmTalk()})},
 dmClear(){if(!DM.to)return;const p=DM.to.id,l=dmMsgs(p).filter(x=>x.mid);if(!l.length)return toast('এখনো কোনো বার্তা নেই');
  askYesNo('dmclr',{title:'পুরো কথোপকথন মুছবেন?',text:'শুধু আপনার কাছ থেকে মুছবে।',yes:'হ্যাঁ, মুছুন',no:'না, থাক',danger:true},async()=>{const a=dmAuth(),mid=l[l.length-1].mid;if(!a)return;const r=await postJSON(DM_URL,{action:'clear',...a,with:p,mid},15000);if(!r.ok)return toast('এখন মোছা গেল না');DM.marks[p]={s:DM.marks[p]?.s||'',c:mid,at:Date.now()};DM.wait=DM.wait.filter(x=>x.to!==p);DM.unread=dmCount();if(view==='dmw')goDone('inbox')})},
 dmReload(){(LOAD[view]||LOAD.inbox)()}
});
