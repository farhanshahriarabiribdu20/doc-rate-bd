// ---------- রেট চ্যাট: গ্রুপ চ্যাটের মতো (WhatsApp/Messenger style); "❓ রেট জিজ্ঞাসা" দিলে প্রশ্ন হিসেবে সবাইকে জানায় ----------
// /api/rate-submissions?chat=1 (Supabase only). Polled every 8 s while the screen is open and the app is in front;
// after the first load only newer messages are asked for (&after=<id>), so an idle room costs almost nothing.
const CHAT={items:[],tally:{},rxT:{},photo:'',cursor:'',state:'idle',enabled:true,q:false,editName:false,re:'',text:'',name:'',sending:false,timer:0,tab:'all',topic:'rate',pin:null,myd:false,thread:'',newN:0,rcOpen:false,flt:'all',pres:null,rc:{k:'broiler',p:'',d:''}};
// topics: every message belongs to one (old messages without one are rate talk). The list is filtered on the phone.
const TOPICS=[['rate','রেট'],['dis','রোগ'],['feed','ফিড'],['sell','কেনাবেচা'],['other','অন্যান্য']],TLAB=Object.fromEntries(TOPICS);
const EXAMPLE={rate:'যেমন: নরসিংদীতে আজ ব্রয়লারের রেট কত?',dis:'যেমন: মুরগি ঝিমাচ্ছে আর সবুজ পায়খানা করছে, কী করব?',feed:'যেমন: ব্রয়লার স্টার্টার ফিডের দাম এখন কত?',sell:'যেমন: ২০০ ব্রয়লার বিক্রি হবে, কোথায় ভালো দাম পাব?',other:'যেমন: শীতে শেডের তাপমাত্রা কীভাবে ঠিক রাখেন?'};
const curTopic=()=>CHAT.tab==='all'?CHAT.topic:CHAT.tab;
// the profile name is the chat name (no separate name to type)
const pfChatName=()=>{try{const n=String((JSON.parse(localStorage.getItem('fn_pf')||'null')||{}).name||'').replace(/\s+/g,' ').trim().slice(0,30);return n&&!badName(n)?n:''}catch(e){return ''}};
// "📊 দর দিন": kind, label, unit
const RCK=[['broiler','ব্রয়লার','kg'],['sonali','সোনালি','kg'],['color','কালার','kg'],['layer','লাল লেয়ার','kg'],['egg','ডিম','hali'],['docb','ব্রয়লার বাচ্চা','pc'],['docs','সোনালি বাচ্চা','pc'],['docl','লেয়ার বাচ্চা','pc']];
const RCL=Object.fromEntries(RCK.map(k=>[k[0],k])),RCU={kg:'কেজি',pc:'পিস',hali:'হালি'};
// what a price can really be (typing mistakes: 1200 for 120); same numbers as RC_RANGE in api/_chat.js
const CMAX=1000; // longest message, same as MAX_TEXT in api/_chat.js
// the box grows with the text (a pasted message must be readable), then it scrolls inside
const cGrow=()=>{const t=$('#ctext');if(!t)return;t.style.height='auto';const h=Math.max(150,Math.min(240,innerHeight*.4));t.style.height=Math.min(h,t.scrollHeight)+'px';t.style.overflowY=t.scrollHeight>h?'auto':'hidden'};
const cForm=()=>{fill('#cform',chatForm());cGrow()};
addEventListener('resize',()=>{if(view==='rchat')cGrow()});
const SHOW_CHAT_RC=false; // the "+" button with the rate card (owner, 30 Dec 2026: off)
const RCR={broiler:[60,400],sonali:[100,600],color:[80,600],layer:[80,600],egg:[16,100],docb:[3,200],docs:[3,200],docl:[3,200]},rcSane=c=>{const r=RCR[c.k];return !!r&&c.p>=r[0]&&c.p<=r[1]};
const rcText=r=>`📊 ${r.d} · ${RCL[r.k][1]} ${bn(r.p)} টাকা/${RCU[RCL[r.k][2]]}`;
const QUICK=['📈 বাড়বে','📉 কমবে','➖ একই থাকবে'];
const repliesTo=id=>CHAT.items.filter(m=>m.re===id);
const shownList=()=>CHAT.flt==='pin'&&!CHAT.thread?chatPins().map(p=>CHAT.items.find(m=>m.id===p.id)||p).sort((a,b)=>a.t-b.t):CHAT.items.filter(m=>CHAT.thread?(m.id===CHAT.thread||m.re===CHAT.thread):((CHAT.tab==='all'||m.c===CHAT.tab)&&fltOk(m)));
// filters (owner, 11 Dec 2026): everything / only questions / questions nobody answered yet / only rate cards. Phone side only.
const FLTS=[['all','সব'],['q','প্রশ্ন'],['open','উত্তর বাকি'],['pin','পিন করা']];
// pinned messages (owner, 25 Dec 2026): each person's own, kept on this phone as a copy (max 50), so they stay after the chat's 7 days. No requests.
const chatPins=()=>{try{const l=JSON.parse(localStorage.getItem('fn_chat_pins'));return Array.isArray(l)?l.filter(m=>m&&/^m-\d{13}-[a-f0-9]{6}$/.test(m.id)&&typeof m.text==='string').map(m=>({...m,rx:{},rc:m.rc&&RCL[m.rc.k]?m.rc:null,img:Date.now()-m.t<7*864e5&&/^https:\/\//.test(m.img||'')?m.img:''})):[]}catch(e){return []}};
const pinSave=l=>{try{localStorage.setItem('fn_chat_pins',JSON.stringify(l.slice(-50)));return true}catch(e){return false}};
const isPin=id=>chatPins().some(p=>p.id===id),chatOne=id=>CHAT.items.find(x=>x.id===id)||chatPins().find(x=>x.id===id);
// a question = a sentence that ends with "?" and is more than a greeting ("কেমন আছেন?"), or one that clearly asks without the sign (caAsks in
// chatask.js, owner, 1 Jan 2027: farmers do not type "?"); the word "প্রশ্ন" alone is not enough
const GREET_RE=/^[\s,.!।]*(আসসালামু?\s*আলাইকুম|সালাম|হাই|হ্যালো|hi|hello|ভাই(য়া|েরা|রা|জান)?|আপু|স্যার|সবাই|সবার|আপনারা|আপনি|আপনাদের|আপনার|তুমি|কেমন|আছেন|আছো|আছ|কি|কী|খবর|অবস্থা|সব|ভালো|তো|ভাল|kemon|achen|acho|bhai|vai|ki|khobor|obostha|sobai|apnara|valo|[\s,.!।])+$/i;
const isAsk=t=>(String(t||'').match(/[^।!\n?？]+[?？]?/g)||[]).some(x=>/[?？]/.test(x)&&x.replace(/[?？]/g,'').trim().length>1&&!GREET_RE.test(x.replace(/[?？]/g,''))||caAsks(x));
const qOf=m=>!m.re&&!m.mod&&!m.rc&&isAsk(m.text); // worked out on the phone, so older messages count too
const isOpenQ=m=>m.q&&!m.dn&&!CHAT.items.some(x=>x.re===m.id)&&!caDone(m);
function fltOk(m){const f=CHAT.flt;return f==='q'?m.q:f==='open'?isOpenQ(m):true}
// profile type tag next to the name (only what the server checked against the sender's profile; "company" is open to everybody, so no tag)
const PTL={farmer:'খামারি',dealer:'ডিলার',paikar:'পাইকার',admin:'অ্যাডমিন'};
// today's rates from the rate cards people sent in the chat: the latest card of each person per kind, shown as the middle value
function chatRates(){const today=chatDayKey(Date.now()),by={};
 for(const m of CHAT.items){if(!m.rc||!RCL[m.rc.k]||!rcSane(m.rc)||chatDayKey(m.t)!==today)continue;const o=by[m.rc.k]||(by[m.rc.k]={});o[m.who||m.name]=m.rc.p}
 return RCK.filter(k=>by[k[0]]).map(k=>{const v=Object.values(by[k[0]]).sort((a,b)=>a-b),n=v.length,med=n%2?v[(n-1)/2]:(v[n/2-1]+v[n/2])/2;return {k:k[0],name:k[1],unit:RCU[k[2]],med:Math.round(med*10)/10,lo:v[0],hi:v[n-1],n}})}
function chatBars(){if(CHAT.thread)return `<button class="chip on" data-act="chatThreadX">← সব মেসেজ</button>`;
 const rs=chatRates(),open=CHAT.items.filter(isOpenQ).length;
 const strip=rs.length?`<div class="crw rstrip" aria-label="আজকের দর">${rs.map(r=>`<div class="rs"><span>${esc(r.name)}</span><b>${bn(r.med)}</b><small>${r.lo!==r.hi?bn(r.lo)+'–'+bn(r.hi)+' · ':''}${bn(r.n)} জন</small></div>`).join('')}</div>`:'';
 const flt=`<div class="crw cflt"><button class="chip csico" data-act="csGo" aria-label="চ্যাটে খুঁজুন">${SV('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/>',18)}</button>${FLTS.map(f=>`<button class="chip ${CHAT.flt===f[0]?'on':''}" data-act="chatFlt" data-id="${f[0]}" aria-pressed="${CHAT.flt===f[0]}">${f[1]}${f[0]==='open'&&open?` <i>${bn(open)}</i>`:''}</button>`).join('')}</div>`;
 return strip+flt}
// the phone remembers the newest message it has shown, so the rate screens can say how many are new
function chatSeen(){const l=CHAT.items.filter(m=>!m.pending);if(!l.length)return;try{localStorage.setItem('fn_chat_seen',l[l.length-1].id)}catch(e){}if(typeof paintUnread==='function')paintUnread();seenSend()}
// "দেখেছেন": this phone tells the server up to which message it has shown (one small doc per phone, at most one send per 8 s, only when the newest message changed),
// and reads everybody's marks (every ~20 s while the chat is open and you have a message in it). Your own message then says how many others have seen it.
function seenSend(){const l=CHAT.items.filter(m=>!m.pending);if(!l.length||document.hidden||view!=='rchat')return;const id=l[l.length-1].id;if(id===CHAT.sentSeen)return;
 if(Date.now()-(CHAT.seenSentAt||0)<8000){clearTimeout(CHAT.seenT);CHAT.seenT=setTimeout(seenSend,8000);return}
 CHAT.sentSeen=id;CHAT.seenSentAt=Date.now();postJSON(CHAT_URL,{action:'seen',id,dev:chatDev(),name:CHAT.name||''},8000).then(r=>{if(!r.ok&&CHAT.sentSeen===id)CHAT.sentSeen=''}).catch(()=>{CHAT.sentSeen=''})}
async function seenLoad(){try{const {r,j}=await request(CHAT_URL+'&seen=1',{},8000);if(!r.ok||!j||!j.success||!Array.isArray(j.list))return;const m={};
  for(const e of j.list)if(e&&/^[a-f0-9]{8}$/.test(e.w||'')&&/^m-\d{13}-[a-f0-9]{6}$/.test(e.id||''))m[e.w]={id:e.id,n:txt(e.n,30)};
  const was=JSON.stringify(CHAT.seen||{}),now=JSON.stringify(m);CHAT.seen=m;if(was!==now&&view==='rchat')PART.rchat()}catch(e){}}
// other phones whose mark is at or after this message (ids sort by time)
const seenBy=m=>{const me=chatWho();return Object.entries(CHAT.seen||{}).filter(([w,v])=>w!==me&&v.id>=m.id)};
function seenTag(m){if(m.pending)return `<span class="seenb">পাঠানো হচ্ছে…</span>`;const l=seenBy(m);return l.length?`<button class="seenb on" data-act="chatSeenWho" data-id="${m.id}" aria-label="কারা দেখেছেন">✓✓ ${bn(l.length)} জন দেখেছেন</button>`:'<span class="seenb">✓ পাঠানো হয়েছে</span>'}
try{CHAT.name=localStorage.getItem('fn_chat_name')||''}catch(e){}
const chatWho=()=>{try{return localStorage.getItem('fn_chat_who')||''}catch(e){return ''}};
// this phone's own notification topic (APK 29+): an answer to my message is told only to me, at once
async function chatOwnTopic(){let w=chatWho();if(!w)try{w=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('fn-chat:'+chatDev()))).slice(0,4),b=>b.toString(16).padStart(2,'0')).join('')}catch(e){} // a phone that never wrote in the chat has the same mark
 if(window.FNApp&&typeof FNApp.setTopic==='function'&&/^[0-9a-f]{8}$/.test(w))try{FNApp.setTopic('u-'+w,!noteOff())}catch(e){}}
// bell off = off for everything. The Android side only leaves the chat, so the phone joins "u-mute-all" (api/_fcm.js leaves it out) and leaves its personal topics.
const noteOff=()=>{try{return localStorage.getItem('fn_notif_pref')==='off'}catch(e){return false}};
function noteMute(){if(!window.FNApp||typeof FNApp.setTopic!=='function')return;try{if(typeof FNApp.setMute==='function')FNApp.setMute(noteOff());FNApp.setTopic('u-mute-all',noteOff());chatOwnTopic();const p=localStorage.getItem('fn_dm_topic');if(p)FNApp.setTopic('u-'+p,!noteOff())}catch(e){}}
setTimeout(noteMute,3000);
const myVotes=()=>{try{return JSON.parse(localStorage.getItem('fn_chat_votes'))||{}}catch(e){return {}}};
const chatDev=()=>{try{let id=localStorage.getItem('fn_app_uid');if(!/^[a-z0-9]{16,40}$/.test(id||'')){id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('fn_app_uid',id)}return id}catch(e){return ''}};
const CHAT_URL='/api/rate-submissions?chat=1';
V.rchat=()=>head('ফসল নেক্সা লাইভ চ্যাট','chat','rates','').replace('</header>',`<div id="cact">${presPill()}</div></header>`)+`<main class="chatmain">
<div id="cpush"></div><div id="cpin"></div><div id="ctabs" class="ctabs"></div><div id="cstat"></div><div id="clist" class="chat"></div><div id="cform"></div></main>`;
const chatClock=t=>{const d=new Date(t+6*3600e3),h=d.getUTCHours(),mn=d.getUTCMinutes(),p=h<4?'রাত':h<6?'ভোর':h<12?'সকাল':h<15?'দুপুর':h<18?'বিকাল':h<20?'সন্ধ্যা':'রাত';return `${p} ${bn((h%12)||12)}:${bn(String(mn).padStart(2,'0'))}`};
const chatDayKey=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'});
const chatDay=t=>{const k=chatDayKey(t);return k===chatDayKey(Date.now())?'আজ':k===chatDayKey(Date.now()-864e5)?'গতকাল':new Date(t).toLocaleDateString('bn-BD',{timeZone:'Asia/Dhaka',day:'numeric',month:'long'})};
const chatHue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
const RX=['👍','❤','😂','😮','🙏'];
const myRx=()=>{try{return JSON.parse(localStorage.getItem('fn_chat_rx')||'{}')||{}}catch(e){return{}}};
// phone numbers inside a message can be tapped to call (links stay refused by the server)
function chatText(t){const bnD='০১২৩৪৫৬৭৮৯',e=String(t).replace(/[০-৯]/g,c=>bnD.indexOf(c)),re=/(?:\+?88)?(01[3-9]\d{8})(?!\d)/g;let out='',i=0,m; // no look-behind: iPhones before iOS 16.4 cannot read it and the whole page stayed empty
 while((m=re.exec(e))){if(m.index&&/\d/.test(e[m.index-1])){re.lastIndex=m.index+1;continue}out+=esc(String(t).slice(i,m.index))+`<a class="tel" href="tel:${m[1]}" data-nolink="1">${esc(String(t).slice(m.index,m.index+m[0].length))}</a>`;i=m.index+m[0].length}
 return out+esc(String(t).slice(i))}
function rxBar(m){const c=CHAT.rxT[m.id]||m.rx||{},mine=myRx()[m.id]||'',ks=RX.filter(k=>c[k]);return ks.length?`<div class="rxs">${ks.map(k=>`<button class="rx ${mine===k?'on':''}" data-act="chatReact" data-id="${m.id}" data-e="${k}">${k} ${bn(c[k])}</button>`).join('')}</div>`:''}
const CI={plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
 cam:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.6A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.2.4L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/></svg>',
 send:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21 12 3.4 3.6l.1 6.5L15 12 3.5 13.9z"/></svg>',
 dm:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4 3.5V17h0A2.5 2.5 0 0 1 4 14.5z"/><path d="M8.5 9h7M8.5 12h4.5"/></svg>',
 reply:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v3"/></svg>'};
// who is active: other phones' last app signal (GET ?chat=1&presence=1, edge cached 30 s, no writes). Green = seen in the last 5 minutes.
const PRES_ON=300;
function presAge(w){const P=CHAT.pres;if(!P||!w)return -1;const a=P.m[w];return a==null?-1:a+(Date.now()-P.at)/1000}
function presAgo(a){if(a<0)return 'কিছুদিন আগে';const m=Math.floor(a/60);if(m<1)return 'এইমাত্র';if(m<60)return bn(m)+' মিনিট আগে';const h=Math.floor(m/60);if(h<24)return bn(h)+' ঘণ্টা আগে';return bn(Math.floor(h/24))+' দিন আগে'}
function presBadge(m){if(m.mod)return '<span class="pdot on" title="এখন অ্যাক্টিভ"></span>';const a=presAge(m.who),on=a>=0&&a<=PRES_ON;return `<span class="pdot ${on?'on':''}"></span><small class="pst ${on?'on':''}">${on?'এখন অ্যাক্টিভ':presAgo(a)+' অ্যাক্টিভ ছিলেন'}</small>`}
const presOn=()=>{const P=CHAT.pres;if(!P)return 0;const me=chatWho();return Object.entries(P.m).filter(([w,a])=>w!==me&&a+(Date.now()-P.at)/1000<=PRES_ON).length+1};
// top right, beside the menu: active now + everybody; a tap opens the list (people.js)
const presPill=()=>{const n=presOn(),t=NW.cnt&&NW.cnt.total;return n||t?`<button data-go="people" aria-label="কে কে অ্যাক্টিভ আছেন">${n?`<b><i></i>${bn(n)} অ্যাক্টিভ</b>`:''}${t?`<small>মোট ${bn(t)} জন</small>`:''}</button>`:''};
function presPaint(){if(view==='rchat')fill('#cact',presPill())}
async function presLoad(){try{const {r,j}=await request(CHAT_URL+'&presence=1',{},8000);if(!r.ok||!j||!j.success||!Array.isArray(j.list))return;const m={};for(const e of j.list)if(Array.isArray(e)&&typeof e[0]==='string'&&e[1]>=0)m[e[0].slice(0,8)]=e[1];CHAT.pres={m,at:Date.now()};presPaint();if(view==='rchat'&&$('#clist')&&CHAT.items.length)fill('#clist',chatList())}catch(e){}}
const SV=(d,w=13)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const PIN_SVG=SV('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',12),PH_SVG=SV('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',15);
const TACK=SV('<path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8"/>',13);
const QSV=[SV('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',15),SV('<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',15),SV('<path d="M5 12h14"/>',15)];
function chatTel(m){const ph=PH_ANY.test(m.ph||'')?m.ph:'';return ph?`<button class="telbtn" data-act="showTel" data-ph="${ph}" aria-label="ফোন নম্বর দেখুন">${PH_SVG}</button>`:''}
function chatMeta(m){const dt=m.dt?esc(String(m.dt).slice(0,60)):'',p=presBadge(m);return dt||p?`<div class="mm">${dt?`<span class="mdt">${PIN_SVG}${dt}</span>`:''}${p}</div>`:''}
function chatBody(m,par){const qi=par?QUICK.indexOf(m.text):-1;if(qi>=0)return `<p class="qa k${qi}">${QSV[qi]}${esc(m.text.replace(/^\S+\s+/,''))}</p>`;return m.text?`<p>${chatText(m.text)}</p>`:''}
function chatLine(m,byId,cont){const mine=m.pending||(m.who&&m.who===chatWho()),par=m.re&&byId.get(m.re);
 const pic=mine?'':cont?'<span class="mav sp"></span>':av(m.name,'mav',m.mod?'':avKey(m));
 return `<div class="crow ${mine?'me':''} ${cont?'cont':''}">${pic}<div class="msg ${mine?'me':''} ${m.q?'ask':''} ${m.mod||m.pt==='admin'?'adm':''}" id="m-${m.id}">${mine?(m.q||m.pt==='admin'&&!cont?`<div class="mh2">${m.pt==='admin'?ADMB:''}${m.q?'<em class="newb ask">প্রশ্ন</em>':''}</div>`:''):`<div class="mh2"><b class="nm" style="color:hsl(${chatHue(m.name)} 55% 30%)">${esc(m.name)}</b>${ptTag(PTL,m.pt,'ptag '+m.pt,m.mod)}${m.q?'<em class="newb ask">প্রশ্ন</em>':''}${chatTel(m)}</div>${chatMeta(m)}`}
 ${par?`<div class="quote"><b>${esc(par.name)}</b><span>${esc(par.text||'ছবি')}</span></div>`:''}${m.img?`<img class="cimg" loading="lazy" src="${esc(m.img)}" alt="ছবি" data-act="chatPic" data-src="${esc(m.img)}">`:''}${m.rc&&RCL[m.rc.k]?`<div class="rcard"><span class="rcd">📍 ${esc(m.rc.d)}</span><b>${esc(RCL[m.rc.k][1])}</b><strong>${bn(m.rc.p)} <small>টাকা/${RCU[RCL[m.rc.k][2]]}</small></strong></div>`:chatBody(m,par)}
 <div class="mf2">${mine?seenTag(m):''}${!mine&&m.pid?`<button class="reply dmb" data-act="chatDm" data-id="${m.id}" aria-label="ব্যক্তিগত চ্যাট">${CI.dm}</button>`:''}<button class="reply" data-act="chatReply" data-id="${m.id}" aria-label="জবাব দিন">${CI.reply}</button>${CHAT.pinned&&CHAT.pinned.has(m.id)?`<span class="cpinm" role="img" aria-label="পিন করা">${TACK}</span>`:''}${m.ed?'<small class="edt">এডিট করা</small>':''}<small class="tm">${chatClock(m.t)}</small></div>${rxBar(m)}${m.q?caCard(m)+chHelp(m)+qBar(m,mine):''}</div></div>`}
function qBar(m,mine){const rs=repliesTo(m.id),me=chatWho(),done=rs.some(r=>r.who&&r.who===me);
 const cnt=rs.length&&CHAT.thread!==m.id?`<button class="qcount" data-act="chatThread" data-id="${m.id}">💬 ${bn(rs.length)} টি উত্তর দেখুন</button>`:'';
 const qk=''; // quick-answer buttons (বাড়বে / কমবে / একই থাকবে) removed, owner 12 Dec 2026
 const st=rs.length?`<span class="qst ok">✅ উত্তর হয়েছে</span>`:m.dn||caDone(m)?'':`<span class="qst wait">⏳ উত্তর বাকি</span>${!m.pending&&/^m-/.test(m.id)&&(mine||admOn())?`<button class="qdone" data-act="chatDone" data-id="${m.id}">✓ শেষ করুন</button>`:''}`;
 return st+cnt+qk}
function chatList(){CHAT.pinned=new Set(chatPins().map(p=>p.id));const byId=new Map(CHAT.items.map(m=>[m.id,m]));let prev='',pm=null;
 return shownList().map(m=>{const d=chatDayKey(m.t),sep=d!==prev?`<div class="dsep"><span>${chatDay(m.t)}</span></div>`:'';prev=d;
  const cont=!sep&&pm&&pm.who&&pm.who===m.who&&!!pm.mod===!!m.mod&&m.t-pm.t<3e5&&!m.re&&!m.q&&!pm.q;pm=m;return sep+chatLine(m,byId,cont)}).join('')}
// others can check an answer: "ঠিক আছে" / "ভুল". Only answers (replies) can be checked, never your own.
function voteBar(m,mine){if(!m.re)return '';const t=CHAT.tally[m.id]||{up:m.up||0,down:m.down||0},mv=myVotes()[m.id]||0;
 const badge=t.up>=3&&t.up>=2*t.down?'<em class="newb ok">বেশি জন ঠিক বলেছেন</em>':t.down>=3&&t.down>t.up?'<em class="newb bad">সন্দেহজনক, যাচাই করে নিন</em>':'';
 if(mine)return !(t.up||t.down)?'':`<div class="votes"><small>${bn(t.up)} জন ঠিক · ${bn(t.down)} জন ভুল বলেছেন</small>${badge}</div>`;
 return `<div class="votes"><button class="small ${mv===1?'on':''}" data-act="chatVote" data-id="${m.id}" data-v="1" aria-pressed="${mv===1}">✅ ঠিক আছে ${t.up?bn(t.up):''}</button><button class="small ${mv===-1?'bad':''}" data-act="chatVote" data-id="${m.id}" data-v="-1" aria-pressed="${mv===-1}">❌ ভুল ${t.down?bn(t.down):''}</button>${badge}</div>`}
function chatForm(){const r=CHAT.re&&CHAT.items.find(m=>m.id===CHAT.re),pn=pfChatName();if(pn){CHAT.name=pn;CHAT.editName=false}
 if(!CHAT.name.trim()&&!CHAT.nameTried){CHAT.nameTried=1;try{const pn=String((JSON.parse(localStorage.getItem('fn_pf')||'null')||{}).name||'').trim().split(/\s+/).filter(x=>!/^(md\.?|মোঃ|মো:|মোহাম্মদ)$/i.test(x))[0]||'';if(pn&&!badName(pn))CHAT.name=pn}catch(e){}}
 const hasName=!!CHAT.name.trim()&&!CHAT.editName,opt=CHAT.rcOpen&&!CHAT.re||CHAT.editName;
 const ed=CHAT.ed&&CHAT.items.find(m=>m.id===CHAT.ed);
 return `${ed?`<div class="replying">✏ মেসেজ এডিট করছেন<button class="x" data-act="chatEditX" aria-label="বাতিল">${IC_X}</button></div>`:''}${r?`<div class="replying">↪ ${esc(r.name)}-কে জবাব: ${esc(r.text.slice(0,60))}<button class="x" data-act="chatNoReply" aria-label="বাতিল">${IC_X}</button></div>`:''}
 <div class="cbar">
 ${CHAT.rcOpen&&!CHAT.re?rcPanel():''}
 ${hasName?'':`<input id="cnamein" class="cnamein" data-input="cname" maxlength="30" value="${esc(CHAT.name)}" placeholder="আপনার নাম লিখুন (সবাই দেখবে)" aria-label="আপনার নাম">`}
 ${CHAT.photo?`<div class="cph"><img src="${esc(CHAT.photo)}" alt="বাছাই করা ছবি"><button class="x" data-act="chatDrop" aria-label="ছবি সরান">${IC_X}</button></div>`:''}<div class="cin">${SHOW_CHAT_RC?`<button class="cplus ${opt?'on':''}" data-act="chatMore" aria-label="আরও অপশন" aria-expanded="${!!opt}">${CI.plus}</button>`:''}<div class="cpill"><textarea id="ctext" rows="1" class="plain chatin" data-input="ctext" maxlength="${CMAX}" placeholder="মেসেজ লিখুন…" aria-label="মেসেজ">${esc(CHAT.text)}</textarea><label class="cam" aria-label="ছবি দিন">${CI.cam}<input type="file" accept="image/*" data-change="chatphoto" hidden></label></div><button class="csendbtn" data-act="chatSend" id="csend" aria-label="পাঠান">${CHAT.sending?'…':CI.send}</button></div>${hp}</div>`}
function rcPanel(){const r=CHAT.rc;if(!r.d)r.d=myDistrict();const u=RCU[RCL[r.k][2]];
 return `<div class="rcpanel"><button class="x rcx" data-act="chatRc" aria-label="বন্ধ করুন">${IC_X}</button><div class="rcrow"><select data-input="rck" aria-label="কিসের দর">${RCK.map(k=>`<option value="${k[0]}" ${r.k===k[0]?'selected':''}>${k[1]}</option>`).join('')}</select><select data-input="rcd" aria-label="জেলা"><option value="">জেলা বাছুন</option>${DISTRICTS.map(d=>`<option ${r.d===d?'selected':''}>${d}</option>`).join('')}</select></div>
 <div class="rcrow"><input id="rcp" inputmode="decimal" maxlength="7" autocomplete="off" data-input="rcp" value="${esc(r.p)}" placeholder="দাম (টাকা/${u})" aria-label="দাম"><button class="btn" data-act="chatRcSend">পাঠান</button></div></div>`}
// ---- phone notifications for the chat (browser / installed web app; the Android APK's WebView has no web push) ----
const CPUSH_OK=()=>!window.FNApp&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const cpush={on:false,busy:false,denied:false,ready:false};
const b64u=s=>Uint8Array.from([...atob((s+'='.repeat((4-s.length%4)%4)).replace(/-/g,'+').replace(/_/g,'/'))].map(c=>c.charCodeAt(0)));
const swReg=()=>Promise.race([navigator.serviceWorker.ready,new Promise((_,j)=>setTimeout(()=>j(0),6000))]);
async function cpushState(){if(!CPUSH_OK())return;cpush.denied=Notification.permission==='denied';
 try{const reg=await swReg();cpush.on=!!(await reg.pushManager.getSubscription())&&localStorage.getItem('fn_chat_push')==='1'}catch(e){cpush.on=false}cpush.ready=true;paintPush()}
// Android APK: no web push, the phone checks the room itself about every 20 minutes (NewsJob) once this is on
const CNATIVE=()=>!!(window.FNApp&&FNApp.setChat&&FNApp.chatState);
const CFAST=()=>!!(window.FNApp&&typeof FNApp.setFast==='function'&&typeof FNApp.fastState==='function'); // APK 20+
window.fnChatPaint=()=>{if(view==='rchat')paintPush()};
// one bell, only in the side menu (owner, 6 Dec 2026): tap = chat notifications on, tap again = off. Nothing on the chat screen itself.
const notifIsOn=()=>CNATIVE()?FNApp.chatState()==='on':!!cpush.on;
const notifCan=()=>CNATIVE()||CPUSH_OK();
function refreshBell(){const b=document.getElementById('drBell');if(!b)return;const on=notifIsOn();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.innerHTML=on?IC_BELL:IC_BELL_OFF;b.disabled=!!cpush.busy}
function paintNative(){refreshBell()}
function paintPush(){refreshBell()}
async function chatPushToggle(){if(CNATIVE()){const on=FNApp.chatState()==='on';FNApp.setChat(chatDev(),!on);paintNative();return}if(cpush.busy)return;cpush.busy=true;paintPush();
 try{const reg=await swReg();let sub=await reg.pushManager.getSubscription();
  if(cpush.on){if(sub){await postJSON('/api/gallery?push=1',{action:'unsubscribe',sub:{endpoint:sub.endpoint}});await sub.unsubscribe()}localStorage.removeItem('fn_chat_push');cpush.on=false;toast('নোটিফিকেশন বন্ধ হয়েছে')}
  else{const ask=Notification.permission==='granted'?'granted':IOS?await Notification.requestPermission():''; // Safari only asks right at the tap, not after a request
   const cfg=await getJSON('/api/gallery?push=1').catch(()=>null);if(!cfg||!cfg.enabled||!cfg.publicKey)throw 'নোটিফিকেশন এখনো চালু করা হয়নি';
   const perm=ask||Notification.permission==='granted'?ask||'granted':await Notification.requestPermission();cpush.denied=perm==='denied';
   if(perm!=='granted')throw 'অনুমতি দেওয়া হয়নি';
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(cfg.publicKey)});
   const r=await postJSON('/api/gallery?push=1',{action:'subscribe',sub:sub.toJSON(),kinds:IOS?['chat','doc','ready','news']:['chat'],dev:chatDev()});
   if(!r.ok)throw r.error||'চালু করা যায়নি, আবার চেষ্টা করুন';localStorage.setItem('fn_chat_push','1');cpush.on=true;toast('নোটিফিকেশন চালু হয়েছে')}}
 catch(e){if(typeof e==='string')toast(e);else toast('চালু করা যায়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।')}
 cpush.busy=false;paintPush()}
addEventListener('hashchange',()=>{if(location.hash==='#rchat'){history.replaceState(null,'',location.pathname);go('rchat')}});
// opened as /app#rchat (tools page bottom bar, notifications): app.js boots before this module defines the screen
if(location.hash==='#rchat'){history.replaceState(null,'',location.pathname);setTimeout(()=>go('rchat'),0)}
PART.rchat=()=>{paintPush();
 fill('#cpin',CHAT.pin?`<div class="pinned">📌 <b>অ্যাডমিনের নোটিশ</b><p>${esc(CHAT.pin.text)}</p></div>`:'');
 fill('#ctabs',CHAT.enabled?chatBars():'');
 fill('#cstat',CHAT.state==='fail'&&!CHAT.items.length?'<button class="rtdot" data-act="chatLoad" aria-label="আবার আনুন">↻ আবার আনুন</button>':'');
 if(!CHAT.enabled){fill('#clist','');return fill('#cform','<div class="card">লাইভ চ্যাট এখন চালু নেই। পরে আবার দেখুন।</div>')}
 const byId=new Map(CHAT.items.map(m=>[m.id,m]));
 const near=innerHeight+scrollY>document.body.scrollHeight-160;
 const shownItems=shownList();
 fill('#clist',shownItems.length?chatList():(CHAT.state==='ok'?`<div class="chat-empty">${img('chat')}<b>${CHAT.flt==='all'&&!CHAT.thread?'প্রথম মেসেজটি আপনিই লিখুন':CHAT.flt==='pin'?'মেসেজ চেপে ধরে পিন করুন':'এখানে কিছু নেই'}</b></div>`:''));
 if(view==='rchat'&&!document.hidden)chatSeen();
 if(!$('#ctext'))cForm();
 if(near&&CHAT.fresh){CHAT.fresh=false;CHAT.newN=0;scrollTo(0,document.body.scrollHeight)}else if(!near)CHAT.fresh=false;paintJump()};
function paintJump(){let b=document.getElementById('cjump');if(view!=='rchat'||!CHAT.newN){if(b)b.remove();return}
 if(!b){b=document.createElement('button');b.id='cjump';b.className='cjump';b.dataset.act='chatJump';document.body.appendChild(b)}b.textContent=`↓ ${bn(CHAT.newN)} টি নতুন মেসেজ`}
addEventListener('scroll',()=>{if(view==='rchat'&&CHAT.newN&&innerHeight+scrollY>document.body.scrollHeight-160){CHAT.newN=0;paintJump()}},{passive:true});
async function chatLoad(bust){if(CHAT.busy||!CHAT.enabled)return;CHAT.busy=true;const last=CHAT.cursor;
 if(!CHAT.items.length){CHAT.state='loading';PART.rchat()}
 try{const {r,j}=await request(CHAT_URL+(last?'&after='+encodeURIComponent(last):'')+(bust?'&n='+Date.now():''),{},10000);if(!r.ok||!j||!j.success)throw 0;
  if(j.enabled===false){CHAT.enabled=false;CHAT.state='ok';return PART.rchat()}
  const raw=arr(j.items).filter(m=>/^m-\d{13}-[a-f0-9]{6}$/.test(m.id));
  if(raw.length)CHAT.cursor=raw[raw.length-1].id;
  for(const e of raw)if(e.del&&/^m-\d{13}-[a-f0-9]{6}$/.test(e.m||'')){CHAT.items=CHAT.items.filter(x=>x.id!==e.m);if(isPin(e.m))pinSave(chatPins().filter(x=>x.id!==e.m))}
  for(const e of raw)if(e.edit&&/^m-\d{13}-[a-f0-9]{6}$/.test(e.m||'')){const x=CHAT.items.find(y=>y.id===e.m);if(x&&e.dn)x.dn=true;else if(x){x.text=txt(e.text,CMAX);x.ed=true;x.q=qOf(x)}}
  for(const e of raw)if(e.react&&/^m-\d{13}-[a-f0-9]{6}$/.test(e.m||''))CHAT.rxT[e.m]=Object.fromEntries(RX.filter(k=>e.r&&e.r[k]).map(k=>[k,pos(e.r[k])]));
  for(const e of raw)if(e.vote&&/^m-\d{13}-[a-f0-9]{6}$/.test(e.m||''))CHAT.tally[e.m]={up:pos(e.up),down:pos(e.down)};
  if(!last)CHAT.pin=j.pin&&typeof j.pin.text==='string'&&j.pin.text?{text:txt(j.pin.text,600)}:null;
  const add=raw.filter(m=>!m.vote&&!m.react&&!m.del&&!m.edit).map(m=>({ed:m.ed===true,dn:m.dn===1,img:/^https:\/\//.test(m.img||'')?txt(m.img,300):'',rx:m.rx&&typeof m.rx==='object'?Object.fromEntries(RX.filter(k=>m.rx[k]).map(k=>[k,pos(m.rx[k])])):{},c:TLAB[m.c]?m.c:'rate',mod:m.mod===true,id:m.id,t:ts(m.t),name:txt(m.name,30),text:txt(m.text,CMAX),q:qOf(m),re:/^m-\d{13}-[a-f0-9]{6}$/.test(m.re||'')?m.re:'',who:txt(m.who,8),ph:txt(m.ph,16),dt:txt(m.dt,60),pt:PTL[m.pt]?m.pt:'',pid:/^p-[a-f0-9]{16}$/.test(m.pid||'')?m.pid:'',rc:m.rc&&RCL[m.rc.k]&&Number(m.rc.p)>0?{k:m.rc.k,p:Number(m.rc.p),d:txt(m.rc.d,20)}:null,up:pos(m.up),down:pos(m.down)}));
  const have=new Set(CHAT.items.map(m=>m.id)),fresh=add.filter(m=>!have.has(m.id));
  // an own message that arrives through the list before the answer to its send: it replaces the waiting bubble (no double)
  for(const f of fresh){const w=CHAT.items.find(x=>x.pending&&!x.done&&x.text===f.text&&x.re===f.re&&(chatWho()?f.who===chatWho():f.name===x.name));if(w){w.done=true;CHAT.items=CHAT.items.filter(x=>x!==w)}}
  if(last&&fresh.length)CHAT.hot=Date.now();
  const first=!CHAT.items.length;CHAT.items=last?[...CHAT.items,...fresh].slice(-150):add.slice(-150);
  caLoad();CHAT.state='ok';CHAT.fresh=first||fresh.length>0;if(last&&!first){const me=chatWho();CHAT.newN+=fresh.filter(m=>!m.who||m.who!==me).length}if(first||fresh.length||!last||raw.some(e=>e.vote||e.react||e.del||e.edit))PART.rchat()}
 catch(e){CHAT.state='fail';if(view==='rchat')PART.rchat()}finally{CHAT.busy=false}}
function chatTick(){clearTimeout(CHAT.timer);if(view!=='rchat')return;if(!document.hidden&&!window.fnAway){chatLoad();caLoad();if(!CHAT.presAt||Date.now()-CHAT.presAt>60000){CHAT.presAt=Date.now();presLoad()}if(CHAT.items.some(m=>m.who&&m.who===chatWho())&&(!CHAT.seenAt||Date.now()-CHAT.seenAt>20000)){CHAT.seenAt=Date.now();seenLoad()}}CHAT.timer=setTimeout(chatTick,Date.now()-(CHAT.hot||0)<60000?2500:5000)} // 2.5 s for a minute after any message (people are talking), else 5 s
document.addEventListener('visibilitychange',()=>{if(view==='rchat'&&!document.hidden)chatTick()});
LOAD.rchat=()=>{nwCount();CHAT.presAt=0;CHAT.seenAt=0;CHAT.sentSeen='';CHAT.seen=null;cpushState();CHAT.thread='';CHAT.newN=0;CHAT.rcOpen=false;CHAT.pin=null;CHAT.items=[];CHAT.tally={};CHAT.cursor='';CHAT.state='idle';CHAT.enabled=true;CHAT.re='';chatTick();setTimeout(()=>{if(view==='rchat'&&$('#cform'))PART.rchat()},0)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='rchat')chatTick()});
Object.assign(CHANGE,{async chatphoto(el){const f=el.files&&el.files[0];el.value='';if(!f)return;
 try{let u=await shrink(f,900,.7);if(u.length>560000)u=await shrink(f,700,.55);if(u.length>560000)return toast('ছবিটি অনেক বড়, অন্য ছবি দিন');CHAT.photo=u;cForm()}catch(e){toast('ছবিটি পড়া যায়নি, অন্য ছবি দিন')}}});
Object.assign(INPUT,{ctabsel(el){A.chatTab({dataset:{id:el.value}})},cname(el){CHAT.name=el.value},ctext(el){CHAT.text=el.value;cGrow();if(el.value.length>=CMAX)toast(`এক মেসেজে সর্বোচ্চ ${bn(CMAX)} অক্ষর`)},rck(el){CHAT.rc.k=RCL[el.value]?el.value:'broiler';cForm()},rcd(el){CHAT.rc.d=el.value},rcp(el){CHAT.rc.p=el.value},ctopic(el){CHAT.topic=TLAB[el.value]?el.value:'rate';cForm()}});
Object.assign(A,{
 chatLoad(){CHAT.state='idle';chatLoad()},
 chatTab(e){CHAT.tab=e.dataset.id==='all'||TLAB[e.dataset.id]?e.dataset.id:'all';CHAT.re='';CHAT.fresh=true;PART.rchat();cForm()},
 chatPush:chatPushToggle,
 chatFast(){if(!CFAST())return;const want=FNApp.fastState()!=='on';
  if(want&&FNApp.chatState()!=='on')FNApp.setChat(chatDev(),true); // the fast mode watches the chat, so turn that on too
  FNApp.setFast(want);setTimeout(paintNative,700)},
 async chatVote(e){const id=e.dataset.id,want=Number(e.dataset.v),mv=myVotes()[id]||0,send=mv===want?0:want;
  const r=await postJSON(CHAT_URL,{action:'vote',id,v:send,dev:chatDev()},12000);
  if(!r.ok)return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
  try{const all=myVotes();if(send)all[id]=send;else delete all[id];const ks=Object.keys(all);if(ks.length>300)ks.slice(0,ks.length-300).forEach(k=>delete all[k]);localStorage.setItem('fn_chat_votes',JSON.stringify(all));if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(x){}
  CHAT.tally[id]={up:pos(r.up),down:pos(r.down)};PART.rchat()},
 chatMode(e){CHAT.q=e.dataset.id==='1';CHAT.re='';cForm();$('#ctext').focus()},
 notifBell(){const was=notifIsOn();try{localStorage.setItem('fn_notif_pref',was?'off':'on')}catch(e){}
  if(CNATIVE()){const want=FNApp.chatState()!=='on';FNApp.setChat(chatDev(),want);noteMute();if(CFAST()&&((FNApp.fastState()==='on')!==want))FNApp.setFast(want);toast(want?'নোটিফিকেশন চালু হচ্ছে':'নোটিফিকেশন বন্ধ হয়েছে');setTimeout(refreshBell,800);return}
  if(!CPUSH_OK())return toast('এই ফোন বা ব্রাউজারে নোটিফিকেশন চলবে না');if(cpush.denied)return toast('ফোনের সেটিংসে এই সাইটের নোটিফিকেশন Allow করুন');chatPushToggle()},
 chatDrop(){CHAT.photo='';cForm()},
 chatPic(e){const d=document.createElement('div');d.className='pview';d.innerHTML=`<img src="${esc(e.dataset.src)}" alt="ছবি">`;d.onclick=()=>d.remove();document.body.appendChild(d)},
 async chatReact(e){const id=e.dataset.id,k=e.dataset.e;chatMenuClose();const my=myRx(),was=my[id]||'';
  const r=await postJSON(CHAT_URL,{action:'react',id,e:k,dev:chatDev()},12000);
  if(!r.ok)return toast(r.error||'পাঠানো যায়নি।');
  if(r.mine)my[id]=r.mine;else delete my[id];const ks=Object.keys(my);if(ks.length>300)ks.slice(0,ks.length-300).forEach(x=>delete my[x]);try{localStorage.setItem('fn_chat_rx',JSON.stringify(my));if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(x){}
  CHAT.rxT[id]=r.r||{};PART.rchat()},
 chatPin(e){const id=e.dataset.id,m=chatOne(id),l=chatPins(),on=l.some(p=>p.id===id);chatMenuClose();if(!m)return;
  if(!on&&l.length>=50)return toast('৫০টির বেশি পিন করা যায় না, আগে একটি সরান');
  const {rx,up,down,...copy}=m;if(!pinSave(on?l.filter(p=>p.id!==id):[...l,copy]))return toast('ফোনে জায়গা নেই, পিন করা যায়নি');
  toast(on?'পিন সরানো হয়েছে':'পিন করা হয়েছে');PART.rchat()},
 chatCopy(e){const m=chatOne(e.dataset.id);chatMenuClose();if(!m)return;chatCopyStr(m.text||'')},
 async chatDone(e){const m=CHAT.items.find(x=>x.id===e.dataset.id);if(!m||m.dn)return;m.dn=true;PART.rchat();const a=dmAuth();let r={};
  try{r=await postJSON(CHAT_URL,{action:'done',id:m.id,dev:chatDev(),...(a?{gid:a.id,gauth:a.auth}:{})},12000)}catch(x){}
  if(!r.ok){const n=CHAT.items.find(x=>x.id===m.id);if(n)n.dn=false;PART.rchat();toast(r.error||'এখন হলো না, আবার চেষ্টা করুন')}},
 chatDel(e){const id=e.dataset.id;chatMenuClose();askYesNo('chatdel',{title:'মেসেজটি মুছবেন?',text:'এটা সবার কাছ থেকে মুছে যাবে।',yes:'হ্যাঁ, মুছুন',no:'না, থাক',danger:true},()=>chatDelDo(id))},
 chatReplyM(e){chatMenuClose();A.chatReply(e)},
 chatEdit(e){const m=CHAT.items.find(x=>x.id===e.dataset.id);chatMenuClose();if(!m||!m.text)return;CHAT.ed=m.id;CHAT.text=m.text;CHAT.re='';CHAT.photo='';CHAT.rcOpen=false;cForm();const t=$('#ctext');if(t){t.value=m.text;cGrow();t.focus()}},
 chatEditX(){CHAT.ed='';CHAT.text='';cForm()},
 chatMore(){CHAT.rcOpen=!CHAT.rcOpen;CHAT.editName=false;CHAT.q=false;if(CHAT.re&&CHAT.rcOpen)CHAT.re='';cForm()},
 chatName(){CHAT.editName=true;cForm();const n=$('#cnamein');if(n)n.focus()},
 chatReply(e){if(!CHAT.items.some(m=>m.id===e.dataset.id))return toast('মেসেজটি পুরোনো, এখন জবাব দেওয়া যাবে না');CHAT.re=e.dataset.id;CHAT.q=false;cForm();$('#ctext').focus()},
 chatNoReply(){CHAT.re='';cForm()},
 async chatSend(){if(CHAT.ed)return chatEditDo();const text=CHAT.text.trim(),name=CHAT.name.trim();
  if(!text&&!CHAT.photo&&CHAT.justSent&&Date.now()-CHAT.justSent<1500)return;
  if(!name)throw 'আপনার নাম লিখুন';if(badName(name)){CHAT.editName=true;cForm();const n=$('#cnamein');if(n)n.focus();throw 'নামে "এডমিন" বা "admin" চলবে না। শুধু আপনার নাম লিখুন'}if(!text&&!CHAT.photo)throw 'কিছু লিখুন';
  const sv={text:CHAT.text,photo:CHAT.photo,re:CHAT.re,edit:CHAT.editName},th=CHAT.thread||'';CHAT.justSent=Date.now();
  if(!await chatPost({text,img:CHAT.photo||'',q:!CHAT.re&&isAsk(text),re:CHAT.re,c:CHAT.re?((CHAT.items.find(m=>m.id===CHAT.re)||{}).c||'rate'):curTopic()},{clear(){CHAT.text='';CHAT.photo='';CHAT.re=th;CHAT.editName=false},restore(){CHAT.text=sv.text;CHAT.photo=sv.photo;CHAT.re=sv.re;CHAT.editName=sv.edit}}))return;
  await chatAfter()},
 chatRc(){CHAT.rcOpen=!CHAT.rcOpen;CHAT.q=false;cForm()},
 async chatRcSend(){if(CHAT.sending)return;const r=CHAT.rc,p=Math.round(Number(en(r.p))*100)/100;
  if(!DISTRICTS.includes(r.d))throw 'জেলা বাছুন';if(!(p>0))throw 'দাম লিখুন';if(!rcSane({k:r.k,p}))throw `${RCL[r.k][1]}: ${bn(RCR[r.k][0])} থেকে ${bn(RCR[r.k][1])} টাকার মধ্যে দাম লিখুন (প্রতি ${RCU[RCL[r.k][2]]})`;
  const rc={k:r.k,p,d:r.d};if(!await chatPost({text:rcText(rc),rc,c:'rate',q:false,re:''}))return;
  CHAT.rc.p='';CHAT.rcOpen=false;CHAT.more=false;await chatAfter()},
 async chatQuick(e){if(CHAT.sending)return;const id=e.dataset.id,t=QUICK[Number(e.dataset.i)]||QUICK[0];
  if(!await chatPost({text:t,re:id,q:false,c:'rate'}))return;await chatAfter(true)},
 chatThread(e){CHAT.thread=e.dataset.id;CHAT.re=e.dataset.id;CHAT.q=false;CHAT.rcOpen=false;PART.rchat();cForm();scrollTo(0,0)},
 chatThreadX(){CHAT.thread='';CHAT.re='';CHAT.fresh=true;PART.rchat();cForm();scrollTo(0,document.body.scrollHeight)},
 chatMyd(){CHAT.myd=!CHAT.myd;CHAT.fresh=true;PART.rchat();scrollTo(0,document.body.scrollHeight)},
 chatFlt(e){CHAT.flt=FLTS.some(f=>f[0]===e.dataset.id)?e.dataset.id:'all';CHAT.thread='';CHAT.re='';CHAT.fresh=true;PART.rchat();cForm();scrollTo(0,document.body.scrollHeight)},
 chatDm(e){chatMenuClose();const m=chatOne(e.dataset.id);if(!m||!m.pid)return;if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন');DM.to={id:m.pid,n:m.name};go('dmw')},
 chatJump(){CHAT.newN=0;paintJump();scrollTo({top:document.body.scrollHeight,behavior:'smooth'})}
});

document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&e.target&&e.target.id==='ctext'&&matchMedia('(hover:hover)').matches){e.preventDefault();A.chatSend()}});

// Notifications are ON by default (owner, 6 Dec 2026). Until the person has chosen once (bell), the first quiet moment after login turns chat
// notifications on. APK: at once (the phone asks its own permission). Browser: on the first tap, because browsers only ask for permission after a tap.
// Turning the bell off stores 'off' (fn_notif_pref) and it is never switched on again by itself.
{let tries=0;const dflt=()=>{try{if(localStorage.getItem('fn_notif_pref'))return clearInterval(iv);
 if(document.body.classList.contains('gated')||!PF.local||!notifCan())return;
 if(CNATIVE()){localStorage.setItem('fn_notif_pref','on');if(FNApp.chatState()!=='on')FNApp.setChat(chatDev(),true);clearInterval(iv);return}
 if(cpush.denied){localStorage.setItem('fn_notif_pref','on');return clearInterval(iv)}
 if(!cpush.ready){cpushState();return}
 if(cpush.on){localStorage.setItem('fn_notif_pref','on');return clearInterval(iv)}
 if(!window.__nd){window.__nd=1;document.addEventListener('click',()=>{try{if(localStorage.getItem('fn_notif_pref'))return;localStorage.setItem('fn_notif_pref','on');if(!cpush.on&&!cpush.busy&&Notification.permission!=='denied')chatPushToggle()}catch(e){}},{once:true,capture:true})}
 }catch(e){clearInterval(iv)}if(++tries>60)clearInterval(iv)};const iv=setInterval(dflt,5000)}

// press and hold a message (or right-click) -> reactions, reply, copy
function chatMenuClose(){const m=document.getElementById('cmenu');if(m)m.remove()}
function chatMenuOpen(id){const m=chatOne(id);if(!m)return;const live=CHAT.items.includes(m);chatMenuClose();const d=document.createElement('div');d.id='cmenu';d.className='cmenu';
 d.innerHTML=`<div class="cm-back" data-act="chatMenuX"></div><div class="cm-box">${live?`<div class="cm-rx">${RX.map(k=>`<button data-act="chatReact" data-id="${id}" data-e="${k}">${k}</button>`).join('')}</div><button class="cm-i" data-act="chatReplyM" data-id="${id}">↪ জবাব দিন</button>`:''}${/^m-/.test(m.id)?`<button class="cm-i" data-act="chatPin" data-id="${id}">📌 ${isPin(id)?'পিন সরান':'পিন করুন'}</button>`:''}${m.pid&&!(m.who&&m.who===chatWho())?`<button class="cm-i" data-act="chatDm" data-id="${id}">💬 ব্যক্তিগত চ্যাট</button>`:''}${live&&m.text&&!m.rc&&!m.pending&&/^m-/.test(m.id)&&m.who&&m.who===chatWho()?`<button class="cm-i" data-act="chatEdit" data-id="${id}">✏ এডিট করুন</button>`:''}${m.text?`<button class="cm-i" data-act="chatCopy" data-id="${id}">📋 কপি করুন</button>`:''}${live&&m.who&&m.who===chatWho()?`<button class="cm-i del" data-act="chatDel" data-id="${id}">🗑 মুছে ফেলুন</button>`:''}</div>`;
 document.body.appendChild(d);try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}}
Object.assign(A,{chatMenuX(){chatMenuClose()},
 chatSeenWho(e){const m=CHAT.items.find(x=>x.id===e.dataset.id);if(!m)return;const l=seenBy(m);chatMenuClose();const d=document.createElement('div');d.id='cmenu';d.className='cmenu';
  const names=l.map(([w,v])=>esc(v.n||'একজন ব্যবহারকারী')),show=names.slice(0,30);
  d.innerHTML=`<div class="cm-back" data-act="chatMenuX"></div><div class="cm-box"><div class="cm-ttl">✓✓ যারা দেখেছেন (${bn(l.length)})</div>${show.map(n=>`<div class="cm-seen">${n}</div>`).join('')}${names.length>show.length?`<div class="cm-seen">… আরও ${bn(names.length-show.length)} জন</div>`:''}</div>`;document.body.appendChild(d)},
 showTel(e){const ph=e.dataset.ph;if(!PH_ANY.test(ph||''))return;const a=document.createElement('a');a.href='tel:'+ph;a.dataset.nolink='1';a.className='telnum';a.textContent='📞 '+bn(ph);e.replaceWith(a)}});
{let tm=0,sx=0,sy=0;const msgId=t=>{const el=t.closest&&t.closest('#clist .msg');return el?el.id.slice(2):''};
 document.addEventListener('touchstart',e=>{const id=msgId(e.target);if(!id||e.target.closest('a,button,img'))return;sx=e.touches[0].clientX;sy=e.touches[0].clientY;clearTimeout(tm);tm=setTimeout(()=>chatMenuOpen(id),480)},{passive:true});
 document.addEventListener('touchmove',e=>{if(Math.abs(e.touches[0].clientX-sx)+Math.abs(e.touches[0].clientY-sy)>10)clearTimeout(tm)},{passive:true});
 document.addEventListener('touchend',()=>clearTimeout(tm));document.addEventListener('touchcancel',()=>clearTimeout(tm));
 document.addEventListener('contextmenu',e=>{const id=msgId(e.target);if(id){e.preventDefault();chatMenuOpen(id)}})}

// one poster for every kind of message: name from the profile (or typed), the phone's mark and its contact line
async function chatPost(o,fx){const name=(pfChatName()||CHAT.name).trim();
 if(!name){CHAT.more=true;CHAT.editName=true;cForm();const n=$('#cnamein');if(n)n.focus();toast('আপনার নাম লিখুন');return false}
 if(badName(name)){CHAT.editName=true;cForm();toast('নামে "এডমিন" বা "admin" চলবে না');return false}
 // optimistic: the message shows at once (greyed "পাঠানো হচ্ছে") while the server saves it; a failure takes it back and restores the text
 const pend={id:'p-'+Date.now(),cid:Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,'0')).join(''),pending:true,t:Date.now(),name,text:o.text||'',img:o.img||'',q:!!o.q,re:o.re||'',c:o.c||'rate',who:chatWho()||'',mod:false,rc:o.rc||null,rx:{},up:0,down:0,pt:typeof admOn==='function'&&admOn()?'admin':'',pid:'',ph:'',dt:''};
 const body={name,img:'',...o,dev:chatDev(),...myContact(),...(dmAuth()?{gid:dmAuth().id,gauth:dmAuth().auth}:{}),website:$('#hp')?.value||''};
 if(CHAT.flt==='pin')CHAT.flt='all';CHAT.items=[...CHAT.items,pend];if(fx&&fx.clear)fx.clear();CHAT.fresh=true;CHAT.sending=(CHAT.sending||0)+1;
 if(view==='rchat'){PART.rchat();cForm();scrollTo(0,document.body.scrollHeight)}
 // a phone whose mobile data stalls used to wait up to 40 s: give up after 10 s and send again by itself (2 more tries). `cid` is the same on every try,
 // so the server answers with the already saved message instead of saving it twice
 body.cid=pend.cid;const pic=!!body.img;let r;
 for(let i=0;;i++){r=await postJSON(CHAT_URL,body,pic?40000:10000);if(r.ok||pend.done||i>=2||(r.status>0&&r.status<500))break;await new Promise(z=>setTimeout(z,800))}
 if(!r.ok&&pend.done)r={ok:true}; // the answer got lost, but the list already brought the saved message
 CHAT.sending=Math.max(0,(CHAT.sending||1)-1);
 if(!r.ok){CHAT.items=CHAT.items.filter(x=>x!==pend);if(fx&&fx.restore)fx.restore();if(view==='rchat'){PART.rchat();cForm()}toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।');return false}
 try{localStorage.setItem('fn_chat_name',name);if(r.who&&r.who!==chatWho()){localStorage.setItem('fn_chat_who',r.who);chatOwnTopic()}}catch(e){}
 if(r.id&&/^m-\d{13}-[a-f0-9]{6}$/.test(r.id)){pend.id=r.id;pend.who=r.who||chatWho();pend.pending=false;if(CHAT.items.some(x=>x!==pend&&x.id===r.id))CHAT.items=CHAT.items.filter(x=>x!==pend)}else CHAT.items=CHAT.items.filter(x=>x!==pend);
 CHAT.hot=Date.now();if(view==='rchat')PART.rchat(); // show "পাঠানো হয়েছে" now: the reload after a send brings nothing new, so it does not repaint
 return true}
