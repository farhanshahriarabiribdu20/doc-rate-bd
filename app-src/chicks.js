// ---------- বাচ্চা বিক্রি (owner, 29 Dec 2026: chick sales must be in focus so that dealers and paikars stay active) ----------
// The same ads as the marketplace (api/market.js, product `doc`), with breed `cb`, company `cc`, ready day `cd`. One post shows on Home (one card with the order form's breeds), here, in খামারি পোস্ট and in
// কেনা-বেচা. No list of its own and no new request: everything is read from NET.market. Comments = piccom.js with the ad's id (ml-…).
const CHB=[['broiler','ব্রয়লার','chick_broiler'],['color','কালার বার্ড','chick_color'],['sonali','সোনালী','chick_sonali'],['layer','লেয়ার','chick_layer'],['cock','কক','chick_cock'],['fayoumi','ফাওমি','chick'],['desi','দেশি','chick'],['duck','হাঁস','duck'],['quail','কোয়েল','quail'],['other','অন্যান্য','chick']];
const chB=it=>CHB.find(b=>b[0]===it.cb)||CHB[9],chOne=b=>(CHB.find(x=>x[0]===b)||CHB[9]),chList=l=>l.slice(0,3).map(b=>chOne(b)[1]).join(', ')+(l.length>3?` ও আরও ${bn(l.length-3)} জাতের`:'')+' বাচ্চা',chName=it=>it.ez?it.tg.length?chList(it.tg):'বাচ্চা':it.bs?chList(it.bs.map(x=>x.b)):it.cb&&it.cb!=='other'?chB(it)[1]+' বাচ্চা':'বাচ্চা (DOC)';
// one post, several breeds (owner, 29 Dec 2026): `bs` [{b,q,p,c}], each with its own pieces, price and company
const chHas=(it,b)=>it.ez?it.tg.length?it.tg.includes(b):b==='other':it.bs?it.bs.some(x=>x.b===b):(it.cb||'other')===b;
function chLines(it){return it.bs?`<div class="chlines">${it.bs.map(x=>`<div>${img(chOne(x.b)[2])}<span><b>${chOne(x.b)[1]}</b><small>${[x.c&&!it.cc?esc(x.c):'',fmt(x.q)+' পিস'].filter(Boolean).join(' · ')}</small></span><strong>${x.p?'৳ '+fmt(x.p):'আলোচনা'}</strong></div>`).join('')}</div>`:''}
// one picture = as before; several = a strip to swipe
function chPics(l,cls){const one=(p,i)=>`<button class="${cls}" data-act="openPic" data-src="${esc(p)}" aria-label="ছবি বড় করে দেখুন"><img src="${esc(p)}" alt="" loading="lazy">${l.length>1?`<i>${bn(i+1)}/${bn(l.length)}</i>`:''}</button>`;return !l.length?'':l.length===1?one(l[0]):`<div class="chpics">${l.map(one).join('')}</div>`}
const CHF={b:'all',d:'',lim:20};
const chAds=()=>(NET.market.data||[]).filter(x=>x.product==='doc').sort((a,b)=>b.createdAt-a.createdAt);
const chWhen=d=>!d?'':d<=today()?'এখনই পাওয়া যাবে':longDay(d).replace(/ [০-৯]{4}$/,'')+' পাওয়া যাবে';
const chPrice=it=>it.price?`৳ ${fmt(it.price)} <small>প্রতি পিস</small>`:'দর আলোচনা সাপেক্ষে';
const chMsg=it=>`আসসালামু আলাইকুম, ফসল নেক্সা অ্যাপে আপনার ${chName(it)} বিক্রির পোস্ট দেখলাম। বিস্তারিত জানতে চাই।`;
function chCard(it){const ph=phoneOk(it.phone)?it.phone:'',own=myAds().some(x=>x.id===it.id);
 return `<article class="card wtp chpost"><div class="cmh">${cmAv(it.sellerName||'?','',it)}<div class="cmwho"><div class="cmnm"><b class="nm">${esc(it.sellerName)}</b>${it.verified?'<em class="cmtag">✔ যাচাইকৃত</em>':''}${it.gv?'<em class="cmtag">✓ Google</em>':''}</div><small>${cmAgo(it.createdAt)} • ${[it.location,it.district].filter(Boolean).map(esc).join(', ')}</small></div></div>
 ${it.ez?`<div class="chbox"><div><span class="chtag">বাচ্চা বিক্রি</span> ${nb(it.createdAt)}</div><p class="cmtx chtxt">${cmText(it.details)}</p>${it.tg.length?`<div class="chinf">${it.tg.map(b=>`<span>${chOne(b)[1]}</span>`).join('')}</div>`:''}</div>`:`<div class="chbox"><span class="chtag">বাচ্চা বিক্রি</span><div class="chtop">${img(it.bs?'chick':chB(it)[2])}<div><b>${chName(it)}${nb(it.createdAt)}</b>${it.cc?`<small>${esc(it.cc)}</small>`:''}</div>${it.bs?'':`<strong>${chPrice(it)}</strong>`}</div>${chLines(it)}<div class="chinf"><span>${it.bs?'মোট ':''}${fmt(it.quantity)} ${(UNITS[it.unit]||UNITS.pcs)[0]}</span>${it.cd?`<span>${chWhen(it.cd)}</span>`:''}</div>${it.details?`<p class="cmtx">${cmText(it.details)}</p>`:''}</div>`}
 ${chPics(it.imgs,'chpic')}
 ${own?`<button class="btn line" data-act="adOp" data-op="sold" data-id="${it.id}">বিক্রি হয়ে গেছে</button>`:ph?`<div class="chact"><a class="btn gold" href="tel:${ph}">${svg('phone')} ফোন করুন</a><a class="btn line" href="https://wa.me/88${ph}?text=${encodeURIComponent(chMsg(it))}" target="_blank" rel="noopener">WhatsApp</a></div><p class="chsafe">বাচ্চা না দেখে অগ্রিম টাকা দেবেন না</p>`:''}
 <div class="chft">${pcBar(it.id)}<button class="chsh" data-act="chShare" data-id="${it.id}" >${CMI.share}<span>শেয়ার</span></button></div>${own||reported().includes(it.id)?'':`<button class="see" data-act="reportAd" data-id="${it.id}">সমস্যা আছে? জানান</button>`}</article>`}
