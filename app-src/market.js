// কেনা-বেচা: the website's marketplace (same ads, same rules). No login; a poster keeps a private edit key
// per ad on this phone (shared with the website, same keys).
const PRODUCTS=[['broiler','ব্রয়লার','broiler','ব্রয়লার মুরগি'],['sonali','সোনালী','sonali','সোনালী মুরগি'],['color','কালার','colorbird','কালার বার্ড'],['layer_hen','লেয়ার','layer','লেয়ার মুরগি (পুরনো/কাল)'],['egg','ডিম','egg','ডিম'],['duck','হাঁস','duck','হাঁস'],['quail','কোয়েল পাখি','quail','কোয়েল পাখি'],['quailegg','কোয়েলের ডিম','egg','কোয়েলের ডিম'],['doc','বাচ্চা','chick','বাচ্চা (DOC)'],['feed','ফিড','feed','ফিড'],['litter','বিষ্ঠা/লিটার','litter','মুরগির বিষ্ঠা / লিটার'],['crop','ধান-ফসল','grain','ধান, চাল, ডাল ও ফসল'],['veg','সবজি','veg','সবজি'],['fruit','ফল','fruit','ফল'],['cow','গরু','cow','গরু / মহিষ'],['goat','ছাগল','goat','ছাগল / ভেড়া'],['fish','মাছ','fish','মাছ'],['milk','দুধ','milk','দুধ ও দুগ্ধজাত'],['seed','সার-বীজ','seed','সার, বীজ ও কৃষি উপকরণ'],['equip','সরঞ্জাম','tool','খাঁচা ও সরঞ্জাম'],['other','অন্যান্য','cart','অন্যান্য']];
const prodOf=it=>PRODUCTS.find(p=>p[0]===it.product)||PRODUCTS[PRODUCTS.length-1];
const prodName=it=>it.customName?String(it.customName):prodOf(it)[3];
const UNITS={kg:['কেজি','প্রতি কেজি'],pcs:['পিস','প্রতি পিস'],hali:['হালি','প্রতি হালি'],dozen:['ডজন','প্রতি ডজন'],bag:['বস্তা','প্রতি বস্তা'],mon:['মণ','প্রতি মণ'],litre:['লিটার','প্রতি লিটার']};
const AGE={day:'দিন',week:'সপ্তাহ',month:'মাস'};
const phoneOk=p=>/^01\d{9}$/.test(p);
const store=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const myAds=()=>{const l=store('fn_my_ads',[]);return Array.isArray(l)?l.filter(x=>x&&x.id&&x.key).slice(0,20):[]};
const sell={tab:'sell',sort:'new',filter:'all',district:'',q:'',rate:'',open:''};
const SORTS=[['new','নতুন আগে'],['dist','আমার জেলা আগে'],['low','কম দাম আগে'],['qty','বেশি পরিমাণ আগে']];
const reported=()=>store('fn_ad_reported',[]);
const savedAds=()=>{const l=store('fn_ad_saved',[]);return Array.isArray(l)?l.filter(x=>typeof x==='string').slice(0,60):[]};
const heart=id=>`<button class="heart ${savedAds().includes(id)?'on':''}" data-act="saveAd" data-id="${esc(id)}" aria-label="সেভ করে রাখুন" aria-pressed="${savedAds().includes(id)}">${svg('fav')}</button>`;
const savedLabel=()=>'❤ সেভ'+(savedAds().length?' ('+bn(savedAds().length)+')':'');
// today's market average for the ad's bird (per kg), only to give the buyer a reference
const REFKEY={broiler:'broilerGrill',sonali:'sonali',color:'colorBird'};
const refPrice=it=>{const k=REFKEY[it.product];if(!k||it.unit!=='kg'||typeof liveReady!=='function')return 0;try{return Math.round(mean(liveReady(),k)||0)}catch(e){return 0}};
const nameOf=it=>it.kind==='buy'?'ক্রেতা':'বিক্রেতা';
const LAYOUTS=[['post','পোস্ট'],['card','বড় কার্ড'],['grid','দুই কলাম'],['list','তালিকা']];
let sellLayout=store('fn_app_sell_layout2','post');if(!LAYOUTS.some(l=>l[0]===sellLayout))sellLayout='post';
const safetyNote='বিজ্ঞাপন বিক্রেতারা নিজেরা দেন। লেনদেনের আগে পণ্য ও বিক্রেতা যাচাই করুন। দাম, ডেলিভারি ও টাকা ক্রেতা-বিক্রেতার নিজেদের বিষয়, ফসলনেক্সা এর দায় নেয় না।';

