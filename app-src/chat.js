// ---------- রেট চ্যাট: গ্রুপ চ্যাটের মতো (WhatsApp/Messenger style); "❓ রেট জিজ্ঞাসা" দিলে প্রশ্ন হিসেবে সবাইকে জানায় ----------
// /api/rate-submissions?chat=1 (Supabase only). Polled every 8 s while the screen is open and the app is in front;
// after the first load only newer messages are asked for (&after=<id>), so an idle room costs almost nothing.
const CHAT={items:[],tally:{},cursor:'',state:'idle',enabled:true,q:false,editName:false,re:'',text:'',name:'',sending:false,timer:0,tab:'all',topic:'rate',pin:null};
// topics: every message belongs to one (old messages without one are rate talk). The list is filtered on the phone.
const TOPICS=[['rate','রেট'],['dis','রোগ'],['feed','ফিড'],['sell','কেনাবেচা'],['other','অন্যান্য']],TLAB=Object.fromEntries(TOPICS);
const EXAMPLE={rate:'যেমন: নরসিংদীতে আজ ব্রয়লারের রেট কত?',dis:'যেমন: মুরগি ঝিমাচ্ছে আর সবুজ পায়খানা করছে, কী করব?',feed:'যেমন: ব্রয়লার স্টার্টার ফিডের দাম এখন কত?',sell:'যেমন: ২০০ ব্রয়লার বিক্রি হবে, কোথায় ভালো দাম পাব?',other:'যেমন: শীতে শেডের তাপমাত্রা কীভাবে ঠিক রাখেন?'};
const curTopic=()=>CHAT.tab==='all'?CHAT.topic:CHAT.tab;
// the phone remembers the newest message it has shown, so the rate screens can say how many are new
function chatSeen(){const l=CHAT.items;if(!l.length)return;try{localStorage.setItem('fn_chat_seen',l[l.length-1].id)}catch(e){}if(typeof paintUnread==='function')paintUnread()}
try{CHAT.name=localStorage.getItem('fn_chat_name')||''}catch(e){}
const chatWho=()=>{try{return localStorage.getItem('fn_chat_who')||''}catch(e){return ''}};
const myVotes=()=>{try{return JSON.parse(localStorage.getItem('fn_chat_votes'))||{}}catch(e){return {}}};
const chatDev=()=>{try{let id=localStorage.getItem('fn_app_uid');if(!/^[a-z0-9]{16,40}$/.test(id||'')){id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('fn_app_uid',id)}return id}catch(e){return ''}};
const CHAT_URL='/api/rate-submissions?chat=1';
V.rchat=()=>head('রেট চ্যাট','chat','rates','রেট, রোগ, ফিড: সবাই মিলে আলোচনা')+`<main>
<div id="cpush"></div><div id="cpin"></div><div id="ctabs" class="ctabs"></div><div id="cstat"></div><div id="clist" class="chat"></div><div id="cform"></div></main>`;
const chatClock=t=>new Date(t).toLocaleTimeString('bn-BD',{timeZone:'Asia/Dhaka',hour:'numeric',minute:'2-digit'});
const chatDayKey=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Asia/Dhaka'});
const chatDay=t=>{const k=chatDayKey(t);return k===chatDayKey(Date.now())?'আজ':k===chatDayKey(Date.now()-864e5)?'গতকাল':new Date(t).toLocaleDateString('bn-BD',{timeZone:'Asia/Dhaka',day:'numeric',month:'long'})};
const chatHue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
function chatLine(m,byId){const mine=m.who&&m.who===chatWho(),par=m.re&&byId.get(m.re);
 return `<div class="msg ${mine?'me':''} ${m.q?'ask':''} ${m.mod?'adm':''}" id="m-${m.id}"><b class="nm" style="color:hsl(${chatHue(m.name)} 55% 30%)">${esc(m.name)}${mine?' <small class="you">(আপনি)</small>':''}</b>${contactLine(m)}${m.mod?'<em class="modb">অ্যাডমিন</em>':''}${m.q?'<em class="newb ask">❓ প্রশ্ন</em>':''}<small class="tm">${chatClock(m.t)}</small>
 ${par?`<div class="quote">↪ ${esc(par.name)}: ${esc(par.text.slice(0,70))}${par.text.length>70?'…':''}</div>`:''}<p>${esc(m.text)}</p>
 <div class="mf"><button class="reply" data-act="chatReply" data-id="${m.id}" aria-label="জবাব দিন">↪</button></div>${voteBar(m,mine)}</div>`}
