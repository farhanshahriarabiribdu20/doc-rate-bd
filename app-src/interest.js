// ---------- "আগ্রহী" on every ad (owner, 30 Dec 2026) ----------
// A paikar taps "আগ্রহী" -> the seller is told -> he sees who it is ("আমার বিজ্ঞাপন") and may ask for the number -> the paikar is told, says yes or no ("আমার আগ্রহ") ->
// the seller gets the number with a call button. Nobody else ever sees the names or the number. Server: api/_piccom.js (int, myint, myph), api/market.js (interested).
const INSTAR='<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.500 9.700l5.900-.800z"/></svg>'.replace('3.500 9.700l5.900-.800','3.5 9.7l5.9-.8');
const IN={items:null,at:0,state:'idle',ad:'',list:null,busy:false};
const inMap=()=>cmGet('fn_ad_int',{}),inOwn=id=>myAds().find(x=>x.id===id);
const inAuth=()=>{const a=ptAuth();return a?{gid:a.id,gauth:a.auth}:null};
const inAd=id=>[...NET.market.data||[],...NET.wanted.data||[],...mine.items||[]].find(x=>x.id===id);
function inSet(id,v){const l=inMap();if(v)l[id]=1;else delete l[id];const k=Object.keys(l);if(k.length>200)k.slice(0,k.length-200).forEach(x=>delete l[x]);cmSet('fn_ad_int',l)}
// the bar of an ad: seen + interested, like + comment, and the "আগ্রহী" row
function inBar(id){const p=PC.pics[id];if(!PC.on||!p)return '';const on=!!pcLikes()[id],n=p.items.length,own=!!inOwn(id),io=!!inMap()[id],it=inAd(id)||{};
 const ask=it.kind==='buy'?'আপনার কাছে থাকলে চাপ দিন':it.product==='doc'?'কিনতে চাইলে চাপ দিন':'আপনি পাইকার হলে চাপ দিন';
 const seen=[p.vw?`${bn(p.vw)} জন দেখেছেন`:'',p.it?`${bn(p.it)} জন আগ্রহী`:''].filter(Boolean).join(' · ');
 return `${seen?`<div class="pcvw">${CMI.eye}<span>${seen}</span></div>`:''}<div class="pcbar"><button class="${on?'on':''}" data-act="pcLike" data-id="${id}" aria-pressed="${on}">${CMI.like}<span>লাইক${p.lk?' '+bn(p.lk):''}</span></button><button data-act="pcOpen" data-id="${id}">${CMI.cmt}<span>কমেন্ট${n?' '+bn(n):''}</span></button></div>`
 +(own?`<div class="inrow"><span>${p.it?`${bn(p.it)} জন আগ্রহী`:'এখনো কেউ আগ্রহ জানাননি'}</span>${p.it?`<button class="inbtn" data-act="inWho" data-id="${id}">কারা দেখুন</button>`:''}</div>`
 :`<div class="inrow ${io?'on':''}"><span>${io?'বিক্রেতাকে জানানো হয়েছে'.replace('বিক্রেতা',it.kind==='buy'?'ক্রেতা':'বিক্রেতা'):ask}</span><button class="inbtn ${io?'on':''}" data-act="inTap" data-id="${id}" aria-pressed="${io}">${INSTAR}আগ্রহী</button></div>`)}
// ---- the seller: who is interested, ask for the number, call
function inSheet(){const o=document.getElementById('pcSheet');if(o)o.remove();PC.open='';const s=document.createElement('div');s.id='pcSheet';
 s.innerHTML=`<div class="pcback" data-act="pcX"></div><div class="pcpanel" role="dialog" aria-modal="true" aria-label="কারা আগ্রহী"><div class="pctop"><b>কারা আগ্রহী</b><button class="pcx" data-act="pcX" aria-label="বন্ধ করুন">${IC_X}</button></div><div id="inList"></div></div>`;document.body.appendChild(s);document.body.classList.add('pcopen');inPaint()}