const chNone=t=>empty('chick',t,'<button class="btn gold" data-act="chNew">বাচ্চা কেনা এবং বেচার পোস্ট দিন</button>');
// Home: ONE card with three tabs: chick order (order.js), medicine packages (medshop.js, owner, 2 Jan 2027; only when there is something to show) and buy / sell
let HCT='',hct=()=>HCT==='m'&&!medAny()?'o':HCT||(medAny()?'m':'o'); // '' = nothing tapped yet: medicine opens first when there is some (owner, 2 Jan 2027)
// buy / sell tab = every kind of ad, newest first (owner, 2 Jan 2027: not only chicks): sale ads (NET.market) and "কিনতে চাই" posts (NET.fwt, read when the tab is opened)
const trList=()=>[...(NET.market.data||[]).map(it=>({it,t:Number(it.createdAt)||0})),...(NET.fwt.data||[]).map(it=>({it,t:it.t,w:1}))].sort((a,b)=>b.t-a.t).slice(0,5);
const trRow=({it,t,w})=>{const ch=!w&&it.product==='doc',ez=!w&&it.ez,u=(UNITS[it.unit||it.u]||UNITS.kg)[0],q=Number(it.quantity||it.q)||0;
 return `<button class="chrow" ${w?'data-act="trWant"':`data-go="one" data-arg="a:${esc(it.id)}"`}>${!w&&it.imgs&&it.imgs[0]?`<img class="ph" src="${esc(it.imgs[0])}" alt="" loading="lazy">`:img(ch?chB(it)[2]:prodOf(it)[2])}<span><b>${ch?chName(it):esc(prodName(it))}${nb(t)}</b><small>${w?'<em class="trbuy">কিনতে চাই</em> ':''}${(ez?[it.district,it.details]:[ch?it.cc:'',q?fmt(q)+' '+u:'',it.district||it.d]).filter(Boolean).map(esc).join(' · ')}</small></span>${w||ez?'':`<strong>${pos(it.price)?'৳'+fmt(Number(it.price))+(it.bs?'<small>থেকে</small>':''):'আলোচনা'}</strong>`}</button>`};