V.sell=()=>head('কেনা-বেচা','market','home')+`<main>
<button class="btn gold addbtn" id="newbtn" data-act="newAd" data-id="${sell.tab==='buy'?'buy':'sell'}">${sell.tab==='buy'?'+ আমি কিনতে চাই':'+ আমি বিক্রি করতে চাই'}</button>
<div id="inTop"></div><div class="grid3">${[['sell','বিক্রি হবে'],['buy','কিনতে চাই'],['saved',savedLabel()]].map(t=>`<button class="small ${sell.tab===t[0]?'on':''}" data-act="stab" data-id="${t[0]}">${t[1]}</button>`).join('')}</div>
<div class="grid2"><select data-change="sprod" aria-label="কী ধরনের পণ্য">${[['all','সব ধরনের পণ্য'],...PRODUCTS].map(p=>`<option value="${p[0]}" ${sell.filter===p[0]?'selected':''}>${p[1]}</option>`).join('')}</select><select id="sdist" data-change="sdist" aria-label="জেলা">${districtOptions(sell.district,'সব জেলা')}</select></div>
<div class="grid2"><input data-input="sq" value="${esc(sell.q)}" placeholder="এলাকা বা বিক্রেতা" aria-label="খুঁজুন"><select data-change="ssort" aria-label="সাজান">${SORTS.map(o=>`<option value="${o[0]}" ${sell.sort===o[0]?'selected':''}>${o[1]}</option>`).join('')}</select></div>
<div class="laybar" ${sell.tab==='buy'?'hidden':''} role="group" aria-label="দেখার ধরন"><span>দেখার ধরন</span>${LAYOUTS.map(l=>`<button class="small ${sellLayout===l[0]?'on':''}" data-act="slayout" data-id="${l[0]}" aria-pressed="${sellLayout===l[0]}">${l[1]}</button>`).join('')}</div>
<div id="dyn" class="stack"></div>
<div class="grid2"><button class="btn line" data-go="myads">আমার বিজ্ঞাপন</button><button class="btn line" data-go="ints">আমার আগ্রহ</button></div><div class="grid2 one1"><button class="btn line" data-act="${sell.tab==='buy'?'wtRetry':'retry'}" data-key="${sell.tab==='buy'?'wanted':'market'}">আবার আনুন</button></div>
<p class="mut">${safetyNote}</p></main>`;
function adCard(it){
 const p=prodOf(it),u=UNITS[it.unit]||UNITS.kg,phone=String(it.phone||''),imgs=(Array.isArray(it.imgs)?it.imgs:[]).filter(okUrl),r=it.rating,rated=store('fn_rated_listings',{})[it.id];
 const buy=it.kind==='buy',msg=`আসসালামু আলাইকুম, ফসলনেক্সায় আপনার "${prodName(it)}" ${buy?'কেনার':'বিক্রির'} বিজ্ঞাপন দেখলাম। বিস্তারিত জানতে চাই।`,ref=!buy&&pos(it.price)?refPrice(it):0;
 return `<article class="card ad">${heart(it.id)}${chPics(imgs,'adwide')}<div class="adtop">${imgs[0]?'':`<div class="adpic">${img(p[2])}</div>`}<div><b>${esc(prodName(it))}${it.ez?'':` · ${fmt(Number(it.quantity)||0)} ${u[0]}`}</b>${nb(Number(it.createdAt))}<strong>${it.ez?'':pos(it.price)?'৳ '+fmt(Number(it.price))+' '+u[1]+(it.bs?' থেকে':''):'দর আলোচনা সাপেক্ষে'}</strong><small>${[it.location,it.district].filter(Boolean).map(esc).join(', ')}</small><small>${pos(it.age)?'বয়স '+fmt(Number(it.age))+' '+(AGE[it.ageUnit]||'দিন')+' · ':''}${ago(Number(it.createdAt)||Date.now())}</small></div></div>
${ref?`<p class="mut">আজকের বাজার গড় ~৳ ${fmt(ref)} প্রতি কেজি</p>`:''}
${chLines(it)}
${it.details?`<p class="details">${esc(it.details)}</p>`:''}
<p class="seller">${nameOf(it)}: <b>${esc(it.sellerName)}</b>${it.verified?' <em class="ok">✔ যাচাইকৃত</em>':''}${it.gv?' <em class="ok">✓ Google যাচাইকৃত</em>':''}<br>${r&&pos(r.count)?'<small>★ '+fmt(Number(r.avg))+' ('+fmt(Number(r.count))+' জন)</small>':''} ${rated?'<small>· আপনি রেটিং দিয়েছেন</small>':sell.rate===it.id?`<span class="stars">${[1,2,3,4,5].map(n=>`<button data-act="rateAd" data-id="${it.id}" data-n="${n}" aria-label="${n} স্টার">★<i>${bn(n)}</i></button>`).join('')}</span>`:`<button class="see" data-act="rateOpen" data-id="${it.id}">রেটিং দিন</button>`}</p>
${phoneOk(phone)?`<a class="btn link call" href="tel:${phone}">${svg('phone')} ${buy?'ফোন করে জানান':'ফোন করে দরদাম করুন'}</a><div class="grid2"><a class="small link" href="https://wa.me/88${phone}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="small" data-act="shareAd" data-id="${it.id}">শেয়ার</button></div>`:''}${pcBar(it.id)}${reported().includes(it.id)?'':`<button class="see" data-act="reportAd" data-id="${it.id}">সমস্যা আছে? জানান</button>`}</article>`}
// Facebook-style post for an ad (owner, 12 Dec 2026): poster header, tag chip, product box, big picture, call / WhatsApp / share
function adPost(it){
 const p=prodOf(it),u=UNITS[it.unit]||UNITS.kg,phone=String(it.phone||''),imgs=(Array.isArray(it.imgs)?it.imgs:[]).filter(okUrl),buy=it.kind==='buy',ref=!buy&&pos(it.price)?refPrice(it):0;
 const msg=`আসসালামু আলাইকুম, ফসলনেক্সায় আপনার "${prodName(it)}" ${buy?'কেনার':'বিক্রির'} বিজ্ঞাপন দেখলাম। বিস্তারিত জানতে চাই।`,place=[it.location,it.district].filter(Boolean).map(esc).join(', ');
 return `<article class="card wtp adpost">${heart(it.id)}<div class="cmh">${cmAv(it.sellerName||'?','',it)}<div class="cmwho"><div class="cmnm"><b class="nm">${esc(it.sellerName)}</b>${it.verified?'<em class="cmtag">✔ যাচাইকৃত</em>':''}${it.gv?'<em class="cmtag">✓ Google</em>':''}</div><small>${ago(Number(it.createdAt)||Date.now())}${place?' · '+place:''}</small></div></div>
 <div class="wtbox"><span class="wtchip ${buy?'':'sellc'}">${buy?'কিনতে চাই':'বিক্রি হবে'}</span>${nb(Number(it.createdAt))}<b class="wttl">${esc(prodName(it))}${it.ez?'':` · ${fmt(Number(it.quantity)||0)} ${u[0]}`}</b><strong class="wtpr">${it.ez?'':pos(it.price)?'৳ '+fmt(Number(it.price))+' '+u[1]+(it.bs?' থেকে':''):'দর আলোচনা সাপেক্ষে'}</strong>${ref?`<small class="mut">আজকের বাজার গড় ~৳ ${fmt(ref)} প্রতি কেজি</small>`:''}${chLines(it)}${it.details?`<p class="cmtx">${esc(it.details)}</p>`:''}</div>
 ${chPics(imgs,'adwide adpic1')}
 ${phoneOk(phone)?`<div class="wtacts"><a class="btn gold wtbtn call" href="tel:${phone}">${svg('phone')} ফোন করুন</a><a class="small link" href="https://wa.me/88${phone}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp</a><button class="small" data-act="shareAd" data-id="${it.id}">শেয়ার</button></div>`:''}
 ${pcBar(it.id)}
 ${reported().includes(it.id)?'':`<button class="see" data-act="reportAd" data-id="${it.id}">সমস্যা আছে? জানান</button>`}</article>`}
// the two small layouts show the essentials; tapping an ad opens the full card in place
function miniAd(it){const p=prodOf(it),u=UNITS[it.unit]||UNITS.kg,phone=String(it.phone||''),pic1=(Array.isArray(it.imgs)?it.imgs:[]).find(okUrl);
 const cost=it.ez?'':pos(it.price)?'৳ '+fmt(Number(it.price))+' '+u[1]+(it.bs?' থেকে':''):'আলোচনা সাপেক্ষে',qty=it.ez?'':fmt(Number(it.quantity)||0)+' '+u[0],place=esc(it.district||it.location);
 const picture=`<span class="mpic">${pic1?`<img class="photo" src="${esc(pic1)}" alt="" loading="lazy">`:img(p[2])}</span>`;
 const open=`data-act="adOpen" data-id="${it.id}" aria-label="${esc(prodName(it))} বিস্তারিত দেখুন"`;
 return sellLayout==='grid'?`<article class="card mini">${heart(it.id)}<button ${open}>${picture}<b>${esc(prodName(it))}${nb(Number(it.createdAt))}</b><strong>${cost}</strong><small>${qty?qty+' · ':''}${place}</small></button>${phoneOk(phone)?`<a class="small link" href="tel:${phone}">ফোন করুন</a>`:''}</article>`
  :`<article class="card mrow"><button ${open}>${picture}<span><b>${esc(prodName(it))}${qty?' · '+qty:''}${nb(Number(it.createdAt))}</b><strong>${cost}</strong><small>${[it.location,it.district].filter(Boolean).map(esc).join(', ')}</small></span></button>${heart(it.id)}${phoneOk(phone)?`<a class="mcall" href="tel:${phone}" aria-label="ফোন করুন">${svg('phone')}</a>`:''}</article>`}
function adsHtml(l){if(sellLayout==='post'||!l.length)return l.map(adPost).join('');if(sellLayout==='card')return l.map(adCard).join('');
 const items=l.map(it=>sell.open===it.id?`<div class="wide">${adCard(it)}<button class="small" data-act="adOpen" data-id="">▴ ছোট করুন</button></div>`:miniAd(it)).join('');
 return sellLayout==='grid'?`<div class="mgrid">${items}</div>`:items}
function sellList(){if(sell.tab==='buy'&&typeof wtList==='function')return wtList();const saved=sell.tab==='saved',key=sell.tab==='buy'?'wanted':'market',q=sell.q.trim().toLowerCase();
 let all=NET[key].data;
 if(saved){const a=NET.market.data,w=NET.wanted.data;all=a&&w?[...a,...w].filter(i=>savedAds().includes(i.id)):null;
  // an ad that is gone (sold, expired, deleted) drops out of the saved list for good
  if(all&&NET.market.state!=='loading'&&NET.wanted.state!=='loading'){const live=new Set([...a,...w].map(i=>i.id)),keepIds=savedAds().filter(id=>live.has(id));if(keepIds.length!==savedAds().length){keep('fn_ad_saved',keepIds);const b=document.querySelector('[data-act=stab][data-id=saved]');if(b)b.textContent=savedLabel()}}}
 let shown=(all||[]).filter(i=>(sell.filter==='all'||i.product===sell.filter)&&(!sell.district||i.district===sell.district)&&(!q||`${i.location} ${i.sellerName} ${i.details}`.toLowerCase().includes(q)));
 const my=myDistrict(),cmp={new:(a,b)=>b.createdAt-a.createdAt,dist:(a,b)=>(b.district===my)-(a.district===my)||b.createdAt-a.createdAt,low:(a,b)=>(pos(a.price)?a.price:1e9)-(pos(b.price)?b.price:1e9)||b.createdAt-a.createdAt,qty:(a,b)=>b.quantity-a.quantity};
 shown=shown.slice().sort(cmp[sell.sort]||cmp.new);
 fill('#dyn',status(saved?'market':key,'বিজ্ঞাপন')+(adsHtml(shown)||(all&&NET[key].state!=='loading'?empty(saved?'market':'cart',all.length?'এই বাছাইয়ে কোনো বিজ্ঞাপন নেই।':saved?'কোনো বিজ্ঞাপন সেভ করা নেই। কার্ডের ❤ চাপলে এখানে জমবে।':sell.tab==='buy'?'এখনো কেউ কিনতে চান বলে জানাননি।':'এখনো কোনো বিজ্ঞাপন নেই। প্রথম বিজ্ঞাপনটি আপনি দিন।'):'')));pcLoad()}
PART.sell=sellList;
LOAD.sell=()=>{if(Object.keys(inMap()).length)inLoad();inTop();need('market');if(sell.tab==='buy'||sell.tab==='saved')need('wanted');if(!NET.site.data)need('site',{quiet:true})};
Object.assign(CHANGE,{sprod(el){sell.filter=el.value;sellList()},sdist(el){sell.district=el.value;sellList()},ssort(el){sell.sort=el.value;sellList()}});
Object.assign(INPUT,{sq(el){sell.q=el.value;sellList()}});

// ---------- post an ad ----------
let draft=null, openedAt=0, posting=false;
const pfOf=()=>{try{return JSON.parse(localStorage.getItem('fn_pf')||'null')||{}}catch(e){return{}}};
const blankDraft=(kind='sell')=>({kind,name:pfOf().name||'',phone:/^01[3-9]\d{8}$/.test(pfOf().ph||'')?pfOf().ph:'',product:'broiler',customName:'',quantity:'',unit:'kg',age:'',ageUnit:'day',price:'',district:myDistrict()||bdOnly(pfOf().dt)||'',location:'',details:'',photo:'',...store('fn_seller_profile',{})});
const opt=(l,sel)=>l.map(([v,t])=>`<option value="${v}" ${v===sel?'selected':''}>${t}</option>`).join('');
const dfield=(k,label,extra='')=>`<label for="p-${k}">${label}</label><input id="p-${k}" data-input="draft" data-k="${k}" value="${esc(draft[k]||'')}" ${extra}>`;
const dselect=(k,label,options)=>`<label for="p-${k}">${label}</label><select id="p-${k}" data-change="draft" data-k="${k}">${options}</select>`;
V.post=()=>{draft=draft||blankDraft();const buy=draft.kind==='buy';return head(buy?'কিনতে চাই':'বিজ্ঞাপন দিন','tag','sell')+`<main>
<div class="card">${dfield('name','আপনার নাম বা ফার্মের নাম *','maxlength="60" autocomplete="name"')}${dfield('phone','মোবাইল নম্বর * (ক্রেতারা এই নম্বরে ফোন করবেন)','type="tel" maxlength="20" placeholder="01XXXXXXXXX"')}
${dselect('product',buy?'কী কিনতে চান? *':'কী বিক্রি করবেন? *',opt(PRODUCTS.map(p=>[p[0],p[3]]),draft.product))}<div id="custom" ${draft.product==='other'?'':'hidden'}>${dfield('customName','পণ্যের নাম','maxlength="40" placeholder="যেমন: কবুতর, কোয়েল"')}</div>
<div class="grid2"><div>${dfield('quantity','পরিমাণ *','inputmode="decimal"')}</div><div>${dselect('unit','একক *',opt(Object.entries(UNITS).map(([k,u])=>[k,u[0]]),draft.unit))}</div></div>
<div class="grid2"><div>${dfield('age','বয়স (ইচ্ছা হলে)','inputmode="numeric"')}</div><div>${dselect('ageUnit','বয়সের একক',opt(Object.entries(AGE),draft.ageUnit))}</div></div>
${dfield('price',buy?'কত দামে কিনবেন ৳ (ফাঁকা = আলোচনা সাপেক্ষে)':'প্রতি এককের দাম ৳ (ফাঁকা = আলোচনা সাপেক্ষে)','inputmode="decimal"')}
${dselect('district','জেলা *',districtOptions(draft.district,'জেলা বেছে নিন'))}${dfield('location','এলাকা বা ঠিকানা *','maxlength="80" placeholder="যেমন: কালিয়াকৈর বাজার"')}
<label for="p-details">অন্যান্য তথ্য (ইচ্ছা হলে)</label><textarea id="p-details" class="plain" data-input="draft" data-k="details" maxlength="300" placeholder="যেমন: ওজন ১.৮ কেজির মতো">${esc(draft.details)}</textarea>
${buy?'':`<input id="pphoto" class="phin" type="file" accept="image/*" data-change="photo"><label class="photobtn" for="pphoto">${svg('camera')} ছবি তুলুন বা বাছুন *</label><div id="preview">${previewHtml()}</div>`}${hp}</div>
<div class="testbar">আপনার <b>নাম ও ফোন নম্বর সবাই দেখতে পাবে</b>। জমা দিলেই বিজ্ঞাপন চালু হবে, ৩০ দিন থাকবে।</div>
<div id="err" class="card warn" hidden role="alert"></div><button class="btn gold" data-act="postAd" id="go">বিজ্ঞাপন জমা দিন</button></main>`};
const previewHtml=()=>draft?.photo?`<div class="preview"><img src="${esc(draft.photo)}" alt="বাছাই করা ছবি"><button class="small" data-act="dropPhoto">ছবি সরান</button></div>`:'';
LOAD.post=()=>{openedAt=Date.now()};
// phone photos are several MB: shrink them here so the upload is small (same limits as the website)
function shrink(file,side,q){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),m=new Image();m.onload=()=>{const k=Math.min(1,side/Math.max(m.width,m.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(m.width*k));c.height=Math.max(1,Math.round(m.height*k));const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(m,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};m.onerror=()=>{URL.revokeObjectURL(u);no(new Error('image'))};m.src=u})}
Object.assign(CHANGE,{
 draft(el){draft[el.dataset.k]=el.value;if(el.dataset.k==='product'){if(el.value==='doc'&&draft.kind!=='buy'){draft.product='broiler';return A.chNew()}$('#custom').hidden=el.value!=='other'}},
 async photo(el){const f=el.files&&el.files[0];el.value='';if(!f||!draft)return;
  try{let u=await shrink(f,1000,.75);if(u.length>540000)u=await shrink(f,800,.6);if(u.length>540000)return toast('ছবিটি অনেক বড়, অন্য ছবি দিন');draft.photo=u;fill('#preview',previewHtml())}catch(e){toast('ছবিটি পড়া যায়নি, অন্য ছবি দিন')}}
});
Object.assign(INPUT,{draft(el){if(draft)draft[el.dataset.k]=el.value}});
async function postAd(){
 if(posting)return;const d=draft;
 if(d.name.trim().length<2)throw 'আপনার নাম বা ফার্মের নাম দিন';
 const phone=en(d.phone||'').replace(/[\s-]/g,'').replace(/^\+?88/,'');if(!/^01[3-9]\d{8}$/.test(phone))throw 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)';
 const quantity=Number(en(d.quantity));if(!(quantity>=1))throw 'পরিমাণ লিখুন';
 const age=en(d.age),amount=en(d.price);if((age&&!(Number(age)>=0))||(amount&&!(Number(amount)>=0)))throw 'বয়স ও দামে শুধু সংখ্যা লিখুন';
 if(!d.district)throw 'জেলা বেছে নিন';if(d.location.trim().length<2)throw 'এলাকা বা ঠিকানা লিখুন';
 if(d.kind!=='buy'&&!d.photo)throw 'ছবি দিন — ছবি ছাড়া বিজ্ঞাপন জমা হবে না';
 const body={action:'post',kind:d.kind==='buy'?'buy':'sell',name:d.name.trim(),phone,product:d.product,customName:d.customName,quantity,unit:d.unit,age,ageUnit:d.ageUnit,price:amount,district:d.district,location:d.location.trim(),details:d.details,images:d.photo?[d.photo]:[],dev:chatDev(),website:$('#hp').value,formMs:Date.now()-openedAt,...(()=>{const f=pfOf();return /^g-[a-f0-9]{32}$/.test(f.id||'')&&f.auth?{gid:f.id,gauth:f.auth}:{}})()};
 posting=true;const btn=$('#go');btn.disabled=true;btn.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
 const r=await postJSON('/api/market',body,60000);
 posting=false;
 if(r.ok){let saved=true;if(r.id&&r.editKey)saved=keep('fn_my_ads',[{id:r.id,key:r.editKey},...myAds()].slice(0,20));
  keep('fn_seller_profile',{name:body.name,phone});draft=null;need('market',{fresh:true});if(body.kind==='buy'){sell.tab='buy';need('wanted',{fresh:true})}
  if(view==='post')goDone('myads');toast(saved?'বিজ্ঞাপন চালু হয়েছে':'বিজ্ঞাপন চালু হয়েছে, কিন্তু এই ফোনে চাবি রাখা যায়নি');return}
 const msg=r.error||'উত্তর পাওয়া যায়নি। বিজ্ঞাপন চলে গিয়ে থাকতে পারে, আবার পাঠানোর আগে বাজারের তালিকা দেখুন।';
 if(view==='post'&&btn.isConnected){btn.disabled=false;btn.textContent='বিজ্ঞাপন জমা দিন';showError(msg)}else toast(msg);
}

// ---------- my ads ----------
const mine={items:null,state:'idle'};
const ADSTATE={live:'চালু আছে',sold:'বিক্রি হয়ে গেছে',hidden:'অ্যাডমিন লুকিয়েছে',expired:'মেয়াদ শেষ'};
V.myads=()=>head('আমার বিজ্ঞাপন','cart','sell','এই ফোন থেকে দেওয়া')+`<main><div id="dyn" class="stack"></div><button class="btn gold" data-go="post">+ নতুন বিজ্ঞাপন</button></main>`;
async function loadMine(){
 const refs=myAds();if(!refs.length){mine.items=[];mine.state='ok';return redraw()}
 mine.state='loading';redraw();
 const r=await postJSON('/api/market',{action:'mine',refs},12000);
 if(!r.ok||!Array.isArray(r.items))mine.state='fail';else{mine.items=arr(r.items).filter(i=>okId(i.id)).map(adClean);mine.state='ok';
  const known=new Set(mine.items.map(i=>i.id)),asked=new Set(refs.map(x=>x.id));keep('fn_my_ads',myAds().filter(x=>!asked.has(x.id)||known.has(x.id)))}
 redraw();
}
LOAD.myads=loadMine;
PART.myads=()=>{const l=mine.items;
 fill('#dyn',(mine.state==='fail'?'<button class="rtdot" data-act="mineAgain" aria-label="আবার আনুন">↻ আবার আনুন</button>':'')
 +(l?l.map(it=>{const u=UNITS[it.unit]||UNITS.kg,act=(op,label)=>`<button class="small ${op==='delete'?'danger':''}" data-act="adOp" data-id="${it.id}" data-op="${op}">${label}</button>`;
  return `<div class="card"><div class="lrow">${img(prodOf(it)[2])}<span><b>${esc(prodName(it))}${it.ez?'':` · ${fmt(Number(it.quantity)||0)} ${u[0]}`}</b><small>${it.ez?esc(it.details.slice(0,60)):(pos(it.price)?'৳ '+fmt(Number(it.price))+' '+u[1]+(it.bs?' থেকে':''):'দর আলোচনা সাপেক্ষে')+' · '+esc(it.location)}</small><small><b>${ADSTATE[it.status]||ADSTATE.live}</b></small></span></div><div class="chips">${it.status!=='sold'&&it.status!=='hidden'?act('sold','বিক্রি হয়ে গেছে'):''}${it.status==='live'||it.status==='expired'?act('renew',it.cb?'আরও ৭ দিন':'আরও ৩০ দিন'):''}<button class="small" data-act="repost" data-id="${it.id}">আবার দিন</button>${act('delete','মুছুন')}</div>${it.status==='live'?pcBar(it.id):''}</div>`}).join('')||(mine.state==='ok'?'<div class="card">এই ফোন থেকে কোনো বিজ্ঞাপন দেওয়া হয়নি।</div>':''):''));pcLoad()};
let adBusy=false;
Object.assign(A,{
 stab(e){sell.tab=e.dataset.id;sell.open='';document.querySelectorAll('[data-act=stab]').forEach(b=>b.classList.toggle('on',b===e));if(sell.tab==='buy'||sell.tab==='saved')need('wanted');const nb=$('#newbtn');if(nb){nb.dataset.id=sell.tab==='buy'?'buy':'sell';nb.textContent=sell.tab==='buy'?'+ আমি কিনতে চাই':'+ আমি বিক্রি করতে চাই'}const rt=$('[data-act=retry]');if(rt)rt.dataset.key=sell.tab==='buy'?'wanted':'market';sellList()},
 newAd(e){draft=blankDraft(e.dataset.id==='buy'?'buy':'sell');go('post')},
 repost(e){const it=(mine.items||[]).find(x=>x.id===e.dataset.id);if(!it)return;if(it.cb)return A.chNew(null,it);
  draft={...blankDraft(it.kind==='buy'?'buy':'sell'),name:it.sellerName||'',phone:phoneOk(String(it.phone||''))?String(it.phone):'',product:it.product,customName:it.customName||'',quantity:String(it.quantity||''),unit:it.unit,age:it.age?String(it.age):'',ageUnit:it.ageUnit,price:it.price?String(it.price):'',district:it.district||'',location:it.location||'',details:it.details||'',photo:''};
  go('post');toast('আগের বিজ্ঞাপনের তথ্য ভরা হয়েছে')},
 async reportAd(e){const id=e.dataset.id;if(adBusy)return;adBusy=true;const r=await postJSON('/api/market',{action:'report',id,dev:(()=>{try{return localStorage.getItem('fn_app_uid')||''}catch(x){return''}})()});adBusy=false;
  if(!r.ok)return toast(r.error||'পাঠানো যায়নি');keep('fn_ad_reported',[id,...reported()].slice(0,100));toast('জানানোর জন্য ধন্যবাদ');redraw()},
 slayout(e){sellLayout=e.dataset.id;sell.open='';keep('fn_app_sell_layout2',sellLayout);document.querySelectorAll('[data-act=slayout]').forEach(b=>{const on=b===e;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});sellList()},
 adOpen(e){sell.open=e.dataset.id;sell.rate='';sellList()},
 sfilter(e){sell.filter=e.dataset.id;document.querySelectorAll('[data-act=sfilter]').forEach(b=>b.classList.toggle('on',b===e));sellList()},
 rateOpen(e){sell.rate=e.dataset.id;sellList()},
 async rateAd(e){if(adBusy)return;adBusy=true;const id=e.dataset.id,n=Number(e.dataset.n),r=await postJSON('/api/market',{action:'rate',id,stars:n});adBusy=false;sell.rate='';
  if(r.ok||r.status===409){keep('fn_rated_listings',{...store('fn_rated_listings',{}),[id]:n});if(r.ok){const it=(NET.market.data||[]).find(x=>x.id===id);if(it)(NET.market.data||[]).forEach(x=>{if(x.phone===it.phone)x.rating=r.rating})}toast(r.ok?'ধন্যবাদ, রেটিং যোগ হয়েছে':r.error)}else toast(r.error||'রেটিং দেওয়া যায়নি');
  if(view==='sell')sellList()},
 shareAd(e){const it=[...(NET.market.data||[]),...(NET.wanted.data||[])].find(x=>x.id===e.dataset.id);if(!it)return;const u=UNITS[it.unit]||UNITS.kg;
  shareText(`${prodName(it)} ${it.kind==='buy'?'কিনতে চাই':'বিক্রি হবে'}: ${it.ez?it.details:`${fmt(Number(it.quantity)||0)} ${u[0]}, `}${it.ez?'':pos(it.price)?'৳'+fmt(Number(it.price))+' '+u[1]+(it.bs?' থেকে':''):'দর আলোচনা সাপেক্ষে'}\n📍 ${it.location||it.district}\n📞 ${it.sellerName}: ${it.phone}\n\nআরও বিজ্ঞাপন: https://fosholnexa.com/?tab=market`)},
 openPic(e){const s=e.closest('.chpics');picSet=s?[...s.querySelectorAll('[data-src]')].map(x=>x.dataset.src):[];pic=e.dataset.src;paintPic()},
 closePic(){pic='';paintPic()},
 postAd,
 dropPhoto(){draft.photo='';fill('#preview','')},
 mineAgain:loadMine,
 async adOp(e){if(adBusy)return;const {id,op}=e.dataset,key=op+':'+id;
  if(op!=='renew'&&confirmKey!==key){askYesNo(key,{title:op==='delete'?'বিজ্ঞাপন মুছবেন?':'নিশ্চিত করুন',text:op==='delete'?'মুছলে বিজ্ঞাপনটি আর ফিরে পাবেন না।':'কাজটি করা হবে।',yes:op==='delete'?'হ্যাঁ, মুছুন':'হ্যাঁ, করুন',danger:op==='delete'?1:0},()=>A.adOp(e));return}confirmKey=null;
  const ref=myAds().find(x=>x.id===id);if(!ref)return toast('এই ফোনে বিজ্ঞাপনটির চাবি নেই');
  adBusy=true;const r=await postJSON('/api/market',{action:'update',id,key:ref.key,op});adBusy=false;
  if(!r.ok)return toast(r.error||'করা যায়নি, ইন্টারনেট দেখুন');
  if(op==='delete')keep('fn_my_ads',myAds().filter(x=>x.id!==id));toast('হয়েছে');need('market',{fresh:true});loadMine()}
});
let pic='',picSet=[];
const picLayer=document.createElement('div');document.body.appendChild(picLayer);
function paintPic(){picLayer.innerHTML=pic?`<div class="viewer" role="dialog" aria-modal="true" aria-label="ছবি"><div class="vbar"><button class="vclose" data-act="closePic" aria-label="বন্ধ করুন">${IC_X}</button></div>${picSet.length>1&&picSet.includes(pic)?`<div class="vbody vmany">${picSet.map(x=>`<img src="${esc(x)}" alt="">`).join('')}</div>`:`<div class="vbody"><img src="${esc(pic)}" alt=""></div>`}</div>`:'';{const m=picLayer.querySelector('.vmany');if(m)m.scrollLeft=picSet.indexOf(pic)*m.clientWidth}document.body.style.overflow=pic?'hidden':''}