function inPaint(){const el=document.getElementById('inList');if(!el)return;const l=IN.list;
 el.innerHTML=!l?'<p class="pcnone">আনা হচ্ছে…</p>':l==='fail'?`<p class="pcnone">আনা যায়নি</p><button class="btn line" data-act="inWho" data-id="${IN.ad}">আবার চেষ্টা করুন</button>`:!l.length?'<p class="pcnone">এখনো কেউ আগ্রহ জানাননি</p>':l.map(m=>`<div class="inp"><div class="inpt">${cmAv(m.name,'sm',m)}<div><b>${esc(m.name)}</b>${ptTag(CM_TAG,m.pt,'cmtag')}<small>${[m.dt?esc(m.dt):'',cmAgo(m.t)].filter(Boolean).join(' · ')}</small></div></div>
 <div class="inpb">${m.ph?`<a class="btn gold" href="tel:${m.ph}">${svg('phone')} ${esc(m.ph)}</a><a class="btn line" href="https://wa.me/${m.ph[0]==='+'?m.ph.slice(1):'88'+m.ph}" target="_blank" rel="noopener">WhatsApp</a>`:`${m.no?'<span class="inst">নম্বর দিতে চাননি</span>':m.ask?'<span class="inst">নম্বর চাওয়া হয়েছে</span>':`<button class="btn gold" data-act="inAsk" data-pid="${m.pid}">নম্বর চান</button>`}<button class="btn line" data-act="inDm" data-pid="${m.pid}" data-name="${esc(m.name)}">মেসেজ</button>`}</div></div>`).join('')}
async function inFetch(ask){const o=inOwn(IN.ad);if(!o)return;const id=IN.ad,r=await postJSON('/api/market',{action:'interested',id,key:o.key,...(ask?{ask}:{})},12000);if(IN.ad!==id)return;
 if(!r.ok){if(ask)toast(r.error||'পাঠানো যায়নি, আবার চেষ্টা করুন');else IN.list='fail';return inPaint()}
 IN.list=arr(r.items).filter(m=>/^p-[a-f0-9]{16}$/.test(m.pid||'')).map(m=>({pid:m.pid,name:txt(m.name,30)||'একজন ইউজার',pt:CM_TAG[m.pt]?m.pt:'',dt:txt(m.dt,60),t:ts(m.t),ask:m.ask?1:0,no:m.no?1:0,ph:PH_ANY.test(m.ph||'')?m.ph:''}));inPaint();if(ask)toast('নম্বর চাওয়া হয়েছে')}
// ---- the paikar: what I am interested in, and who wants my number
async function inLoad(force){const a=inAuth();if(!a||IN.busy||(!force&&Date.now()-IN.at<60000))return;IN.busy=true;const r=await postJSON(PC_URL,{action:'myint',dev:cmDev(),...a},12000);IN.busy=false;
 if(!r.ok){if(!IN.items)IN.state='fail'}else{IN.state='ok';IN.at=Date.now();IN.items=arr(r.items).filter(i=>/^ml-/.test(i.id)).map(i=>({id:i.id,t:ts(i.t),ask:i.ask?1:0,given:i.given?1:0,no:i.no?1:0,sn:txt(i.sn,60),product:PRODUCTS.some(p=>p[0]===i.product)?i.product:'other',customName:txt(i.customName,60),kind:i.kind==='buy'?'buy':'sell',live:i.live?1:0}));
  const m=inMap();IN.items.forEach(i=>{m[i.id]=1});cmSet('fn_ad_int',m)}
 if(view==='ints')PART.ints();inTop()}
