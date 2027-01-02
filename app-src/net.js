// Data from the website's own public APIs. Each source is fetched when a screen needs it, and only the
// screen's changing part is redrawn (PART), so nothing the farmer is typing is ever wiped.
const LOAD={}, PART={};
const WA_GROUP='https://chat.whatsapp.com/B9A22d7rAQ4HfQyaRPwn4o'; // the website's group
const YT='https://www.youtube.com/channel/UC5ywVjrq4J0ySx-bkalhqRg', FB='https://www.facebook.com/profile.php?id=61582752186760';
const okUrl=u=>typeof u==='string'&&/^https?:\/\/[^\s"'<>()\\]+$/.test(u);
const okId=v=>typeof v==='string'&&/^[\w.-]{1,64}$/.test(v);
const arr=a=>Array.isArray(a)?a.filter(x=>x&&typeof x==='object'):[];
const txt=(v,n=200)=>typeof v==='string'?v.slice(0,n):Number.isFinite(v)?String(v):'';
const ts=v=>{const n=Number(v);return n>0&&n<4e12?n:0};
const day=v=>isDate(v)?v:'';
const pos=v=>Number.isFinite(Number(v))&&Number(v)>0?Number(v):0;
const dhakaDay=(ms=Date.now())=>new Date(ms+6*36e5).toISOString().slice(0,10);
// "8 hours ago · 26 December, 12:48 at night" (Dhaka), for the lists of people who sent a rate
const dayClock=t=>`${new Date(t).toLocaleDateString('bn-BD',{day:'numeric',month:'long',timeZone:'Asia/Dhaka'})}, ${chatClock(t)}`;
const whenAt=t=>`${ago(t)} · <span class="nwr">${dayClock(t)}</span>`;
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?'এইমাত্র':m<60?bn(m)+' মিনিট আগে':m<1440?bn(Math.round(m/60))+' ঘণ্টা আগে':bn(Math.round(m/1440))+' দিন আগে'};
const isNew=t=>t>0&&Date.now()-t<2*864e5;
const nb=t=>isNew(t)?' <em class="newb">নতুন</em>':'';
async function request(u,opt={},ms=12000){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),ms);
 try{const r=await fetch(u,{cache:'no-cache',...opt,signal:ctl.signal});let j=null;try{j=await r.json()}catch(e){}return {r,j}}finally{clearTimeout(t)}}
async function getJSON(u,opt){const {r,j}=await request(u,opt);if(!r.ok||!j||!j.success||j.readError)throw 0;return j}
async function postJSON(u,body,ms=25000){
 try{const {r,j}=await request(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)},ms);
  return {...(j||{}),ok:r.ok&&j?.success===true,status:r.status,error:typeof j?.error==='string'?j.error:''}
 }catch(e){return {ok:false,status:0,error:''}}}
// ---------- কতজন অ্যাপ ব্যবহার করছেন (অ্যাডমিন প্যানেলের জন্য) ----------
// every 2 minutes while the app is in front; only a random number made on this phone is sent. The tools page does the same.
// a logged-in phone says who it is (checked on the server), for the list of active people in the live chat
function pingWho(){try{const l=JSON.parse(localStorage.getItem('fn_pf')||'null');return l&&l.id&&l.auth?{gid:l.id,gauth:l.auth}:{}}catch(e){return {}}}
function appPing(){if(document.hidden||window.fnAway)return;let id;
 try{id=localStorage.getItem('fn_app_uid');if(!/^[a-z0-9]{16,40}$/.test(id||'')){id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('fn_app_uid',id)}
  const last=Number(localStorage.getItem('fn_app_ping'))||0;if(Date.now()-last<115000&&Date.now()>=last)return;localStorage.setItem('fn_app_ping',String(Date.now()))}catch(e){return}
 postJSON('/api/live-visitors',{action:'app',id,src:window.FNApp?'apk':'web',...pingWho()},10000)}
