// ---------- মেডিসিন প্যাকেজ (owner, 2 Jan 2027: third tab of the chick card on Home) ----------
// Packages by bird / age / number of birds, written by the admin (api/_medshop.js); the order is private, like the chick orders. While the section is off only an admin phone sees it.
// Two tabs (owner, 2 Jan 2027): packages (number of birds -> packs and price) and single medicines like a shop (picture, price, + / -); both go into one basket, view `mcart`; one medicine = view `mdet`.
// The bird is chosen first, then only its packages are shown (owner, 2 Jan 2027). No antibiotics and no doses here.
const MEDB=[['broiler','ব্রয়লার'],['layer','লেয়ার'],['color','কালার'],['sonali','সোনালী'],['cock','কক'],['desi','দেশি'],['fayoumi','ফাওমি']]; // = BIRDS in api/_medshop.js and the admin panel
const MED_OPEN=['broiler']; // only broiler for now (owner, 2 Jan 2027) = OPEN in api/_medshop.js; old orders still know the other names
const medOne=MED_OPEN.length===1?MED_OPEN[0]:''; // one bird = nothing to choose
const medBn=b=>(MEDB.find(x=>x[0]===b)||['',''])[1];
const medPick=l=>arr(l).filter(x=>/^k-[a-z0-9]{3,16}$/.test(x&&x.id||'')).map(x=>({id:x.id,n:txt(x.n,60),w:txt(x.w,60),b:(Array.isArray(x.b)?x.b:[]).filter(medBn),l:arr(x.l).map(y=>({n:txt(y&&y.n,60),p:pos(y&&y.p),c:pos(y&&y.c)})).filter(y=>y.n),off:x.off?1:0})).filter(x=>x.n&&x.l.length&&x.b.some(b=>MED_OPEN.includes(b)));
const MEDK=[['vit','ভিটামিন ও মিনারেল'],['liver','লিভার টনিক'],['kidney','কিডনি টনিক'],['gut','হজম ও প্রোবায়োটিক'],['elec','ইলেকট্রোলাইট'],['dis','জীবাণুনাশক'],['other','অন্যান্য']]; // = KIND_KEYS in api/_medshop.js, KINDS in MedListEditor.jsx
// a medicine left at "অন্যান্য": its kind from the name, so the drawing and the category fit
const medGuess=n=>(['dis:জীবাণুনাশক|ডিটারজেন্ট|পানি পরিষ্কার|চুন$','liver:লিভ|হেপা','kidney:কিডনি|রেনাল ','elec:ইলেকট্রো|স্যালাইন|রেনালাইট|গ্লুকোজ','gut:বায়োটিক|এনজাইম|অ্যাসিডিফায়ার|জাইম','vit:ভিট|এডি৩|সেল-ই|ক্যাল|মিনারেল|অ্যামাইনো'].map(x=>x.normalize('NFC').split(':')).find(x=>new RegExp(x[1]).test(String(n).normalize('NFC')))||['other'])[0];
const medPickM=l=>arr(l).filter(x=>/^d-[a-z0-9]{6,12}$/.test(x&&x.id||'')).map(x=>({id:x.id,n:txt(x.n,50),u:txt(x.u,20),co:txt(x.co,40),k:x.k!=='other'&&MEDK.some(k=>k[0]===x.k)?x.k:medGuess(x.n),w:txt(x.w,200),p:pos(x.p),img:/^(https?:\/\/|\/f\/)[^\s"'<>]+$/.test(x.img||'')?x.img:'',off:x.off?1:0})).filter(x=>x.n);
const medShop=j=>({on:j.on===true,items:medPick(j.items),meds:medPickM(j.meds)});
SRC.med={u:'/api/gallery?med=1',pick:j=>j.on===true?medShop(j):{on:false,items:[],meds:[]}};NET.med={data:null,state:'idle',at:0};
{const w=WATCH.home;WATCH.home=()=>[...w(),'med'];EVERY.med=600000}
{const p=LOAD.home;LOAD.home=()=>{p&&p();need('med',{quiet:true})}}
const MO={d:null,list:null,busy:false,tab:'p',s:'',k:'',adm:null,at:0,hb:medOne};
const medOff=()=>!(NET.med.data&&NET.med.data.on);
const medData=()=>medOff()?(admOn()&&MO.adm)||{items:[],meds:[]}:NET.med.data;
const medL=()=>medData().items,medM=()=>medData().meds,medAny=()=>medL().length+medM().length;
const medName=x=>x.n+(x.u?' '+x.u:'');
// without a picture of his: our own drawing by kind (bottle or sachet with a sign, no writing)
const MDC={vit:['#f59e0b','#fff3d6'],liver:['#b4532a','#fde8dc'],kidney:['#7c3aed','#efe6ff'],gut:['#16803a','#def5e4'],elec:['#0284c7','#dcf1fd'],dis:['#0f766e','#d9f3ef'],other:['#475569','#e9edf2']};
const MDS={vit:'<circle cx="50" cy="60" r="11" fill="#f59e0b"/><path d="M50 49v22M39 60h22M42.300 52.300l15.400 15.400M57.700 52.300 42.300 67.700" stroke="#fff" stroke-width="2.200"/>',
 liver:'<path d="M37 55c3-8 20-9 27-3 3 3-1 8-7 9-5 1-6 9-12 9-7 0-10-8-8-15z" fill="#b4532a"/>',
 kidney:'<path d="M46 49c-8 0-11 8-9 14s8 8 11 5c2-3-2-5-1-8s5-3 5-6-3-5-6-5z" fill="#7c3aed"/><path d="M58 52c5 0 7 5 6 10s-5 7-8 5c-2-2 1-4 0-7s-3-2-3-4 2-4 5-4z" fill="#a78bfa"/>',
 gut:'<path d="M39 53h16c6 0 6 7 0 7H45c-6 0-6 8 0 8h16" fill="none" stroke="#16803a" stroke-width="4.600" stroke-linecap="round"/>',
 elec:'<path d="M50 46c7 9 11 13 11 18a11 11 0 0 1-22 0c0-5 4-9 11-18z" fill="#0284c7"/><path d="M52 54l-6 9h4l-2 7 7-10h-4z" fill="#fff"/>',
 dis:'<path d="M50 46l12 4v9c0 7-5 11-12 14-7-3-12-7-12-14v-9z" fill="#0f766e"/><path d="M44.500 59l4 4 7.500-8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
 other:'<path d="M46 49h8v7h7v8h-7v7h-8v-7h-7v-8h7z" fill="#475569"/>'};
const medArt=k=>{const c=(MDC[k]||MDC.other)[0];return `<svg viewBox="0 0 100 100" aria-hidden="true">${['liver','kidney','dis'].includes(k)?`<rect x="39" y="8" width="22" height="13" rx="3" fill="${c}"/><path d="M42 21h16v6c0 4 13 5 13 14v45c0 4-3 7-7 7H36c-4 0-7-3-7-7V41c0-9 13-10 13-14z" fill="${c}" opacity=".88"/><path d="M35 42c0-4 4-6 7-8" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".5"/><rect x="29" y="43" width="42" height="34" fill="#fff"/>`:`<path d="M24 12h52v76H24z" fill="${c}" opacity=".88"/><path d="M24 12h52v8H24zM24 80h52v8H24z" fill="${c}"/><path d="M29 14v4M36 14v4M43 14v4M50 14v4M57 14v4M64 14v4M71 14v4M29 82v4M36 82v4M43 82v4M50 82v4M57 82v4M64 82v4M71 82v4" stroke="#fff" stroke-width="1.600" opacity=".6"/><rect x="31" y="42" width="38" height="33" rx="3" fill="#fff"/><path d="M32 28h24M32 34h15" stroke="#fff" stroke-width="3.400" stroke-linecap="round" opacity=".75"/>`}${MDS[k]||MDS.other}</svg>`};
const medPh=x=>x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:medArt(x.k);
const medBg=x=>x.img?'':`style="background:${(MDC[x.k]||MDC.other)[1]}"`;
// every medicine has its own price and whole packs are counted by themselves (owner, 2 Jan 2027) = packs() / priceOf() in api/_medshop.js
const medOk=x=>!x.off&&x.l.every(y=>y.p&&y.c);
const medK=(y,n)=>Math.ceil(n/y.c);
const medP=(x,n)=>x.l.reduce((a,y)=>a+medK(y,n)*y.p,0);
const medLines=l=>`<ul class="medq">${l.map(y=>`<li><span>${esc(y.n)}</span>${y.k?`<em>${fmt(y.k)}টি</em><b>৳ ${fmt(y.k*y.p)}</b>`:''}</li>`).join('')}</ul>`;
const medFor=b=>b?medL().filter(x=>x.b.includes(b)):[];
const medBirds=sel=>`<option value="">কোন মুরগির জন্য?</option>${MEDB.filter(b=>MED_OPEN.includes(b[0])&&medFor(b[0]).length).map(b=>`<option value="${b[0]}" ${sel===b[0]?'selected':''}>${b[1]}</option>`).join('')}`;
const medMini=x=>`<div class="mdmi"><button data-go="mdet" data-arg="${x.id}"><span ${medBg(x)}>${medPh(x)}</span><b>${esc(medName(x))}</b>${x.p?`<em>৳ ${fmt(x.p)}</em>`:''}</button>${medStep(x,1)}</div>`;
// Home tab (owner, 2 Jan 2027: "a beautiful front, so that people want to tap"): banner, medicines, packages. An admin phone also sees what has no price yet
const MDP={start:['chick_broiler','#fff3d6'],batch:['broiler','#def5e4'],fcr:['scale','#dcf1fd'],gut:['','#efe6ff'],winter:['thermo','#e0f2fe'],shed:['','#d9f3ef'],egg:['egg','#fde8dc']}; // = KINDS in api/_medshop.js
const medPackArt=x=>{const k=x.id.slice(2).replace(/(broiler|layer|color|sonali|cock|desi|fayoumi)$/,''),p=MDP[k];return p?[p[0]?img(p[0]):medArt(k==='shed'?'dis':'gut'),p[1]]:[img('pill'),'#e9edf2']};
const medHome=()=>{if(!MO.d)MO.d=medBlank();const l=medFor(MO.hb),m=medM().filter(x=>!x.off).sort((a,b)=>!a.p-!b.p||!a.img-!b.img).slice(0,10);return `${medOff()?'<p class="ormin">এখন শুধু আপনি দেখছেন। অ্যাডমিন প্যানেলে দাম বসিয়ে চালু করলে সবাই দেখবে।</p>':''}<button class="mdhero" data-act="${m.length?'medShopGo':'medPack'}"><span><b>${medOne?medBn(medOne)+' ':''}মুরগির যত্নের ওষুধ</b><small>অর্ডার দিন, আমরা পৌঁছে দেব</small><em>ওষুধ দেখুন ›</em></span><i>${medArt('liver')}${medArt('vit')}${img(medOne||'broiler')}</i></button>
${m.length?`<div class="mdhh"><b>আলাদা ওষুধ</b><button data-act="medShopGo">সব দেখুন ›</button></div><div class="mdsst">${m.map(medMini).join('')}</div><div id="medhb">${medBar()}</div>`:''}
${medL().length?`<div class="mdhh"><b>পুরো প্যাকেজ</b><button data-act="medPack">সব দেখুন ›</button></div>${medOne?'':`<select id="hmedb" data-change="hmedb" aria-label="কোন মুরগির জন্য">${medBirds(MO.hb)}</select>`}<div class="mdsst mdpk">${l.map(x=>{const a=medPackArt(x);return `<button data-act="medPack" data-id="${x.id}" style="background:${a[1]}"><i>${a[0]}</i><b>${esc(x.n)}</b><small>${bn(x.l.length)}টি ওষুধ একসাথে</small></button>`}).join('')}</div>`:''}`};
// an admin phone asks for the list that is not public yet
{const p0=PART.home;PART.home=()=>{p0();if(admOn()&&medOff()&&NET.med.state==='ok'&&Date.now()-MO.at>60000){MO.at=Date.now();medCall({action:'mine'}).then(()=>{if(view==='home'&&!['hob','hmedb'].includes((document.activeElement||{}).id))chFill()})}}}
// the basket stays on the phone for a week, so closing the app loses nothing
const MED_B='fn_med_basket';
const medBlank=()=>{const o=orBlank();let k={};try{const s=JSON.parse(localStorage.getItem(MED_B)||'{}');if(Date.now()-s.t<6048e5)k=s}catch(e){}
 const q={},sel={};for(const [i,n] of Object.entries(obj(k.qty)))if(/^d-[a-z0-9]{6,12}$/.test(i)&&Number.isInteger(n)&&n>0&&n<100)q[i]=n;for(const i in obj(k.sel))if(/^k-[a-z0-9]{3,16}$/.test(i))sel[i]=1;
 return {cid:o.cid,b:medOne,q:txt(k.q,9),sel,qty:q,ph:o.ph,dt:o.dt,ad:o.ad,note:''}};
const medKeep=()=>{try{const d=MO.d;if(d&&(Object.keys(d.qty).length||Object.keys(d.sel).length))localStorage.setItem(MED_B,JSON.stringify({q:d.q,sel:d.sel,qty:d.qty,t:Date.now()}));else localStorage.removeItem(MED_B)}catch(e){}};
// my order the admin has not looked at yet: what is ordered now goes into it
const medWait=()=>arr(MO.list).find(o=>o.st==='new');
// the farmer types how many birds he has (owner, 2 Jan 2027); every price on the screen is for that number. 0 = nothing usable typed
const medN=()=>{const n=Number(en(MO.d.q).replace(/[,\s]/g,''));return Number.isInteger(n)&&n>0&&n<=100000?n:0};
const medSel=()=>{const n=medN();return n?medFor(MO.d.b).filter(x=>MO.d.sel[x.id]&&medOk(x)):[]};
const medOnes=()=>medM().filter(x=>MO.d.qty[x.id]&&x.p&&!x.off).map(x=>({x,k:MO.d.qty[x.id]}));
const medSumN=()=>medSel().reduce((a,x)=>a+medP(x,medN()),0)+medOnes().reduce((a,y)=>a+y.x.p*y.k,0);
const medRows=()=>{const n=medN()||1000;return [...medFor(MO.d.b)].sort((a,b)=>(b.id===MO.pk)-(a.id===MO.pk)).map(x=>{const ok=medOk(x),on=!!MO.d.sel[x.id]&&ok;return `<div class="card medbox${on?' on':''}"><div class="medt"><i>${medPackArt(x)[0]}</i><span><b>${esc(x.n)}</b>${x.w?`<small>${esc(x.w)}</small>`:''}</span></div>${medLines(x.l.map(y=>ok?{...y,k:medK(y,n)}:y))}<div class="medpr"><span>${fmt(n)} মুরগির জন্য<b>${ok?'৳ '+fmt(medP(x,n)):x.off?'এখন নেই':'দাম বসেনি'}</b></span><button class="${on?'on':''}" data-act="medPick" data-id="${x.id}" aria-pressed="${on}" ${ok?'':'disabled'}>${on?'✓ নিচ্ছি':'নেব'}</button></div></div>`}).join('')};
const medTotal=()=>{const n=medSumN();return n?`<span>মোট দাম</span><b>৳ ${fmt(n)}</b>`:''};
// + / - of one medicine, the number can be typed too; not in the basket yet = one button (short = narrow places)
const medStep=(x,short)=>{const k=(MO.d&&MO.d.qty[x.id])||0;return x.off?'<span class="mdsno">এখন নেই</span>':!x.p?'<span class="mdsno">দাম বসেনি</span>':k?`<div class="mdsq"><button data-act="medQty" data-id="${x.id}" data-k="-1" aria-label="একটা কমান">−</button><input data-input="medk" data-change="medk" data-id="${x.id}" inputmode="numeric" maxlength="2" value="${bn(k)}" aria-label="${esc(medName(x))} কয়টা" onfocus="this.select()"><button data-act="medQty" data-id="${x.id}" data-k="1" aria-label="একটা বাড়ান">+</button></div>`:`<button class="mdsadd" data-act="medQty" data-id="${x.id}" data-k="1">${short?'+ নিন':'+ যোগ করুন'}</button>`};
// one row per medicine (owner, 2 Jan 2027: 10 or 15 medicines in one order, easily): picture and name open it large, + / - right here
const medTile=x=>`<div class="mdsc${x.off?' off':''}${MO.d&&MO.d.qty[x.id]?' on':''}"><button class="mdsp" data-go="mdet" data-arg="${x.id}"><span ${medBg(x)}>${medPh(x)}</span><i><b>${esc(medName(x))}</b>${x.co?`<small>${esc(x.co)}</small>`:''}${x.p?`<strong>৳ ${fmt(x.p)}</strong>`:''}</i></button>${medStep(x,1)}</div>`;
const medGrid=()=>{const q=rgn(en(MO.s)).split(/\s+/).filter(Boolean),l=medM().filter(x=>(!MO.k||x.k===MO.k)&&q.every(w=>rgn(en([x.n,x.u,x.co,x.w,(MEDK.find(k=>k[0]===x.k)||[])[1]].join(' '))).includes(w))).sort((a,b)=>a.off-b.off);return l.length?l.map(medTile).join(''):empty('pill','এই নামে কোনো ওষুধ নেই')};
const medKinds=()=>{const l=MEDK.filter(k=>medM().some(x=>x.k===k[0]));return l.length<2?'':[['','সব'],...l].map(k=>`<button class="${MO.k===k[0]?'on':''}" data-act="medKind" data-id="${k[0]}" aria-pressed="${MO.k===k[0]}"><span style="background:${k[0]?MDC[k[0]][1]:'#e3ece4'}">${k[0]?medArt(k[0]):img('pill')}</span>${k[1]}</button>`).join('')};
const medBar=()=>{const n=medSel().length+medOnes().length;return n?`<button data-act="medCart"><span>${bn(n)}টি বাছাই · <b>৳ ${fmt(medSumN())}</b></span><em>অর্ডার দিন ›</em></button>`:''};
// beside <main>, never inside: main fades in with a transform, and a fixed box inside it would sit at the wrong place meanwhile
const medBarBox=()=>`<div id="medbar">${medBar()}</div>`;
const medBarGo=()=>{const e=$('#medbar'),v=$('nav');if(!e)return;e.style.bottom=(v?v.offsetHeight:70)+8+'px';if(e.innerHTML!==medBar())fill('#medbar',medBar())};
const medTab=()=>!medM().length?'p':!medL().length?'m':MO.tab;
const medCard=o=>{const s=ORST[o.st]||ORST.new;return `<div class="card orc"><div class="lrow"><b>${medBn(o.b)?medBn(o.b)+' · ':''}${dayClock(o.t)}</b><em class="orst ${s[1]}">${s[0]}</em></div>${o.items.map(x=>`<div class="orit">${img('pill')}<span>${esc(x.n)}<small>${x.c?`${fmt(x.c)} মুরগির জন্য${x.k>1?` · ${bn(x.k)}টি`:''}`:`${bn(x.k)}টি`}</small></span><b>৳ ${fmt(x.p*x.k)}</b></div>${Array.isArray(x.l)?medLines(x.l):''}`).join('')}${o.items.length>1?`<small>মোট ৳ ${fmt(o.sum)}</small>`:''}<small>${esc([o.ad,o.dt].filter(Boolean).join(', '))}</small>${o.st==='new'?`<button class="see orx" data-act="medCancel" data-id="${o.id}">অর্ডার বাতিল করুন</button><button class="btn line" data-act="medMore">+ আরও ওষুধ যোগ করুন</button>`:''}</div>`};
const medMine=()=>MO.list&&MO.list.length?`<h2>আমার অর্ডার</h2>${MO.list.slice(0,30).map(medCard).join('')}`:'';
const medFull=d=>!!(d.dt&&phAny(d.ph)&&d.ad.trim().length>1);
const medForm=()=>{const d=MO.d,w=medWait();return `${w?`<div class="card mdadr"><p><b>আপনার অপেক্ষায় থাকা অর্ডারের সাথে যোগ হবে</b><small>${dayClock(w.t)} · ৳ ${fmt(w.sum)}</small><small>${esc([w.ad,w.dt].filter(Boolean).join(', '))}</small></p></div>`:!d.ed?`<div class="card mdadr"><p><b>${esc(d.ad)}, ${esc(d.dt)}</b><small>${esc(d.ph)}</small></p><button data-act="medEd">বদলান</button></div>`:`<div class="card"><div class="grid2"><div><label for="o-dt" style="margin-top:0">জেলা *</label><select id="o-dt" data-change="mdf" data-k="dt">${districtOptions(d.dt,'জেলা বেছে নিন')}</select></div><div><label for="o-ph" style="margin-top:0">মোবাইল নম্বর *</label><input id="o-ph" type="tel" maxlength="20" data-input="mdf" data-k="ph" value="${esc(d.ph)}" placeholder="01XXXXXXXXX"></div></div>
 <label for="o-ad">এলাকা বা খামারের ঠিকানা *</label><input id="o-ad" maxlength="100" data-input="mdf" data-k="ad" value="${esc(d.ad)}" placeholder="থানা, বাজার বা গ্রাম"></div>`}
 <div class="card"><label for="o-note" style="margin-top:0">আর কিছু বলার থাকলে</label><textarea id="o-note" class="plain" rows="2" maxlength="300" data-input="mdf" data-k="note">${esc(d.note)}</textarea></div>
 <div class="card medsum" id="medsum">${medTotal()}</div><div id="err" class="card warn" hidden role="alert"></div><button class="btn gold" data-act="medSend" id="go">${medGoTxt()}</button>`};
const medGoTxt=()=>medWait()?'আগের অর্ডারে যোগ করুন':'অর্ডার দিন';
const medKey=()=>medAny()?'y':NET.med.state;
V.medo=()=>{if(!MO.d)MO.d=medBlank();MO.key=medKey();const T=medTab();return head('মেডিসিন','pill','home')+`<main class="mdsm">${medAny()?`${medL().length&&medM().length?`<div class="chmode" role="group" aria-label="কীভাবে নেবেন">${[['p','প্যাকেজ'],['m','আলাদা ওষুধ']].map(x=>`<button class="${T===x[0]?'on':''}" data-act="medTab" data-id="${x[0]}" aria-pressed="${T===x[0]}">${x[1]}</button>`).join('')}</div>`:''}${T==='p'?`<div class="card">${medOne?'':`<label for="m-b" style="margin-top:0">কোন মুরগির জন্য? *</label><select id="m-b" data-change="medb">${medBirds(MO.d.b)}</select>`}<div id="medq" ${MO.d.b?'':'hidden'}><label for="m-n" ${medOne?'style="margin-top:0"':''}>কয়টা ${medOne?medBn(medOne)+' ':''}মুরগি? *</label><input id="m-n" data-input="medq" inputmode="numeric" maxlength="9" value="${esc(MO.d.q)}" placeholder="যেমন: ৭৫০"></div></div><div id="medrows" class="stack">${medRows()}</div>`:`${medM().length>6?`<input id="m-s" type="search" data-input="meds" value="${esc(MO.s)}" placeholder="ওষুধের নাম লিখে খুঁজুন" aria-label="ওষুধ খুঁজুন" autocomplete="off">`:''}<div class="mdsk" id="medkinds">${medKinds()}</div><div class="mdsg" id="medgrid">${medGrid()}</div>`}`:NET.med.state==='ok'?empty('pill','এখন কোনো ওষুধ নেই'):status('med','ওষুধ')}<div id="medmine" class="stack">${medMine()}</div></main>${medBarBox()}`};
// one medicine, large; the others below it (same kind first), so nobody has to go back for the next one
const medOth=x=>medM().filter(y=>y.id!==x.id&&y.p&&!y.off).sort((a,b)=>(b.k===x.k)-(a.k===x.k)).map(medTile).join('');
V.mdet=()=>{if(!MO.d)MO.d=medBlank();const x=medM().find(y=>y.id===arg);return head('ওষুধ','pill','medo')+`<main class="mdsm">${x?`<div class="card mdsd"><span class="mdsbig" ${medBg(x)}>${medPh(x)}</span><h2>${esc(medName(x))}</h2><small>${[x.co,(MEDK.find(k=>k[0]===x.k)||[])[1]].filter(Boolean).map(esc).join(' · ')}</small>${x.w?`<p>${esc(x.w)}</p>`:''}<div class="mdsbuy">${x.p?`<strong>৳ ${fmt(x.p)}</strong>`:''}<div id="medstep">${medStep(x)}</div></div></div>${medM().length>1?`<h2>আরও ওষুধ</h2><div class="mdsg" id="medoth">${medOth(x)}</div>`:''}`:empty('pill','ওষুধটি এখন তালিকায় নেই')}</main>${medBarBox()}`};
// the basket: what was picked, then where to bring it
const medCartRows=()=>{const n=medN(),p=medSel(),o=medOnes();return p.length+o.length?`<div class="card mdsl">${p.map(x=>`<div><span>${img('pill')}</span><p><b>${esc(x.n)}</b><small>${fmt(n)} ${medBn(MO.d.b)} মুরগির জন্য</small></p><i><strong>৳ ${fmt(medP(x,n))}</strong><button class="mdsx" data-act="medPick" data-id="${x.id}" aria-label="${esc(x.n)} বাদ দিন">${IC_BIN}</button></i></div>`).join('')}${o.map(({x,k})=>`<div class="mdli"><span ${medBg(x)}>${medPh(x)}</span><p><b>${esc(medName(x))}</b><strong>৳ ${fmt(x.p*k)}</strong></p><i>${medStep(x)}</i></div>`).join('')}</div>`:''};
V.mcart=()=>{if(!MO.d)MO.d=medBlank();{const d=MO.d,o=orBlank();d.ph=d.ph||o.ph;d.dt=d.dt||o.dt;d.ad=d.ad||o.ad;if(!medFull(d))d.ed=1}const r=medCartRows();return head('আপনার অর্ডার','pill','medo')+`<main>${r?`<div id="medrowsc">${r}</div><button class="btn line" data-act="medMore">+ আরও ওষুধ যোগ করুন</button>${medForm()}`:empty('pill','এখনো কিছু বাছাই করেননি','<button class="btn gold" data-go="medo">ওষুধ দেখুন</button>')}</main>`};
// only what the farmer does not type in is painted again; the list arriving late draws the whole screen once
PART.medo=()=>{if(!MO.d)return;if(MO.key!==medKey())return render();if($('#medrows'))fill('#medrows',medRows());if($('#medgrid')){fill('#medkinds',medKinds());fill('#medgrid',medGrid())}medBarGo();fill('#medmine',medMine())};
PART.mdet=medBarGo;
PART.mcart=()=>{if(!MO.d||!$('#medrowsc'))return;const r=medCartRows();if(!r)return render();fill('#medrowsc',r);fill('#medsum',medTotal())};
// after a change of one medicine: only its own place is drawn again
function medShow(id,e){if(view==='mcart')return PART.mcart();const x=medM().find(y=>y.id===id);if(!x)return;const c=e.closest('.mdsc'),h=e.closest('.mdmi');
 if(c)c.outerHTML=medTile(x);else if(h){h.outerHTML=medMini(x);fill('#medhb',medBar());const H=$('#homeChick');if(H)H._h=chHome()}else if(e.closest('#medstep'))fill('#medstep',medStep(x));medBarGo()}
async function medCall(b){const a=dmAuth();if(!a)return {ok:false,error:'আগে প্রোফাইলে লগইন করুন'};const r=await postJSON('/api/gallery?med=1',{...b,gid:a.id,gauth:a.auth},20000);
 if((r.ok||r.code==='GONE')&&Array.isArray(r.items))MO.list=r.items.filter(o=>o&&Array.isArray(o.items));if(r.shop){if(r.code==='SHOP'&&!medOff())NET.med.data=medShop(r.shop);else if(r.code!=='SHOP')MO.adm=medShop(r.shop)}return r}
LOAD.mdet=()=>{need('med')};
LOAD.mcart=async()=>{need('med');if(MO.list||!dmAuth())return;await medCall({action:'mine'});if(view==='mcart'&&!MO.busy&&medWait())render()};
// back from a medicine or the basket: the list stands where it was
addEventListener('scroll',()=>{if(view==='medo')MO.y=scrollY},{passive:true});
{const p=LOAD.home;LOAD.home=()=>{MO.y=0;p&&p()}}
LOAD.medo=async()=>{if(MO.y)scrollTo(0,MO.y);need('med');if(!dmAuth())return;const had=medAny();await medCall({action:'mine'});if(view!=='medo')return;if(!had!==!medAny())render();else fill('#medmine',medMine())};
Object.assign(INPUT,{medk(el){const k=Number(en(el.value).replace(/\D/g,''));if(!MO.d||!k)return;MO.d.qty[el.dataset.id]=k;medKeep();if(view==='mcart'){const x=medM().find(y=>y.id===el.dataset.id),r=el.closest('.mdli');if(x&&r)r.querySelector('strong').textContent='৳ '+fmt(x.p*k);fill('#medsum',medTotal())}else medBarGo()},medq(el){if(!MO.d)return;MO.d.q=el.value;medKeep();fill('#medrows',medRows());medBarGo()},meds(el){MO.s=el.value;fill('#medgrid',medGrid())},mdf(el){if(MO.d)MO.d[el.dataset.k]=el.value}});
Object.assign(CHANGE,{medk(el){const k=Number(en(el.value).replace(/\D/g,'')),id=el.dataset.id;if(!MO.d)return;if(!k){delete MO.d.qty[id];medKeep()}medShow(id,el)},hmedb(el){MO.hb=el.value;el.blur();chFill()},medb(el){if(!MO.d)return;MO.d.b=el.value;for(const k in MO.d.sel)if(!medFor(MO.d.b).some(x=>x.id===k))delete MO.d.sel[k];{const f=$('#medq');if(f)f.hidden=!MO.d.b}PART.medo()},mdf(el){if(MO.d)MO.d[el.dataset.k]=el.value}});
Object.assign(A,{
 medPack(e){const x=medL().find(y=>y.id===e.dataset.id),b=MO.hb||medOne;MO.y=0;MO.pk=x?x.id:'';if(!MO.d)MO.d=medBlank();if(b&&MO.d.b!==b){MO.d.b=b;MO.d.sel={}}MO.tab='p';go('medo')},
 medShopGo(){MO.y=0;MO.tab='m';MO.k='';MO.s='';go('medo')},medTab(e){MO.y=0;MO.tab=e.dataset.id;render();scrollTo(0,0)},medKind(e){MO.k=e.dataset.id;PART.medo()},
 medQty(e){if(!MO.d)MO.d=medBlank();const q=MO.d.qty,id=e.dataset.id,k=Math.min(99,Math.max(0,(q[id]||0)+Number(e.dataset.k)));if(k)q[id]=k;else delete q[id];medKeep();medShow(id,e)},
 medMore(){if(medM().length)MO.tab='m';if(view==='medo'){render();scrollTo(0,0)}else go('medo')},
 medEd(){MO.d.ed=1;render();const a=$('#o-ad');if(a)a.scrollIntoView({block:'center'})},
 medCart(){if(!medN()&&Object.keys(MO.d.sel).length){MO.tab='p';if(view==='medo')render();else go('medo');const q=$('#m-n');if(q)q.focus();return toast('কয়টা মুরগি আছে তা লিখুন')}go('mcart')},
 medMine(){if(!orIn())return;go('medo');medCall({action:'mine'}).then(r=>{if(view!=='medo')return;fill('#medmine',medMine());if(r.ok&&!MO.list.length)toast('এখনো কোনো অর্ডার দেননি');const m=$('#medmine');if(m&&m.firstChild)m.scrollIntoView({block:'start'})})},
 medPick(e){const s=MO.d.sel,id=e.dataset.id;if(s[id])delete s[id];else s[id]=1;medKeep();PART[view]();if(s[id]&&!medN()){const q=$('#m-n');if(q){q.scrollIntoView({block:'center'});q.focus()}toast('কয়টা মুরগি আছে তা লিখুন')}},
 medCancel(e){const id=e.dataset.id;if(confirmKey!=='md'+id)return askYesNo('md'+id,{title:'অর্ডার বাতিল করবেন?',text:'এই অর্ডারটি আর পাঠানো হবে না।',yes:'বাতিল করুন',no:'না, থাকুন',danger:true},()=>A.medCancel(e));confirmKey=null;
  medCall({action:'cancel',id}).then(r=>{if(view==='medo')fill('#medmine',medMine());toast(r.ok?'অর্ডার বাতিল হয়েছে':r.error||'বাতিল হয়নি, আবার চেষ্টা করুন')})},
 async medSend(){if(MO.busy)return;const d=MO.d,w=medWait();if(!orIn())return;const l=medSel(),o=medOnes(),n=medN();if(!l.length&&!o.length)throw 'কোন ওষুধ নেবেন তা বেছে নিন';
  const ph=phAny(d.ph);if(!w){if(!d.dt)throw 'জেলা বেছে নিন';if(!ph)throw 'সঠিক মোবাইল নম্বর দিন';if(d.ad.trim().length<2)throw 'এলাকা বা ঠিকানা লিখুন'}
  MO.busy=true;const b=$('#go');b.disabled=true;b.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
  const r=await medCall({action:'new',...(w?{add:w.id}:{}),cid:d.cid,b:d.b,n,items:l.map(x=>({id:x.id})),meds:o.map(y=>({id:y.x.id,k:y.k})),sum:medSumN(),ph,dt:d.dt,ad:d.ad,note:d.note});MO.busy=false;
  if(r.ok){if(!w)keep('fn_order_ad',d.ad.trim());d.qty={};d.sel={};medKeep();MO.d=null;MO.y=0;if(view==='mcart'){goDone('medo');$('#medmine').scrollIntoView({block:'start'})}toast(w?'আগের অর্ডারে যোগ হয়েছে':'অর্ডার পাওয়া গেছে, আমরা ফোন করব');return}
  const m=r.error||'অর্ডার গেছে কি না বোঝা যায়নি। আবার চাপুন, একই অর্ডার দুবার হবে না।';if(view!=='mcart')return toast(m);if(r.code==='SHOP'||r.code==='GONE')render();const g=$('#go');if(g){g.disabled=false;g.textContent=medGoTxt();showError(m)}else toast(m)}
});