const inAsked=()=>(IN.items||[]).filter(i=>i.ask&&!i.given&&!i.no&&i.live);
// a line on top of কেনা-বেচা when a seller is waiting for the number
function inTop(){const el=document.getElementById('inTop'),n=inAsked().length;if(el)el.innerHTML=n?`<button class="card item inask" data-go="ints">${img('phone')}<span><b>${bn(n)} জন বিক্রেতা আপনার নম্বর চান</b></span><b class="chev">›</b></button>`:''}
V.ints=()=>head('আমার আগ্রহ','cart','sell')+'<main><div id="inl" class="stack"></div></main>';
PART.ints=()=>{const l=IN.items;fill('#inl',!inAuth()?'<div class="card">আগে লগইন করুন।</div>':!l?IN.state==='fail'?'<button class="rtdot" data-act="inAgain" aria-label="আবার আনুন">↻ আবার আনুন</button>':'<div class="skel" aria-busy="true"><i></i><i></i></div>':!l.length?empty('cart','আপনি এখনো কোনো বিজ্ঞাপনে আগ্রহ জানাননি।','<button class="btn gold" data-go="sell">কেনা-বেচা দেখুন</button>'):l.map(i=>`<div class="card inc ${i.ask&&!i.given&&!i.no&&i.live?'hot':''}"><button class="lrow inad" data-act="inAdGo" data-id="${i.id}">${img(prodOf(i)[2])}<span><b>${esc(prodName(i))}</b><small>${esc(i.sn)} · ${cmAgo(i.t)}</small></span>${i.live?'<b class="chev">›</b>':''}</button>
 ${!i.live?'<span class="inst">বিজ্ঞাপনটি শেষ হয়ে গেছে</span>':i.given?'<span class="inst ok">আপনার নম্বর দেওয়া হয়েছে</span>':i.ask&&!i.no?`<p class="inq">${esc(i.sn)} আপনার নম্বর জানতে চান</p><div class="inpb"><button class="btn gold" data-act="inGive" data-id="${i.id}">নম্বর দিন</button><button class="btn line" data-act="inNo" data-id="${i.id}">দেব না</button></div>`:i.no?`<div class="inpb"><span class="inst">নম্বর দেননি</span><button class="btn line" data-act="inGive" data-id="${i.id}">নম্বর দিন</button></div>`:'<span class="inst">বিক্রেতাকে জানানো হয়েছে</span>'}</div>`).join(''))};
LOAD.ints=()=>{if(!NET.market.data)need('market',{quiet:true});inLoad(true)};
async function inAnswer(id,ok,ph){const a=inAuth(),i=(IN.items||[]).find(x=>x.id===id);if(!a||!i||i.busy)return;i.busy=1;const r=await postJSON(PC_URL,{action:'myph',pic:id,ok:ok?1:0,ph:ph||'',dev:cmDev(),...a},12000);i.busy=0;
 if(!r.ok)return toast(r.error||'পাঠানো যায়নি, আবার চেষ্টা করুন');i.given=ok?1:0;i.no=ok?0:1;if(view==='ints')PART.ints();inTop();toast(ok?'আপনার নম্বর বিক্রেতা পেয়ে গেছেন':'নম্বর দেওয়া হয়নি')}
Object.assign(A,{
 async inTap(e){const id=e.dataset.id,p=PC.pics[id],a=inAuth();if(!p||p.inting)return;if(!a)return toast('আগে প্রোফাইলে লগইন করুন');p.inting=true;PC.act=(PC.act||0)+1;PC.bust=true;
  const set=(v,d)=>{inSet(id,v);p.it=Math.max(0,p.it+d);pcBars()},on=!inMap()[id];set(on,on?1:-1);
  const r=await postJSON(PC_URL,{action:'int',pic:id,v:on?1:0,dev:cmDev(),...a},12000);p.inting=false;IN.at=0;
  if(r.ok){pcWho(r);p.it=pos(r.it);pcBars()}else{set(!on,on?-1:1);toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}},
 inWho(e){IN.ad=e.dataset.id;IN.list=null;inSheet();inFetch()},
 inAsk(e){e.disabled=true;inFetch(e.dataset.pid)},
 inDm(e){pcClose();A.wtDm(e)},
 inAgain(){IN.state='idle';PART.ints();inLoad(true)},
 inAdGo(e){const i=(IN.items||[]).find(x=>x.id===e.dataset.id);if(i&&i.live)go('one','a:'+i.id)},
 inGive(e){const ph=myContact().ph,id=e.dataset.id,i=(IN.items||[]).find(x=>x.id===id);if(!ph)return A.pfOpen();if(i)askYesNo('inph'+id,{title:'আপনার নম্বর দেবেন?',text:`${i.sn} আপনার ${bn(ph)} নম্বরটি দেখতে পাবেন, আর কেউ না।`,yes:'হ্যাঁ, দিন',no:'না, থাক'},()=>inAnswer(id,true,ph))},
 inNo(e){inAnswer(e.dataset.id,false)}
});