// ---------- sell a batch: the ad form filled from the batch (count, weight, age) ----------
const BATCH_PRODUCT={'ব্রয়লার':'broiler','কালার বার্ড':'color','সোনালী':'sonali','কক':'sonali','লেয়ার':'layer_hen','হাঁস':'duck'};
Object.assign(A,{sellBatch(){
 const b=batch();if(!b)return;const a=analyse(b),live=a.s.live;
 if(!(live>0))return toast('এই ব্যাচে জীবিত পাখি নেই');
 const product=BATCH_PRODUCT[b.bird]||'other',meat=['broiler','color','sonali'].includes(product),kg=a.liveKg>0?Math.round(a.liveKg):0,avg=live>0&&a.liveKg>0?a.liveKg/live:0;
 const d={...blankDraft('sell'),product,customName:product==='other'?b.bird+' মুরগি':'',age:String(a.s.age),ageUnit:'day'};
 if(meat&&kg>0){d.unit='kg';d.quantity=String(kg);d.details=`মোট ${bn(live)}টি পাখি, গড় ওজন ${fmt(Math.round(avg*100)/100)} কেজি`}
 else{d.unit='pcs';d.quantity=String(live);d.details=meat?`মোট ${bn(live)}টি পাখি`:''}
 draft=d;go('post');toast('ব্যাচের তথ্য ভরা হয়েছে, দাম ও এলাকা দিন')}});