function chatList(){const byId=new Map(CHAT.items.map(m=>[m.id,m]));let prev='';
 return CHAT.items.filter(m=>CHAT.tab==='all'||m.c===CHAT.tab).map(m=>{const d=chatDayKey(m.t),sep=d!==prev?`<div class="dsep"><span>${chatDay(m.t)}</span></div>`:'';prev=d;return sep+chatLine(m,byId)}).join('')}
// others can check an answer: "ঠিক আছে" / "ভুল". Only answers (replies) can be checked, never your own.
function voteBar(m,mine){if(!m.re)return '';const t=CHAT.tally[m.id]||{up:m.up||0,down:m.down||0},mv=myVotes()[m.id]||0;
 const badge=t.up>=3&&t.up>=2*t.down?'<em class="newb ok">বেশি জন ঠিক বলেছেন</em>':t.down>=3&&t.down>t.up?'<em class="newb bad">সন্দেহজনক, যাচাই করে নিন</em>':'';
 if(mine)return !(t.up||t.down)?'':`<div class="votes"><small>${bn(t.up)} জন ঠিক · ${bn(t.down)} জন ভুল বলেছেন</small>${badge}</div>`;
 return `<div class="votes"><button class="small ${mv===1?'on':''}" data-act="chatVote" data-id="${m.id}" data-v="1" aria-pressed="${mv===1}">✅ ঠিক আছে ${t.up?bn(t.up):''}</button><button class="small ${mv===-1?'bad':''}" data-act="chatVote" data-id="${m.id}" data-v="-1" aria-pressed="${mv===-1}">❌ ভুল ${t.down?bn(t.down):''}</button>${badge}</div>`}
