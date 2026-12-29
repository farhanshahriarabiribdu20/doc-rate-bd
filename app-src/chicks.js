// ---------- বাচ্চা বিক্রি (owner, 29 Dec 2026: chick sales must be in focus so that dealers and paikars stay active) ----------
// The same ads as the marketplace (api/market.js, product `doc`), with breed `cb`, company `cc`, ready day `cd`. One post shows on Home, here, in খামারি আড্ডা and in
// কেনা-বেচা. No list of its own and no new request: everything is read from NET.market. Comments = piccom.js with the ad's id (ml-…).
const CHB=[['broiler','ব্রয়লার','chick_broiler'],['color','কালার বার্ড','chick_color'],['sonali','সোনালী','chick_sonali'],['layer','লেয়ার','chick_layer'],['cock','কক','chick_cock'],['fayoumi','ফাওমি','chick'],['desi','দেশি','chick'],['duck','হাঁস','duck'],['quail','কোয়েল','quail'],['other','অন্যান্য','chick']];
const chB=it=>CHB.find(b=>b[0]===it.cb)||CHB[9],chName=it=>it.cb&&it.cb!=='other'?chB(it)[1]+' বাচ্চা':'বাচ্চা (DOC)';
const CHF={b:'all',d:'',lim:20};
const chAds=()=>(NET.market.data||[]).filter(x=>x.product==='doc').sort((a,b)=>b.createdAt-a.createdAt);
const chWhen=d=>!d?'':d<=today()?'এখনই পাওয়া যাবে':longDay(d).replace(/ [০-৯]{4}$/,'')+' পাওয়া যাবে';
const chPrice=it=>it.price?`৳ ${fmt(it.price)} <small>প্রতি পিস</small>`:'দর আলোচনা সাপেক্ষে';
const chMsg=it=>`আসসালামু আলাইকুম, ফসল নেক্সা অ্যাপে আপনার ${chName(it)} বিক্রির পোস্ট দেখলাম। বিস্তারিত জানতে চাই।`;
function chCard(it){const ph=phoneOk(it.phone)?it.phone:'',p=it.imgs[0],own=myAds().some(x=>x.id===it.id);
 return `<article class="card wtp chpost"><div class="cmh">${cmAv(it.sellerName||'?','',it)}<div class="cmwho"><div class="cmnm"><b class="nm">${esc(it.sellerName)}</b>${it.verified?'<em class="cmtag">✔ যাচাইকৃত</em>':''}${it.gv?'<em class="cmtag">✓ Google</em>':''}</div><small>${cmAgo(it.createdAt)} • ${[it.location,it.district].filter(Boolean).map(esc).join(', ')}</small></div></div>
 <div class="chbox"><span class="chtag">বাচ্চা বিক্রি</span><div class="chtop">${img(chB(it)[2])}<div><b>${chName(it)}${nb(it.createdAt)}</b>${it.cc?`<small>${esc(it.cc)}</small>`:''}</div><strong>${chPrice(it)}</strong></div><div class="chinf"><span>${fmt(it.quantity)} ${(UNITS[it.unit]||UNITS.pcs)[0]}</span>${it.cd?`<span>${chWhen(it.cd)}</span>`:''}</div>${it.details?`<p class="cmtx">${cmText(it.details)}</p>`:''}</div>
 ${p?`<button class="chpic" data-act="openPic" data-src="${esc(p)}" aria-label="ছবি বড় করে দেখুন"><img src="${esc(p)}" alt="" loading="lazy"></button>`:''}
 ${own?`<button class="btn line" data-act="adOp" data-op="sold" data-id="${it.id}">বিক্রি হয়ে গেছে</button>`:ph?`<div class="chact"><a class="btn gold" href="tel:${ph}">${svg('phone')} ফোন করুন</a><a class="btn line" href="https://wa.me/88${ph}?text=${encodeURIComponent(chMsg(it))}" target="_blank" rel="noopener">WhatsApp</a></div><p class="chsafe">বাচ্চা না দেখে অগ্রিম টাকা দেবেন না</p>`:''}
 <div class="chft">${pcBar(it.id)}<button class="chsh" data-act="chShare" data-id="${it.id}">${CMI.share}<span>শেয়ার</span></button></div>${own||reported().includes(it.id)?'':`<button class="see" data-act="reportAd" data-id="${it.id}">সমস্যা আছে? জানান</button>`}</article>`}