const trPosts=()=>{const l=trList().slice(0,3);return `${l.map(trRow).join('')}${l.length?'':status('market','পোস্ট')}<div class="grid2 trbtns"><button class="btn gold" data-act="newAd" data-id="sell">+ বিক্রি করব</button><button class="btn line" data-act="newAd" data-id="buy">+ কিনব</button></div>`};
// painted only when it changed: the medicine strips keep their place while the lists refresh
const chFill=()=>{const e=$('#homeChick'),h=chHome();if(e&&e._h!==h){e.innerHTML=h;e._h=h}};
const chHome=()=>{const H=hct();return `<div class="card chhome"><div class="lrow cardhead"><span><b>${img('market')}ফসল নেক্সা বাজার</b></span>${H==='o'?'<button class="see" data-act="orMine">আমার অর্ডার ›</button>':H==='m'?'<button class="see" data-act="medMine">আমার অর্ডার ›</button>':'<button class="see" data-go="sell">সব দেখুন ›</button>'}</div>${H==='o'?orSum():''}<div class="chmode${medAny()?' m3':''}" role="group" aria-label="কী দরকার">${[...(medAny()?[['m','মেডিসিন','']]:[]),['o','বাচ্চা অর্ডার',''],['s','কেনা-বেচা',nb((trList()[0]||{}).t)]].map(x=>`<button class="${H===x[0]?'on':''}" data-act="chTab" data-id="${x[0]}" aria-pressed="${H===x[0]}">${x[1]}${x[2]}</button>`).join('')}</div>${H==='o'?orHome():H==='m'?medHome():trPosts()}</div>`};
A.trWant=()=>{sell.tab='buy';go('sell')};
A.chTab=e=>{HCT=e.dataset.id;if(HCT==='s')need('fwt',{quiet:true});chFill()};
{const p0=PART.home;PART.home=()=>{p0();if(!['hob','hmedb'].includes((document.activeElement||{}).id))chFill()}} // not while the breed list is open, a repaint would close it

V.chicks=()=>head('বাচ্চা বিক্রি','chick','home')+`<main><button class="btn gold addbtn" data-act="chNew">+ বাচ্চা কেনা এবং বেচার পোস্ট দিন</button>
<div class="grid2"><select data-change="chb" aria-label="কোন বাচ্চা"><option value="all">সব বাচ্চা</option>${CHB.map(b=>`<option value="${b[0]}" ${CHF.b===b[0]?'selected':''}>${b[1]}</option>`).join('')}</select><select data-change="chd" aria-label="জেলা">${districtOptions(CHF.d,'সব জেলা')}</select></div><div id="dyn" class="stack"></div><button class="btn line" data-go="myads">আমার পোস্ট</button></main>`;
PART.chicks=()=>{const all=chAds(),l=all.filter(x=>(CHF.b==='all'||chHas(x,CHF.b))&&(!CHF.d||x.district===CHF.d));
 fill('#dyn',l.length?l.slice(0,CHF.lim).map(chCard).join('')+(l.length>CHF.lim?`<button class="btn line" data-act="chMore">আরও দেখুন (${bn(l.length-CHF.lim)}টি)</button>`:''):status('market','পোস্ট')||(NET.market.data?chNone(all.length?'এই বাছাইয়ে কোনো পোস্ট নেই':'এখনো কোনো বাচ্চার পোস্ট নেই'):''));if(l.length)pcLoad()};