function chatForm(){const r=CHAT.re&&CHAT.items.find(m=>m.id===CHAT.re);
 if(!CHAT.name.trim()&&!CHAT.nameTried){CHAT.nameTried=1;try{const pn=String((JSON.parse(localStorage.getItem('fn_pf')||'null')||{}).name||'').trim().split(/\s+/).filter(x=>!/^(md\.?|মোঃ|মো:|মোহাম্মদ)$/i.test(x))[0]||'';if(pn&&!badName(pn))CHAT.name=pn}catch(e){}}
 const hasName=!!CHAT.name.trim()&&!CHAT.editName,opt=CHAT.more||CHAT.editName||(CHAT.q&&!CHAT.re);
 return `${r?`<div class="replying">↪ ${esc(r.name)}-কে জবাব: ${esc(r.text.slice(0,60))}<button class="x" data-act="chatNoReply" aria-label="বাতিল">✕</button></div>`:''}
 <div class="cbar">${opt?`<div class="cmodes"><button class="chip ${CHAT.q&&!CHAT.re?'on':''}" data-act="chatMode" data-id="${CHAT.q&&!CHAT.re?0:1}" aria-pressed="${CHAT.q&&!CHAT.re}">❓ প্রশ্ন করুন${CHAT.q&&!CHAT.re?' ✓':''}</button>${CHAT.tab==='all'&&!CHAT.re?`<select class="ctopic" data-input="ctopic" aria-label="কোন বিষয়ে লিখছেন">${TOPICS.map(t=>`<option value="${t[0]}" ${CHAT.topic===t[0]?'selected':''}>বিষয়: ${t[1]}</option>`).join('')}</select>`:''}${hasName?`<button class="chip" data-act="chatName">✏ ${esc(CHAT.name)}</button>`:''}</div>`:''}
 ${hasName?'':`<input id="cnamein" class="cnamein" data-input="cname" maxlength="30" value="${esc(CHAT.name)}" placeholder="আপনার নাম লিখুন (সবাই দেখবে)" aria-label="আপনার নাম">`}
 <div class="cin"><button class="cplus ${opt?'on':''}" data-act="chatMore" aria-label="আরও অপশন" aria-expanded="${!!opt}">＋</button><textarea id="ctext" rows="1" class="plain chatin" data-input="ctext" maxlength="300" placeholder="${CHAT.q&&!CHAT.re?EXAMPLE[curTopic()]:'মেসেজ লিখুন…'}" aria-label="মেসেজ">${esc(CHAT.text)}</textarea><button class="csendbtn" data-act="chatSend" id="csend" aria-label="পাঠান">${CHAT.sending?'…':'➤'}</button></div>${hp}</div>`}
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
function refreshBell(){const b=document.getElementById('drBell');if(!b)return;const on=notifIsOn();b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.textContent=on?'🔔':'🔕';b.disabled=!!cpush.busy}
function paintNative(){refreshBell()}
function paintPush(){refreshBell()}
async function chatPushToggle(){if(CNATIVE()){const on=FNApp.chatState()==='on';FNApp.setChat(chatDev(),!on);paintNative();return}if(cpush.busy)return;cpush.busy=true;paintPush();
 try{const reg=await swReg();let sub=await reg.pushManager.getSubscription();
  if(cpush.on){if(sub){await postJSON('/api/gallery?push=1',{action:'unsubscribe',sub:{endpoint:sub.endpoint}});await sub.unsubscribe()}localStorage.removeItem('fn_chat_push');cpush.on=false;toast('নোটিফিকেশন বন্ধ হয়েছে')}
  else{const cfg=await getJSON('/api/gallery?push=1').catch(()=>null);if(!cfg||!cfg.enabled||!cfg.publicKey)throw 'নোটিফিকেশন এখনো চালু করা হয়নি';
   const perm=Notification.permission==='granted'?'granted':await Notification.requestPermission();cpush.denied=perm==='denied';
   if(perm!=='granted')throw 'অনুমতি দেওয়া হয়নি';
   if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(cfg.publicKey)});
   const r=await postJSON('/api/gallery?push=1',{action:'subscribe',sub:sub.toJSON(),kinds:['chat'],dev:chatDev()});
   if(!r.ok)throw r.error||'চালু করা যায়নি, আবার চেষ্টা করুন';localStorage.setItem('fn_chat_push','1');cpush.on=true;toast('নোটিফিকেশন চালু হয়েছে')}}
 catch(e){if(typeof e==='string')toast(e);else toast('চালু করা যায়নি। পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।')}
 cpush.busy=false;paintPush()}
addEventListener('hashchange',()=>{if(location.hash==='#rchat'){history.replaceState(null,'',location.pathname);go('rchat')}});
PART.rchat=()=>{paintPush();
 fill('#cpin',CHAT.pin?`<div class="pinned">📌 <b>অ্যাডমিনের নোটিশ</b><p>${esc(CHAT.pin.text)}</p></div>`:'');
 fill('#ctabs',`<select class="ctabsel" data-input="ctabsel" aria-label="বিষয়">${[['all','সব বিষয়'],...TOPICS].map(t=>`<option value="${t[0]}" ${CHAT.tab===t[0]?'selected':''}>${t[0]==='all'?t[1]:'বিষয়: '+t[1]}</option>`).join('')}</select>`);
 fill('#cstat',CHAT.state==='fail'&&!CHAT.items.length?'<button class="rtdot" data-act="chatLoad" aria-label="আবার আনুন">↻</button>':'');
 if(!CHAT.enabled){fill('#clist','');return fill('#cform','<div class="card">রেট চ্যাট এখন চালু নেই। পরে আবার দেখুন।</div>')}
 const byId=new Map(CHAT.items.map(m=>[m.id,m]));
 const near=innerHeight+scrollY>document.body.scrollHeight-160;
 const shownItems=CHAT.tab==='all'?CHAT.items:CHAT.items.filter(m=>m.c===CHAT.tab);
 fill('#clist',shownItems.length?chatList():(CHAT.state==='ok'?`<div class="card">${CHAT.items.length?'এই বিষয়ে এখনো কেউ লেখেননি। প্রথম মেসেজটি আপনিই লিখুন।':'এখনো কেউ কিছু লেখেননি। প্রথম মেসেজটি আপনিই লিখুন, বা "❓ প্রশ্ন করুন" চেপে আপনার প্রশ্ন জানান।'}</div>`:''));
 if(view==='rchat'&&!document.hidden)chatSeen();
 if(!$('#ctext'))fill('#cform',chatForm());
 if(near&&CHAT.fresh){CHAT.fresh=false;scrollTo(0,document.body.scrollHeight)}};