setTimeout(appPing,1500);setInterval(appPing,15000);document.addEventListener('visibilitychange',appPing);
// one chick company's rate and one mokam's rates, with the website's own field names (its rate rules read them),
// the same for today's list and an earlier day's
const obj=v=>v&&typeof v==='object'?v:{};
const docClean=a=>arr(a).slice(0,500).map(r=>({id:txt(r.id,64),company:txt(r.company,120),companyEn:txt(r.companyEn,120),breed:txt(r.breed,80),category:/^[a-z_]{1,20}$/.test(r.category)?r.category:'broiler',grade:txt(r.grade,4),todayRate:pos(r.todayRate),yesterdayRate:pos(r.yesterdayRate),zoneRates:obj(r.zoneRates),divisionRates:obj(r.divisionRates),gradeRates:obj(r.gradeRates),notes:txt(r.notes,200),rateDate:day(r.rateDate)}));
const READY_KEYS=['broilerGrill','broilerMedium','broilerBig','colorBird','sonali','sonaliSuper','eggBrown','eggWhite','psCull'];
const readyClean=a=>arr(a).slice(0,100).filter(r=>txt(r.regionBn||r.regionEn)).map(r=>({id:txt(r.id,64),regionEn:txt(r.regionEn,80),regionBn:txt(r.regionBn||r.regionEn,80),...Object.fromEntries(READY_KEYS.map(k=>[k,pos(r[k])]))}));
// one market ad, with every field made the type the screens expect
const adClean=i=>({id:i.id,pid:txt(i.pid,20),sellerName:txt(i.sellerName,60),phone:txt(i.phone,20),product:txt(i.product,20),customName:txt(i.customName,60),cb:txt(i.cb,10),cc:txt(i.cc,30),cd:day(i.cd),ez:i.ez===1,tg:(Array.isArray(i.tg)?i.tg:[]).filter(x=>typeof x==='string').slice(0,9),bs:Array.isArray(i.bs)&&i.bs.length>1?i.bs.slice(0,10).map(x=>({b:txt(x&&x.b,10),q:pos(x&&x.q),p:pos(x&&x.p),c:txt(x&&x.c,30)})):null,quantity:pos(i.quantity),unit:['kg','pcs','hali','dozen','bag','mon','litre'].includes(i.unit)?i.unit:'kg',age:pos(i.age),ageUnit:['day','week','month'].includes(i.ageUnit)?i.ageUnit:'day',price:pos(i.price),district:txt(i.district,40),location:txt(i.location,80),details:txt(i.details,500),imgs:Array.isArray(i.imgs)?i.imgs.filter(okUrl):[],createdAt:ts(i.createdAt),kind:i.kind==='buy'?'buy':'sell',verified:i.verified===true,gv:i.gv===1||i.gv===true,status:['live','sold','hidden','expired'].includes(i.status)?i.status:'live',rating:i.rating&&typeof i.rating==='object'?{avg:pos(i.rating.avg),count:pos(i.rating.count)}:null});
const list=(j,k)=>{if(!Array.isArray(j[k]))throw 0;return arr(j[k])};
// readers of the books that are built into the app (`soc` in bookread.js), whether or not the admin's list has them; kept on the phone like the list
let BKOWN={};try{BKOWN=JSON.parse(localStorage.getItem('fn_app_bookown')||'{}')||{}}catch(e){}
function bkOwn(o){if(!o||typeof o!=='object')return;BKOWN={};for(const k of Object.keys(o))BKOWN[k]=pos(o[k])||0;try{localStorage.setItem('fn_app_bookown',JSON.stringify(BKOWN))}catch(e){}}
const SRC={
 site:{u:'/api/site-data',keep:'fn_app_site2',pick:j=>{const d=j.data||{},s=d.settings||{},st={};
  for(const k of ['youtubeUrl','followFbUrl','telegramChatUrl','telegramUrl'])if(okUrl(s[k]))st[k]=s[k];
  const reportDate=day(s.reportDateISO);
  return {notice:txt(d.notice,1500),settings:st,updatedAt:txt(d.updatedAt,40),
   reportDate,readyDate:day(s.readyDateISO),
   // as on the website: only the rows of the admin's current report date
   docRates:docClean(d.rates).filter(r=>!r.rateDate||r.rateDate===reportDate),
   ready:readyClean(d.readyRates),
   mokams:arr(d.readyRates).filter(r=>okId(r.id)).map(r=>({id:r.id,label:txt(r.regionBn||r.regionEn,80)})),
   chicks:arr(d.rates).filter(r=>okId(r.id)).map(r=>({id:r.id,label:txt(r.company,80)+' — '+txt(r.breed,60)}))}}},
 // chick price per breed typed by the admin (Home card)
 chick:{u:'/api/gallery?chick=1',pick:j=>{const o=x=>{const r={};for(const k of ['broiler','color','sonali','layer','cock']){const n=Number(x&&x[k]);if(n>0&&n<5000)r[k]=n}return r};return {r:o(j.r),p:o(j.p),d:txt(j.d,10),t:ts(j.t),off:day(j.off),on:Number.isInteger(j.on)&&j.on>=0?j.on:(NET.chick&&NET.chick.data?.on)||0,note:typeof j.note==='string'?j.note.slice(0,600):(NET.chick&&NET.chick.data?.note)||''}}},
 // ready-bird and egg price of the day (country average) typed by the admin in five boxes
 quick:{u:'/api/gallery?rq=1',pick:j=>{const o=x=>{const r={};for(const k of ['broiler','sonali','colorBird','eggBrown','eggWhite']){const n=Number(x&&x[k]);if(n>0&&n<=700)r[k]=n}return r};const h={};for(const d of Object.keys(obj(j.h)).filter(isDate)){const r={};for(const k in obj(j.h[d])){const n=Number(j.h[d][k]);if(n>0&&n<=700)r[k]=n}h[d]=r}
  return {r:o(j.r),p:o(j.p),d:day(j.d),t:ts(j.t),h:j.h?h:(NET.quick.data||{}).h||{}}}},
 // today's visitor rates, laid over the admin's sheet
 live:{u:'/api/rate-submissions?live=1',keep:'fn_app_live',pick:j=>({date:day(j.date),doc:arr(j.doc),ready:arr(j.ready),feed:arr(j.feed)})},
 trend:{u:'/api/rate-trend?kind=ready',pick:j=>Object.fromEntries(Object.entries(obj(j.days)).filter(([d,v])=>isDate(d)&&v&&typeof v==='object'))},
 gallery:{u:'/api/gallery',keep:'fn_app_gallery',pick:j=>list(j,'images').filter(i=>/^[\w-]+$/.test(i.id)&&okUrl(i.url)).map(i=>({id:i.id,url:i.url,caption:txt(i.caption),target:['doc','ready','all'].includes(i.target)?i.target:'all',createdAt:ts(i.createdAt)}))},
 feed:{u:'/api/gallery?feed=1',keep:'fn_app_feed',pick:j=>({at:ts(j.updatedAt),list:list(j,'feeds').map(f=>({id:txt(f.id,40),company:txt(f.company,80),product:txt(f.product,100),type:txt(f.type,40),weight:txt(f.weight,30),price:pos(f.price),prev:pos(f.prevPrice),changed:day(f.changed)})).filter(f=>f.price)})},
 books:{u:'/api/gallery?books=1',keep:'fn_app_books',pick:j=>(bkOwn(j.own),pbSet(j.paid),list(j,'books')).filter(b=>okId(b.id)&&okUrl(b.pdfUrl)).map(b=>({id:b.id,title:txt(b.title),author:txt(b.author,100),desc:txt(b.desc,500),cover:okUrl(b.cover)?b.cover:'',pdfUrl:b.pdfUrl,pdfKb:pos(b.pdfKb),downloads:pos(b.downloads),createdAt:ts(b.createdAt)}))},
 reports:{u:'/api/feedback?reports=1',pick:j=>{if(!j.d||typeof j.d!=='object')throw 0;return {date:txt(j.date,10),d:Object.fromEntries(Object.entries(j.d).map(([k,l])=>[txt(k,40),arr(l).map(r=>({f:r.f||{},t:ts(r.t),n:txt(r.n,40),a:r.a===1,i:txt(r.i,20)}))]))}}},
 ufeed:{u:'/api/rate-submissions?feed=1',pick:j=>list(j,'items').map(e=>({kind:e.kind==='doc'?'doc':e.kind==='feed'?'feed':'ready',label:txt(e.label,120),zoneId:txt(e.zoneId,24),values:e.values||{},name:txt(e.name,40),t:ts(e.t),ok:e.ok===true,a:e.a===1,i:txt(e.i,20)}))},
 top:{u:'/api/rate-submissions?top=1',pick:j=>({days:pos(j.days),people:pos(j.people),top:list(j,'top').map(g=>({who:txt(g.who,10),name:txt(g.name,40),count:pos(g.count),today:pos(g.today)}))})},
 market:{u:'/api/market',pick:j=>list(j,'items').filter(i=>okId(i.id)).map(adClean)},
 wanted:{u:'/api/market?kind=buy',pick:j=>list(j,'items').filter(i=>okId(i.id)).map(adClean)},
 views:{u:'/api/live-visitors?views=1',pick:j=>j},
 // how many phones are using the app right now (a number only; CDN copy about 30 s)
 // the newest chat message ids (one shared CDN copy, about 30 s): only to count unread messages
 chatmeta:{u:'/api/rate-submissions?chat=1&meta=1',pick:j=>({list:arr(j.list).filter(e=>/^m-\d{13}-[a-f0-9]{6}$/.test(e.id)).map(e=>({id:e.id,w:txt(e.w,8)}))})},
 online:{u:'/api/live-visitors?online=1',pick:j=>{if(!Number.isFinite(Number(j.now)))throw 0;return {n:pos(j.now),at:Date.now()}}}
};
const NET={};
for(const k in SRC){NET[k]={data:null,state:'idle',at:0};if(SRC[k].keep){try{const c=JSON.parse(localStorage.getItem(SRC[k].keep));if(c){NET[k].data=c;NET[k].got=Number(localStorage.getItem(SRC[k].keep+'_t'))||0}}catch(e){}}}
// force: ask again now.  fresh: skip the CDN copy (only right after this phone sent something)
// quiet: a background re-check; the screen is redrawn only if something changed
async function need(k,{force=false,fresh=false,quiet=false}={}){const n=NET[k],s=SRC[k];
 if(n.state==='loading'&&!fresh)return;
 if(!force&&!fresh&&n.at&&Date.now()-n.at<60000&&!(quiet&&n.state==='fail'))return;
 const silent=quiet&&(!!n.data||n.state==='fail'),was=n.state,mine=n.at=Date.now();
 if(!silent){n.state='loading';redraw()}
 let changed=!silent;
 try{const data=s.pick(await getJSON(fresh?s.u+(s.u.includes('?')?'&':'?')+'t='+mine:s.u,fresh?{cache:'no-store'}:{}));
  if(n.at!==mine)return;changed=changed||was!=='ok'||JSON.stringify(data)!==JSON.stringify(n.data);n.data=data;n.state='ok';n.fails=0;n.got=Date.now();if(s.keep){try{localStorage.setItem(s.keep,JSON.stringify(data));localStorage.setItem(s.keep+'_t',String(n.got))}catch(e){}}
  if(k==='site')setTimeout(()=>document.querySelectorAll('.fetched').forEach(e=>e.textContent=fetchedText()),0);
 }catch(e){if(n.at!==mine)return;changed=changed||was!=='fail';n.state='fail';n.fails=(n.fails||0)+1}
 if(changed)silent?softRedraw():redraw();
}
// a background change must not close a list the farmer has open: wait until they leave it
let redrawLater=false;
function softRedraw(){const el=document.activeElement;
 if(el&&el.closest&&el.closest('#dyn')&&(el.tagName==='SELECT'||el.type==='date')){redrawLater=true;return}
 redrawLater=false;const x=$('.chips.scroll')?.scrollLeft||0;redraw();const c=$('.chips.scroll');if(c)c.scrollLeft=x}