const chNone=t=>empty('chick',t,'<button class="btn gold" data-act="chNew">বাচ্চা বিক্রির পোস্ট দিন</button>');
// the "বাচ্চা বিক্রি" filter of খামারি আড্ডা
const chFeed=()=>{const l=chAds();return '<button class="btn gold" data-act="chNew">+ বাচ্চা বিক্রির পোস্ট দিন</button>'+(l.length?l.slice(0,20).map(chCard).join('')+(l.length>20?listrow('chicks','chick','সব বাচ্চার পোস্ট দেখুন'):''):status('market','পোস্ট')||'<div class="card">এখনো কোনো বাচ্চার পোস্ট নেই।</div>')};
// Home: right under today's chick price
function chHome(){const l=chAds().slice(0,3);
 return `<div class="card chhome"><div class="lrow cardhead"><span><b>${img('chick')}বাচ্চা বিক্রি</b></span><button class="see" data-go="chicks">সব দেখুন ›</button></div>${l.map(it=>`<button class="chrow" data-go="chicks">${it.imgs[0]?`<img class="ph" src="${esc(it.imgs[0])}" alt="" loading="lazy">`:img(chB(it)[2])}<span><b>${chName(it)}${nb(it.createdAt)}</b><small>${[it.cc,fmt(it.quantity)+' '+(UNITS[it.unit]||UNITS.pcs)[0],it.district].filter(Boolean).map(esc).join(' · ')}</small></span><strong>${it.price?'৳'+fmt(it.price):'আলোচনা'}</strong></button>`).join('')}<button class="btn gold" data-act="chNew">+ বাচ্চা বিক্রির পোস্ট দিন</button></div>`}
{const p0=PART.home;PART.home=()=>{p0();fill('#homeChick',chHome())}}

V.chicks=()=>head('বাচ্চা বিক্রি','chick','home')+`<main><button class="btn gold addbtn" data-act="chNew">+ বাচ্চা বিক্রির পোস্ট দিন</button>
<div class="grid2"><select data-change="chb" aria-label="কোন বাচ্চা"><option value="all">সব বাচ্চা</option>${CHB.map(b=>`<option value="${b[0]}" ${CHF.b===b[0]?'selected':''}>${b[1]}</option>`).join('')}</select><select data-change="chd" aria-label="জেলা">${districtOptions(CHF.d,'সব জেলা')}</select></div><div id="dyn" class="stack"></div><button class="btn line" data-go="myads">আমার পোস্ট</button></main>`;
PART.chicks=()=>{const all=chAds(),l=all.filter(x=>(CHF.b==='all'||(x.cb||'other')===CHF.b)&&(!CHF.d||x.district===CHF.d));
 fill('#dyn',l.length?l.slice(0,CHF.lim).map(chCard).join('')+(l.length>CHF.lim?`<button class="btn line" data-act="chMore">আরও দেখুন (${bn(l.length-CHF.lim)}টি)</button>`:''):status('market','পোস্ট')||(NET.market.data?chNone(all.length?'এই বাছাইয়ে কোনো পোস্ট নেই':'এখনো কোনো বাচ্চার পোস্ট নেই'):''));if(l.length)pcLoad()};
LOAD.chicks=()=>{CHF.lim=20;need('market')};
WATCH.chicks=()=>['market'];EVERY.market=120000;
Object.assign(CHANGE,{chb(el){CHF.b=el.value;CHF.lim=20;PART.chicks()},chd(el){CHF.d=el.value;CHF.lim=20;PART.chicks()}});