async function chatLoad(){if(CHAT.busy||!CHAT.enabled)return;CHAT.busy=true;const last=CHAT.cursor;
 if(!CHAT.items.length){CHAT.state='loading';PART.rchat()}
 try{const {r,j}=await request(CHAT_URL+(last?'&after='+encodeURIComponent(last):''),{},10000);if(!r.ok||!j||!j.success)throw 0;
  if(j.enabled===false){CHAT.enabled=false;CHAT.state='ok';return PART.rchat()}
  const raw=arr(j.items).filter(m=>/^m-\d{13}-[a-f0-9]{6}$/.test(m.id));
  if(raw.length)CHAT.cursor=raw[raw.length-1].id;
  for(const e of raw)if(e.vote&&/^m-\d{13}-[a-f0-9]{6}$/.test(e.m||''))CHAT.tally[e.m]={up:pos(e.up),down:pos(e.down)};
  if(!last)CHAT.pin=j.pin&&typeof j.pin.text==='string'&&j.pin.text?{text:txt(j.pin.text,600)}:null;
  const add=raw.filter(m=>!m.vote).map(m=>({c:TLAB[m.c]?m.c:'rate',mod:m.mod===true,id:m.id,t:ts(m.t),name:txt(m.name,30),text:txt(m.text,300),q:m.q===true,re:/^m-\d{13}-[a-f0-9]{6}$/.test(m.re||'')?m.re:'',who:txt(m.who,8),ph:txt(m.ph,11),dt:txt(m.dt,20),up:pos(m.up),down:pos(m.down)}));
  const have=new Set(CHAT.items.map(m=>m.id)),fresh=add.filter(m=>!have.has(m.id));
  const first=!CHAT.items.length;CHAT.items=last?[...CHAT.items,...fresh].slice(-150):add.slice(-150);
  CHAT.state='ok';CHAT.fresh=first||fresh.length>0;if(first||fresh.length||!last||raw.some(e=>e.vote))PART.rchat()}
 catch(e){CHAT.state='fail';if(view==='rchat')PART.rchat()}finally{CHAT.busy=false}}