document.addEventListener('focusout',()=>{if(redrawLater)setTimeout(softRedraw,0)});
function redraw(){if(PART[view]&&$('#app'))PART[view]();if(typeof paintUnread==='function')paintUnread();if(typeof paintNew==='function')paintNew()}
// the one admin badge (chat, community, "কিনতে চাই", comments, messages, rate lists, leaderboard): only the server sets it, for the Gmails on the admin list
const ADMB='<em class="fnadm"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.400 9.200-8 11-4.600-1.800-8-6-8-11V5z"/><path class="t" d="M8.300 11.900l2.600 2.600 4.900-5.100"/></svg>অ্যাডমিন</em>';
const ptTag=(tbl,pt,cls,adm)=>adm||pt==='admin'?ADMB:tbl[pt]?`<em class="${cls}">${tbl[pt]}</em>`:'';
const fill=(sel,html)=>{const el=$(sel);if(el)el.innerHTML=html};
// a failed fetch must never look like "nothing there"
const status=(k,what)=>{const n=NET[k];return n.state==='loading'?`<div class="skel" aria-busy="true" aria-label="${what} আনা হচ্ছে"><i></i><i></i><i></i></div>`:n.state==='fail'?(n.data?'':`<button class="rtdot" data-act="retry" data-key="${k}" aria-label="আবার আনুন">↻ আবার আনুন</button>`):''};
const follows=()=>{const s=NET.site.data?.settings||{};return {yt:s.youtubeUrl||YT,fb:s.followFbUrl||FB}};
// Google sign-in: inside the app (APK >= 22) a Custom Tab opens over the app; in a browser a small popup window
function openAuth(u,w){if(window.FNApp&&typeof FNApp.openAuth==='function'){try{FNApp.openAuth(u);return}catch(e){}}if(w&&!w.closed){try{w.location.href=u;w.focus();return}catch(e){}}openExt(u)}
function openExt(u){const a=document.createElement('a');a.href=u;a.target='_blank';a.rel='noopener noreferrer';document.body.appendChild(a);a.click();a.remove()}
async function shareText(text){
 try{if(navigator.share){await navigator.share({text});return}}catch(e){return}
 openExt('https://wa.me/?text='+encodeURIComponent(text));
}
A.retry=e=>need(e.dataset.key,{force:true});