// ---------- the form ----------
let CD=null,CDat=0;
const chf=(k,l,x='')=>`<label for="c-${k}">${l}</label><input id="c-${k}" data-input="chf" data-k="${k}" value="${esc(CD[k]||'')}" ${x}>`;
V.chpost=()=>{if(!CD)CD=chBlank();
 return head('বাচ্চা বিক্রির পোস্ট','chick','chicks')+`<main><div class="card"><label style="margin:0">কোন বাচ্চা? *</label><div class="chsel">${CHB.map(b=>`<button class="${CD.cb===b[0]?'on':''}" data-act="chPick" data-id="${b[0]}" aria-pressed="${CD.cb===b[0]}">${img(b[2])}<b>${b[1]}</b></button>`).join('')}</div>
 ${chf('cc','কোম্পানি বা হ্যাচারি','maxlength="30" placeholder="যেমন: কোম্পানির নাম"')}
 <div class="grid2"><div>${chf('quantity','কত পিস? *','inputmode="numeric" maxlength="9"')}</div><div>${chf('price','প্রতি পিস দাম ৳','inputmode="decimal" maxlength="7" placeholder="ফাঁকা = আলোচনা"')}</div></div>
 <div class="grid2"><div><label for="c-cd">কবে পাওয়া যাবে?</label><input id="c-cd" type="date" data-change="chf" data-k="cd" min="${today()}" value="${esc(CD.cd)}"></div><div><label for="c-district">জেলা *</label><select id="c-district" data-change="chf" data-k="district">${districtOptions(CD.district,'জেলা বেছে নিন')}</select></div></div>
 ${chf('location','এলাকা বা দোকানের ঠিকানা *','maxlength="80" placeholder="যেমন: কালিয়াকৈর বাজার"')}${chf('phone','মোবাইল নম্বর *','type="tel" maxlength="20" placeholder="01XXXXXXXXX"')}
 <label for="c-details">আর কিছু বলার থাকলে</label><textarea id="c-details" class="plain" data-input="chf" data-k="details" maxlength="300">${esc(CD.details)}</textarea>
 <input id="chphoto" class="phin" type="file" accept="image/*" data-change="chphoto"><label class="photobtn" for="chphoto">${svg('camera')} ছবি তুলুন বা বাছুন *</label><div id="chprev">${chPrev()}</div>${hp}</div>
 <div id="err" class="card warn" hidden role="alert"></div><button class="btn gold" data-act="chSend" id="go">পোস্ট করুন</button></main>`};
const chPrev=()=>CD&&CD.photo?`<div class="preview"><img src="${esc(CD.photo)}" alt="বাছাই করা ছবি"><button class="small" data-act="chDrop">ছবি সরান</button></div>`:'';
const chBlank=()=>{const p=pfOf(),o=store('fn_seller_profile',{});return {cb:'',cc:p.type==='dealer'||p.type==='company'?p.cn||'':'',quantity:'',price:'',cd:today(),district:p.dt||myDistrict()||'',location:o.loc||'',phone:/^01[3-9]\d{8}$/.test(p.ph||'')?p.ph:o.phone||'',details:'',photo:''}};
LOAD.chpost=()=>{CDat=Date.now()};
Object.assign(INPUT,{chf(el){if(CD)CD[el.dataset.k]=el.value}});
Object.assign(CHANGE,{chf(el){if(CD)CD[el.dataset.k]=el.value},async chphoto(el){const f=el.files&&el.files[0];el.value='';if(!f||!CD)return;
 try{let u=await shrink(f,1000,.75);if(u.length>540000)u=await shrink(f,800,.6);if(u.length>540000)return toast('ছবিটি অনেক বড়, অন্য ছবি দিন');CD.photo=u;fill('#chprev',chPrev())}catch(e){toast('ছবিটি পড়া যায়নি, অন্য ছবি দিন')}}});