function chatTick(){clearTimeout(CHAT.timer);if(view!=='rchat')return;if(!document.hidden&&!window.fnAway)chatLoad();CHAT.timer=setTimeout(chatTick,8000)}
LOAD.rchat=()=>{cpushState();CHAT.pin=null;CHAT.items=[];CHAT.tally={};CHAT.cursor='';CHAT.state='idle';CHAT.enabled=true;CHAT.re='';chatTick();setTimeout(()=>{if(view==='rchat'&&$('#cform'))PART.rchat()},0)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='rchat')chatTick()});
Object.assign(INPUT,{ctabsel(el){A.chatTab({dataset:{id:el.value}})},cname(el){CHAT.name=el.value},ctext(el){CHAT.text=el.value},ctopic(el){CHAT.topic=TLAB[el.value]?el.value:'rate';fill('#cform',chatForm())}});
Object.assign(A,{
 chatLoad(){CHAT.state='idle';chatLoad()},
 chatTab(e){CHAT.tab=e.dataset.id==='all'||TLAB[e.dataset.id]?e.dataset.id:'all';CHAT.re='';CHAT.fresh=true;PART.rchat();fill('#cform',chatForm())},
 chatPush:chatPushToggle,
 chatFast(){if(!CFAST())return;const want=FNApp.fastState()!=='on';
  if(want&&FNApp.chatState()!=='on')FNApp.setChat(chatDev(),true); // the fast mode watches the chat, so turn that on too
  FNApp.setFast(want);setTimeout(paintNative,700)},
 async chatVote(e){const id=e.dataset.id,want=Number(e.dataset.v),mv=myVotes()[id]||0,send=mv===want?0:want;
  const r=await postJSON(CHAT_URL,{action:'vote',id,v:send,dev:chatDev()},12000);
  if(!r.ok)return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
  try{const all=myVotes();if(send)all[id]=send;else delete all[id];const ks=Object.keys(all);if(ks.length>300)ks.slice(0,ks.length-300).forEach(k=>delete all[k]);localStorage.setItem('fn_chat_votes',JSON.stringify(all));if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(x){}
  CHAT.tally[id]={up:pos(r.up),down:pos(r.down)};PART.rchat()},
 chatMode(e){CHAT.q=e.dataset.id==='1';CHAT.re='';fill('#cform',chatForm());$('#ctext').focus()},
 notifBell(){const was=notifIsOn();try{localStorage.setItem('fn_notif_pref',was?'off':'on')}catch(e){}
  if(CNATIVE()){const want=FNApp.chatState()!=='on';FNApp.setChat(chatDev(),want);if(CFAST()&&((FNApp.fastState()==='on')!==want))FNApp.setFast(want);toast(want?'নোটিফিকেশন চালু হচ্ছে':'নোটিফিকেশন বন্ধ হয়েছে');setTimeout(refreshBell,800);return}
  if(!CPUSH_OK())return toast('এই ফোন বা ব্রাউজারে নোটিফিকেশন চলবে না');if(cpush.denied)return toast('ফোনের সেটিংসে এই সাইটের নোটিফিকেশন Allow করুন');chatPushToggle()},
 chatMore(){CHAT.more=!CHAT.more;fill('#cform',chatForm())},
 chatName(){CHAT.editName=true;fill('#cform',chatForm());const n=$('#cnamein');if(n)n.focus()},
 chatReply(e){CHAT.re=e.dataset.id;CHAT.q=false;fill('#cform',chatForm());$('#ctext').focus()},
 chatNoReply(){CHAT.re='';fill('#cform',chatForm())},
 async chatSend(){if(CHAT.sending)return;const text=CHAT.text.trim(),name=CHAT.name.trim();
  if(!name)throw 'আপনার নাম লিখুন';if(badName(name)){CHAT.editName=true;fill('#cform',chatForm());const n=$('#cnamein');if(n)n.focus();throw 'নামে "এডমিন" বা "admin" চলবে না। শুধু আপনার নাম লিখুন'}if(!text)throw 'কিছু লিখুন';
  CHAT.sending=true;$('#csend').disabled=true;$('#csend').textContent='…';
  const r=await postJSON(CHAT_URL,{text,name,q:CHAT.q&&!CHAT.re,re:CHAT.re,c:CHAT.re?((CHAT.items.find(m=>m.id===CHAT.re)||{}).c||'rate'):curTopic(),dev:chatDev(),...myContact(),website:$('#hp')?.value||''},15000);
  CHAT.sending=false;
  if(!r.ok){if(view==='rchat'&&$('#csend')){$('#csend').disabled=false;$('#csend').textContent='➤'}return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}
  try{localStorage.setItem('fn_chat_name',name);if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(e){}
  CHAT.text='';CHAT.re='';CHAT.editName=false;CHAT.fresh=true;CHAT.state='idle';await chatLoad();fill('#cform',chatForm());scrollTo(0,document.body.scrollHeight)}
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