LOAD.chicks=()=>{CHF.lim=20;need('market')};
WATCH.chicks=()=>['market'];EVERY.market=120000;
Object.assign(CHANGE,{chb(el){CHF.b=el.value;CHF.lim=20;PART.chicks()},chd(el){CHF.d=el.value;CHF.lim=20;PART.chicks()}});

// ---------- the form ----------
let CD=null,CDat=0;
const chf=(k,l,x='')=>`<label for="c-${k}">${l}</label><input id="c-${k}" data-input="chf" data-k="${k}" value="${esc(CD[k]||'')}" ${x}>`;
// two ways to post: the easy one (text + pictures, owner 29 Dec 2026) opens first, the detailed one asks pieces and price per breed; text and pictures are shared
// the button says "buy and sell" (owner, 30 Dec 2026): buying = the "কিনতে চাই" form (wanted.js) with chicks chosen
const chSide=b=>`<div class="chmode" role="group" aria-label="বেচা না কেনা">${[[0,'বাচ্চা বেচব'],[1,'বাচ্চা কিনব']].map(x=>`<button class="${b===x[0]?'on':''}" data-act="chSide" data-id="${x[0]}" aria-pressed="${b===x[0]}">${x[1]}</button>`).join('')}</div>`;
const chTabs=()=>`<div class="chmode" role="group" aria-label="পোস্টের ধরন">${[[1,'সহজ পোস্ট'],[0,'বিস্তারিত পোস্ট']].map(x=>`<button class="${CD.ez===x[0]?'on':''}" data-act="chMode" data-id="${x[0]}" aria-pressed="${CD.ez===x[0]}">${x[1]}</button>`).join('')}</div>`;
// breeds named in the text (whole words, Bengali or English; কক্সবাজার is not a কক); a tap on a chip wins over it
const CHW=[['broiler',/^(ব্রয়লা?র|ব্রয়লা|broiler)/],['color',/^(কালার|colou?r)/],['sonali',/^(সোনাল[িী]|sonali)/],['layer',/^(লেয়ার|layer)/],['cock',/^(কক(ের|টা|গুলো|গুলা)?|cock)$/],['fayoumi',/^(ফাও?উ?মি|ফায়ুমি|ফায়োমি|fa[yo]u?o?u?mi)/],['desi',/^(দেশ[িী]|des[h]?i)/],['duck',/^(হাঁস|হাস(ের)?$|duck)/],['quail',/^(কোয়েল|quail)/]].map(x=>[x[0],new RegExp(x[1].source.normalize('NFC'))]);
const chFind=t=>{const w=String(t||'').normalize('NFC').toLowerCase().split(/[^\p{L}\p{M}]+/u);return CHW.filter(x=>w.some(y=>x[1].test(y))).map(x=>x[0])};
const chTg=()=>{const f=chFind(CD.details);return CHB.map(b=>b[0]).filter(b=>b!=='other'&&(CD.tm[b]===undefined?f.includes(b):CD.tm[b]))};
const chChips=()=>{const t=chTg();return CHB.slice(0,9).map(b=>`<button class="${t.includes(b[0])?'on':''}" data-act="chTap" data-id="${b[0]}" aria-pressed="${t.includes(b[0])}">${b[1]}</button>`).join('')};
const chPhoneOk=()=>{const p=en(CD.phone).replace(/[\s-]/g,'').replace(/^\+?88/,'');return /^01[3-9]\d{8}$/.test(p)?p:''};
const chWho=()=>CD.wo||!chPhoneOk()||!CD.district?`<div class="grid2"><div>${chf('phone','মোবাইল নম্বর *','type="tel" maxlength="20" placeholder="01XXXXXXXXX"')}</div><div><label for="c-district">জেলা *</label><select id="c-district" data-change="chf" data-k="district">${districtOptions(CD.district,'জেলা বেছে নিন')}</select></div></div>`:`<div class="chwho"><span>${svg('phone')} ${esc(CD.phone)} · ${esc(CD.district)}</span><button class="see" data-act="chWhoOpen">বদলান</button></div>`;
const chPhoto=()=>`<input id="chphoto" class="phin" type="file" accept="image/*" multiple data-change="chphoto"><label class="photobtn" for="chphoto">${svg('camera')} <span id="chphl">${chPhl()}</span></label><div id="chprev">${chPrev()}</div>`;
const chEasy=()=>`<div class="card"><textarea id="c-details" class="plain cheasy" data-input="chez" maxlength="500" aria-label="কী বিক্রি করবেন" placeholder="যেমন: কাজী ব্রয়লার ২০০০ পিস আছে, ৩৮ টাকা, আজই নিতে পারবেন">${esc(CD.details)}</textarea>${chPhoto()}<label>কোন বাচ্চা?</label><div class="chtgs" id="chtgs">${chChips()}</div>${chWho()}${hp}</div>`;
V.chpost=()=>{if(!CD)CD=chBlank();
 return head('বাচ্চার পোস্ট','chick','chicks')+`<main>${chSide(0)}${chTabs()}${CD.ez?chEasy():`<div class="card"><label style="margin:0">কোন কোন বাচ্চা? *</label><div class="chsel">${CHB.map(b=>`<button class="${chRow(b[0])?'on':''}" data-act="chPick" data-id="${b[0]}" aria-pressed="${!!chRow(b[0])}">${img(b[2])}<b>${b[1]}</b></button>`).join('')}</div>
 <div id="chrows">${chRows()}</div>
 <div class="grid2"><div><label for="c-cd">কবে পাওয়া যাবে?</label><input id="c-cd" type="date" data-change="chf" data-k="cd" min="${today()}" value="${esc(CD.cd)}"></div><div><label for="c-district">জেলা *</label><select id="c-district" data-change="chf" data-k="district">${districtOptions(CD.district,'জেলা বেছে নিন')}</select></div></div>
 ${chf('location','এলাকা বা দোকানের ঠিকানা *','maxlength="80" placeholder="যেমন: কালিয়াকৈর বাজার"')}${chf('phone','মোবাইল নম্বর *','type="tel" maxlength="20" placeholder="01XXXXXXXXX"')}
 <label for="c-details">আর কিছু বলার থাকলে</label><textarea id="c-details" class="plain" data-input="chf" data-k="details" maxlength="500">${esc(CD.details)}</textarea>
 ${chPhoto()}${hp}</div>`}
 <div id="err" class="card warn" hidden role="alert"></div><button class="btn gold" data-act="chSend" id="go">পোস্ট করুন</button></main>`};