Object.assign(A,{
 chNew(e,it){if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন'),A.pfOpen();
  if(it)CD={...chBlank(),cb:it.cb,cc:it.cc,quantity:String(it.quantity||''),price:it.price?String(it.price):'',district:it.district,location:it.location,phone:it.phone,details:it.details};
  go('chpost')},
 chPick(e){CD.cb=e.dataset.id;document.querySelectorAll('.chsel button').forEach(b=>{const on=b===e;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})},
 chDrop(){CD.photo='';fill('#chprev','')},chMore(){CHF.lim+=20;PART.chicks()},
 chShare(e){const it=chAds().find(x=>x.id===e.dataset.id);if(!it)return;fnShareText(`🐥 ${chName(it)} বিক্রি হবে${it.cc?' ('+it.cc+')':''}\n${fmt(it.quantity)} পিস, ${it.price?'৳'+fmt(it.price)+' প্রতি পিস':'দর আলোচনা সাপেক্ষে'}${it.cd?'\n🗓 '+chWhen(it.cd):''}\n📍 ${[it.location,it.district].filter(Boolean).join(', ')}\n📞 ${it.sellerName}: ${it.phone}\n\nআরও বাচ্চার খবর ফসল নেক্সা অ্যাপে:\n${PLAYLINK}`)},
 async chSend(){if(posting)return;const d=CD,a=dmAuth();if(!a)throw 'আগে প্রোফাইলে লগইন করুন';
  if(!d.cb)throw 'কোন বাচ্চা তা বেছে নিন';const q=Number(en(d.quantity));if(!(q>=1&&Number.isInteger(q)))throw 'কত পিস বাচ্চা তা লিখুন';
  const price=en(d.price);if(price&&!(Number(price)>0&&Number(price)<=1000))throw 'প্রতি পিস দাম ঠিক করে লিখুন';
  if(d.cd&&!isDate(d.cd))throw 'তারিখটি ঠিক নেই';if(!d.district)throw 'জেলা বেছে নিন';if(d.location.trim().length<2)throw 'এলাকা বা ঠিকানা লিখুন';
  const phone=en(d.phone).replace(/[\s-]/g,'').replace(/^\+?88/,'');if(!/^01[3-9]\d{8}$/.test(phone))throw 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)';if(!d.photo)throw 'বাচ্চার একটা ছবি দিন';
  posting=true;const b=$('#go');b.disabled=true;b.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
  const r=await postJSON('/api/market',{action:'post',kind:'sell',name:pfOf().name||'',phone,product:'doc',cb:d.cb,cc:d.cc.trim(),cd:d.cd,quantity:q,unit:'pcs',age:'',ageUnit:'day',price,district:d.district,location:d.location.trim(),details:d.details,images:[d.photo],dev:chatDev(),website:$('#hp')?.value||'',formMs:Date.now()-CDat,gid:a.id,gauth:a.auth},60000);
  posting=false;
  if(r.ok){if(r.id&&r.editKey)keep('fn_my_ads',[{id:r.id,key:r.editKey},...myAds()].slice(0,20));keep('fn_seller_profile',{...store('fn_seller_profile',{}),phone,loc:d.location.trim()});CD=null;CHF.b='all';CHF.d='';
   await need('market',{fresh:true});if(view==='chpost')navBack()||go('chicks');toast('পোস্ট হয়ে গেছে, ৭ দিন থাকবে');return}
  const m=r.error||'উত্তর পাওয়া যায়নি। পোস্ট চলে গিয়ে থাকতে পারে, আবার দেওয়ার আগে তালিকা দেখুন।';if(view==='chpost'&&b.isConnected){b.disabled=false;b.textContent='পোস্ট করুন';showError(m)}else toast(m)}
});