Object.assign(A,{saveAd(e){const id=e.dataset.id,l=savedAds(),on=!l.includes(id);
 keep('fn_ad_saved',on?[id,...l].slice(0,60):l.filter(x=>x!==id));
 document.querySelectorAll('[data-act=saveAd]').forEach(b=>{if(b.dataset.id===id){b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)}});
 const t=document.querySelector('[data-act=stab][data-id=saved]');if(t)t.textContent=savedLabel();
 toast(on?'সেভ হয়েছে':'সেভ থেকে সরানো হয়েছে');if(sell.tab==='saved')sellList()}});

// Home: the three newest ads (reads the same CDN-cached list the sell screen uses; no new request type, no writes)
function homeAds(){const l=(NET.market.data||[]).filter(x=>x.product!=='doc').sort((a,b)=>(Number(b.createdAt)||0)-(Number(a.createdAt)||0)).slice(0,3);if(!l.length)return '';
 return `<div class="card"><div class="lrow cardhead"><span><b>সাম্প্রতিক বিজ্ঞাপন</b></span><button class="see" data-go="sell">সব দেখুন ›</button></div>${l.map(it=>{const u=UNITS[it.unit]||UNITS.kg,p=prodOf(it);
  return `<button class="rrow" data-go="sell">${img(p[2])}<span>${esc(prodName(it))}${it.ez?'':` · ${fmt(Number(it.quantity)||0)} ${u[0]}`}</span><small>${esc(it.district||it.location||'')}</small><b class="price">${it.ez?'':pos(it.price)?'৳ '+fmt(Number(it.price)):'আলোচনা'}</b></button>`}).join('')}</div>`}
{const l0=LOAD.home;LOAD.home=()=>{l0&&l0();need('market',{quiet:true})}}
{const p0=PART.home;PART.home=()=>{p0&&p0();fill('#homeAds',homeAds())}}