// profile contact (owner, 5 Dec 2026): mobile number + district of the signed-in profile, shown next to the name everywhere
// a person's mobile number: Bangladesh 01XXXXXXXXX, other countries +<code><number> (twin of api/_phone.js)
const PH_ANY=/^(?:01[3-9]\d{8}|\+(?!880)[1-9]\d{7,14})$/;
// typed number + chosen country code ('88' = Bangladesh, '' = other: the whole number is typed) -> the stored form, '' = not valid
const PH_CC=[['88','বাংলাদেশ',11,11],['60','মালয়েশিয়া',9,10],['966','সৌদি আরব',9,9],['971','আরব আমিরাত',9,9],['974','কাতার',8,8],['968','ওমান',8,8],['965','কুয়েত',8,8],['973','বাহরাইন',8,8],['65','সিঙ্গাপুর',8,8],['91','ভারত',10,10],['960','মালদ্বীপ',7,7],['962','জর্ডান',9,9],['961','লেবানন',7,8],['39','ইতালি',9,10],['44','যুক্তরাজ্য',10,10],['1','আমেরিকা / কানাডা',10,10],['82','দক্ষিণ কোরিয়া',9,10],['81','জাপান',10,10],['351','পর্তুগাল',9,9],['30','গ্রিস',10,10],['34','স্পেন',9,9],['33','ফ্রান্স',9,9],['49','জার্মানি',10,11],['27','দক্ষিণ আফ্রিকা',9,9],['61','অস্ট্রেলিয়া',9,9]];
const phAny=(v,cc='88')=>{let s=en(v||'').replace(/[^\d+]/g,'').replace(/^00/,'+');
 const bd=/^(?:\+?88)?(01[3-9]\d{8})$/.exec(s);if(bd&&(cc==='88'||cc==='60'||s[0]==='+'))return bd[1]; // 01[3-9]+8 digits is no Malaysian mobile: a Bangladeshi number typed with Malaysia chosen
 if(s[0]==='+')return PH_ANY.test(s)?s:'';
 if(cc==='88')return '';
 const c=PH_CC.find(x=>x[0]===cc);if(!c)return PH_ANY.test('+'+s)?'+'+s:'';
 s=s.replace(/^0+/,'');if(s.length>c[3]&&s.startsWith(cc))s=s.slice(cc.length).replace(/^0+/,'');
 return s.length>=c[2]&&s.length<=c[3]?'+'+cc+s:''};
const myContact=()=>{try{const l=JSON.parse(localStorage.getItem('fn_pf')||'null');return{ph:l&&PH_ANY.test(l.ph||'')?l.ph:'',dt:l&&l.dt?String(l.dt).slice(0,60):''}}catch(e){return{ph:'',dt:''}}};
const contactLine=m=>{const ph=PH_ANY.test(m.ph||'')?m.ph:'',dt=m.dt?esc(String(m.dt).slice(0,60)):'';return ph||dt?`<span class="cline">${dt?`<i>📍 ${dt}</i>`:''}${ph?`<button class="telbtn" data-act="showTel" data-ph="${ph}" aria-label="ফোন নম্বর দেখুন">📞</button>`:''}</span>`:''};

// names the chat/community servers refuse (same list as api/_chat.js RESERVED_NAME): checked here first so the name box opens at once
const badName=n=>/admin|moderator|fosholnexa|ফসলনেক্সা|অ্যাডমিন|এডমিন|এ্যাডমিন|অ্যাডমীন|মডারেটর/i.test(String(n||""));