async function chatAfter(stay){CHAT.fresh=true;CHAT.state='idle';await chatLoad(true);cForm();if(!stay)scrollTo(0,document.body.scrollHeight)}
async function chatEditDo(){const id=CHAT.ed,text=CHAT.text.trim(),m=CHAT.items.find(x=>x.id===id);
 if(!m){CHAT.ed='';return cForm()}
 if(!text)throw 'কিছু লিখুন';
 if(text===m.text){CHAT.ed='';CHAT.text='';return cForm()}
 const r=await postJSON(CHAT_URL,{action:'edit',id,text,dev:chatDev()},12000);
 if(!r.ok)return toast(r.error||'এডিট করা যায়নি।');
 m.text=text;m.ed=true;m.q=qOf(m);CHAT.ed='';CHAT.text='';PART.rchat();cForm();toast('এডিট হয়েছে')}
// copies a plain string (the app's copyText() wants an input element, so passing it text copied "undefined")
function chatCopyStr(t){t=String(t||'');if(!t)return toast('কপি করার মতো লেখা নেই');
 const ok=()=>toast('কপি হয়েছে'),old=()=>{try{const x=document.createElement('textarea');x.value=t;x.setAttribute('readonly','');x.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.appendChild(x);x.select();x.setSelectionRange(0,t.length);const r=document.execCommand('copy');x.remove();r?ok():toast('কপি করা যায়নি')}catch(e){toast('কপি করা যায়নি')}};
 if(window.FNApp&&typeof FNApp.copy==='function'){try{FNApp.copy(t);return ok()}catch(e){}}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,old)}else old()}
async function chatDelDo(id){const r=await postJSON(CHAT_URL,{action:'del',id,dev:chatDev()},12000);
 if(!r.ok&&r.status!==404)return toast(r.error||'মোছা যায়নি।');
 CHAT.items=CHAT.items.filter(x=>x.id!==id);PART.rchat();toast('মুছে ফেলা হয়েছে')}