const CHMAX=5,chRow=b=>CD.rows.find(r=>r.b===b&&!r.off);
const chRows=()=>CD.rows.filter(r=>!r.off).map(r=>{const b=chOne(r.b),f=(k,l,x)=>`<label for="c-${k}-${r.b}">${l}</label><input id="c-${k}-${r.b}" data-input="chrow" data-b="${r.b}" data-k="${k}" value="${esc(r[k])}" ${x}>`;
 return `<div class="chline"><b>${img(b[2])}${b[1]}</b><div class="grid2"><div>${f('q','কত পিস? *','inputmode="numeric" maxlength="9"')}</div><div>${f('p','প্রতি পিস দাম ৳','inputmode="decimal" maxlength="7" placeholder="ফাঁকা = আলোচনা"')}</div></div>${f('c','কোম্পানি বা হ্যাচারি','maxlength="30" placeholder="যেমন: কোম্পানির নাম"')}</div>`}).join('');
const chPhl=()=>!CD.photos.length?'ছবি তুলুন বা বাছুন *':CD.photos.length<CHMAX?`আরও ছবি দিন (${bn(CD.photos.length)}/${bn(CHMAX)})`:`${bn(CHMAX)}টি ছবি হয়েছে`;
const chPrev=()=>CD&&CD.photos.length?`<div class="chthumbs">${CD.photos.map((u,i)=>`<div><img src="${esc(u)}" alt="ছবি ${bn(i+1)}"><button data-act="chDrop" data-i="${i}" aria-label="ছবি ${bn(i+1)} সরান">${IC_X}</button></div>`).join('')}</div>`:'';
const chPhPaint=()=>{fill('#chprev',chPrev());fill('#chphl',chPhl())};
// small enough that five pictures still go up on a weak network
async function chShrink(f){let u='';for(const [s,q] of [[1000,.75],[900,.65],[760,.6],[640,.5]]){u=await shrink(f,s,q);if(u.length<=240000)break}return u}
const chBlank=()=>{const p=pfOf(),o=store('fn_seller_profile',{});return {ez:1,tm:{},rows:[],co:p.type==='dealer'||p.type==='company'?p.cn||'':'',cd:today(),district:bdOnly(p.dt)||myDistrict()||'',location:o.loc||'',phone:/^01[3-9]\d{8}$/.test(p.ph||'')?p.ph:o.phone||'',details:'',photos:[]}};
LOAD.chpost=()=>{CDat=Date.now()};
Object.assign(INPUT,{chez(el){if(CD){CD.details=el.value;fill('#chtgs',chChips())}},chf(el){if(CD)CD[el.dataset.k]=el.value},chrow(el){const r=CD&&chRow(el.dataset.b);if(r)r[el.dataset.k]=el.value}});
Object.assign(CHANGE,{chf(el){if(CD)CD[el.dataset.k]=el.value},async chphoto(el){const l=[...(el.files||[])],d=CD;el.value='';if(!l.length||!d)return;let bad=0;
 if(d.photos.length+l.length>CHMAX)toast(`সর্বোচ্চ ${bn(CHMAX)}টি ছবি দেওয়া যায়`);
 for(const f of l){if(d.photos.length>=CHMAX)break;try{const u=await chShrink(f);if(d.photos.length<CHMAX)d.photos.push(u);if(CD===d&&view==='chpost')chPhPaint()}catch(e){bad++}}if(bad)toast('ছবিটি পড়া যায়নি, অন্য ছবি দিন')}});
Object.assign(A,{
 chNew(e,it){if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন'),A.pfOpen();
  if(it)CD={...chBlank(),ez:it.ez?1:0,tm:it.ez?Object.fromEntries([...chFind(it.details),...it.tg].map(b=>[b,it.tg.includes(b)])):{},rows:it.ez?[]:(it.bs||[{b:it.cb,q:it.quantity,p:it.price,c:it.cc}]).map(x=>({b:x.b,q:String(x.q||''),p:x.p?String(x.p):'',c:x.c||''})),district:it.district,location:it.location,phone:it.phone,details:it.details};
  go('chpost')},
 chPick(e){const b=e.dataset.id,r=CD.rows.find(x=>x.b===b);if(!r)CD.rows.push({b,q:'',p:'',c:CD.co});else if(r.off){CD.rows=[...CD.rows.filter(x=>x!==r),{...r,off:0}]}else r.off=1;const on=!!chRow(b);e.classList.toggle('on',on);e.setAttribute('aria-pressed',on);fill('#chrows',chRows())}, // a breed taken off keeps what was typed
 chSide(e){const b=Number(e.dataset.id);if(b===(view==='wpost'?1:0))return;if(!b)return goDone('chpost');if(!WD||!WD.ch)WD={...wtBlank(),product:'doc',unit:'pcs',ch:1};goDone('wpost')}, // goDone: the two sides are one step for the back button
 chMode(e){const z=Number(e.dataset.id);if(CD.ez===z)return;if(!z&&!CD.rows.length)CD.rows=chTg().map(b=>({b,q:'',p:'',c:CD.co}));CD.ez=z;render()},
 chTap(e){const b=e.dataset.id;CD.tm[b]=!chTg().includes(b);fill('#chtgs',chChips())},chWhoOpen(){CD.wo=1;render()},
 chDrop(e){CD.photos.splice(Number(e.dataset.i),1);chPhPaint()},chMore(){CHF.lim+=20;PART.chicks()},
 chShare(e){const it=chAds().find(x=>x.id===e.dataset.id);if(!it)return;if(it.ez)return fnShareText(`🐥 বাচ্চা বিক্রি হবে\n${it.details}\n📍 ${[it.location,it.district].filter(Boolean).join(', ')}\n📞 ${it.sellerName}: ${it.phone}\n\nআরও বাচ্চার খবর ফসল নেক্সা অ্যাপে:\n${PLAYLINK}`);fnShareText(`🐥 ${chName(it)} বিক্রি হবে${it.cc?' ('+it.cc+')':''}\n${it.bs?it.bs.map(x=>`• ${chOne(x.b)[1]}${x.c&&!it.cc?' ('+x.c+')':''}: ${fmt(x.q)} পিস, ${x.p?'৳'+fmt(x.p):'দর আলোচনা'}`).join('\n'):`${fmt(it.quantity)} পিস, ${it.price?'৳'+fmt(it.price)+' প্রতি পিস':'দর আলোচনা সাপেক্ষে'}`}${it.cd?'\n🗓 '+chWhen(it.cd):''}\n📍 ${[it.location,it.district].filter(Boolean).join(', ')}\n📞 ${it.sellerName}: ${it.phone}\n\nআরও বাচ্চার খবর ফসল নেক্সা অ্যাপে:\n${PLAYLINK}`)},
 async chSend(){if(posting)return;const d=CD,a=dmAuth();if(!a)throw 'আগে প্রোফাইলে লগইন করুন';
  let bs;if(d.ez){if(d.details.trim().length<5)throw 'কী বাচ্চা, কত পিস, কত দাম তা লিখুন'}else{
  const rows=d.rows.filter(r=>!r.off);if(!rows.length)throw 'কোন বাচ্চা তা বেছে নিন';
  bs=rows.map(r=>{const n=chOne(r.b)[1],q=Number(en(r.q)),p=en(r.p).trim();if(!(q>=1&&q<=1000000&&Number.isInteger(q)))throw n+': কত পিস তা লিখুন';if(p&&!(Number(p)>0&&Number(p)<=1000))throw n+': দাম ঠিক করে লিখুন';return {b:r.b,q,p:p?Number(p):0,c:r.c.trim()}});
  if(d.cd&&!isDate(d.cd))throw 'তারিখটি ঠিক নেই'}
  if(!d.district)throw 'জেলা বেছে নিন';if(!d.ez&&d.location.trim().length<2)throw 'এলাকা বা ঠিকানা লিখুন';
  const phone=chPhoneOk();if(!phone)throw 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)';if(!d.photos.length)throw 'বাচ্চার একটা ছবি দিন';
  posting=true;const b=$('#go');b.disabled=true;b.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
  const r=await postJSON('/api/market',{action:'post',kind:'sell',name:pfOf().name||'',phone,product:'doc',...(d.ez?{ez:1,tg:chTg()}:{bs,cd:d.cd}),unit:'pcs',age:'',ageUnit:'day',district:d.district,location:d.location.trim(),details:d.details,images:d.photos,dev:chatDev(),website:$('#hp')?.value||'',formMs:Date.now()-CDat,gid:a.id,gauth:a.auth},120000);
  posting=false;
  if(r.ok){if(r.id&&r.editKey)keep('fn_my_ads',[{id:r.id,key:r.editKey},...myAds()].slice(0,20));keep('fn_seller_profile',{...store('fn_seller_profile',{}),phone,loc:d.location.trim()});CD=null;CHF.b='all';CHF.d='';
   await need('market',{fresh:true});if(view==='chpost')navBack()||goDone('chicks');toast('পোস্ট হয়ে গেছে, ৭ দিন থাকবে');return}
  const m=r.error||'উত্তর পাওয়া যায়নি। পোস্ট চলে গিয়ে থাকতে পারে, আবার দেওয়ার আগে তালিকা দেখুন।';if(view==='chpost'&&b.isConnected){b.disabled=false;b.textContent='পোস্ট করুন';showError(m)}else toast(m)}
});
