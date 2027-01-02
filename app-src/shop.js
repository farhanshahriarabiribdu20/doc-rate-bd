// ---------- shop frame (owner, 2 Jan 2027: "everything a professional app has"): header icons, favourites, sorting, one page for all orders, thank-you page ----------
// Medicines and chicks share it. Loaded after medshop.js. No requests of its own: the lists are `mine` of ?med=1 and ?ord=1.
const shNo=id=>'#'+String(id||'').slice(-6).toUpperCase(); // the same number stands in the admin panels
const SH_BAG='<path d="M6 8h12l1 12H5z"/><path d="M9 8V6.500a3 3 0 0 1 6 0V8"/>',SH_REC='<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',SH_SHARE='<circle cx="6" cy="12" r="2.500"/><circle cx="17.500" cy="6" r="2.500"/><circle cx="17.500" cy="18" r="2.500"/><path d="M8.300 10.900l7-3.700M8.300 13.100l7 3.700"/>';
const shCount=()=>MO.d?medSel().length+medOnes().length:0;
const shBag=()=>{const n=shCount();return SV(SH_BAG,24)+(n?`<i>${bn(n)}</i>`:'')};
const shHead=(t,back,o={})=>head(t,'pill',back).replace('</header>',`<div class="shics">${o.share?`<button data-act="medShare" data-id="${esc(o.share)}" aria-label="শেয়ার করুন">${SV(SH_SHARE,22)}</button>`:''}${o.ord?`<button data-act="medMine" aria-label="আমার অর্ডার">${SV(SH_REC,23)}</button>`:''}${o.bag?`<button id="shbag" data-act="medCart" aria-label="ঝুড়ি">${shBag()}</button>`:''}</div></header>`);
// favourites stay on this phone
const shFav=()=>{const l=store('fn_med_fav',[]);return Array.isArray(l)?l:[]},shIsFav=id=>shFav().includes(id);
const shHeart=id=>`<button class="shfav${shIsFav(id)?' on':''}" data-act="medFav" data-id="${id}" aria-pressed="${shIsFav(id)}" aria-label="পছন্দের তালিকায় রাখুন">${svg('fav')}</button>`;
// ---- all orders of this person on one page ----
const MYO={t:'',state:'idle',html:''},ORD_TAB=[['','সব'],['on','চলমান'],['off','শেষ হয়েছে']];
const ordAll=()=>[...arr(MO.list).map(o=>({...o,kind:'m'})),...arr(OR.list).map(o=>({...o,kind:'c'}))].sort((a,b)=>b.t-a.t);
const ordLive=o=>o.st==='new'||o.st==='ok';
const ordSteps=o=>{const at={new:0,ok:1,done:2}[o.st];return at===undefined?'':`<ol class="ordst">${['অর্ডার দিয়েছেন','নিশ্চিত','ডেলিভারি'].map((x,i)=>`<li class="${i<=at?'on':''}"><i>${i<=at?SV('<path d="M5 12.500l4.500 4.500L19 7.500"/>',13):''}</i>${x}</li>`).join('')}</ol>`};
const ordLine=(o,x)=>o.kind==='c'?`<div class="orit">${img(orB(x.b)[2])}<span>${orB(x.b)[1]}${x.g||x.c?`<small>${esc([orGr(x.g),x.c].filter(Boolean).join(' · '))}</small>`:''}</span><b>${fmt(x.q)} পিস</b></div>`:`<div class="orit">${img('pill')}<span>${esc(x.n)}<small>${x.c?`${fmt(x.c)} মুরগির জন্য${x.k>1?` · ${bn(x.k)}টি`:''}`:`৳ ${fmt(x.p)} × ${bn(x.k)}`}</small></span><b>৳ ${fmt(x.p*x.k)}</b></div>${Array.isArray(x.l)?medLines(x.l):''}`;
const ordDue=o=>`${o.dl?`<div class="ordr"><span>ওষুধের দাম</span><b>৳ ${fmt(o.sum)}</b></div><div class="ordr"><span>ডেলিভারি চার্জ</span><b>৳ ${fmt(o.dl)}</b></div>`:''}<div class="ordr"><span>মোট</span><b>৳ ${fmt(o.sum+(o.dl||0))}</b></div>`;
const ordCard=o=>{const s=ORST[o.st]||ORST.new,l=o.items.map(x=>ordLine(o,x)),m=o.kind==='m';return `<div class="card orc ordc"><div class="ordh">${img(m?'pill':'chick')}<span><b>${m?'মেডিসিন':'বাচ্চা'} অর্ডার ${shNo(o.id)}</b><small>${dayClock(o.t)}</small></span><em class="orst ${s[1]}">${s[0]}</em></div>${ordSteps(o)}<div>${l.slice(0,3).join('')}${l.length>3?`<details><summary>আরও ${bn(l.length-3)}টি দেখুন</summary>${l.slice(3).join('')}</details>`:''}</div>${m?ordDue(o):`<div class="ordr"><span>নেওয়ার তারিখ</span><b>${longDay(o.day)}</b></div>`}<small class="orda">${SV('<path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',15)}${esc([o.ad,o.dt].filter(Boolean).join(', '))}</small>
<div class="ordb">${ordLive(o)?(m&&o.st==='new'?'<button class="btn" data-act="medMore">আরও ওষুধ</button>':''):`<button class="btn" data-act="ordAgain" data-id="${o.id}" data-k="${o.kind}">আবার অর্ডার</button>`}<a class="btn line" href="https://wa.me/88${HOTLINE}?text=${encodeURIComponent(`আমার অর্ডার ${shNo(o.id)} নিয়ে কথা বলতে চাই`)}" target="_blank" rel="noopener">সাহায্য</a><a class="btn line ordtel" href="tel:${HOTLINE}" aria-label="ফোন করুন">${svg('phone')}</a></div>${o.st==='new'?`<button class="see orx" data-act="${m?'medCancel':'orCancel'}" data-id="${o.id}">অর্ডার বাতিল করুন</button>`:''}</div>`};
const ordList=()=>{if(!dmAuth())return empty('parcel','অর্ডার দেখতে লগইন করুন','<button class="btn gold" data-act="pfOpen">লগইন করুন</button>');
 const a=ordAll(),l=a.filter(o=>!MYO.t||(MYO.t==='on')===ordLive(o)),bad=MYO.state==='fail'?'<button class="rtdot" data-act="ordRetry">↻ আবার আনুন</button>':'';
 if(!a.length&&MYO.state==='loading')return '<div class="skel" aria-busy="true" aria-label="অর্ডার আনা হচ্ছে"><i></i><i></i><i></i></div>';
 return bad+(l.length?l.slice(0,40).map(ordCard).join(''):bad?'':empty('parcel',a.length?'এখানে কোনো অর্ডার নেই':'এখনো কোনো অর্ডার দেননি',`<button class="btn gold" data-go="${medAny()?'medo':'order'}">অর্ডার দিন</button>`))};
V.myord=()=>{MYO.html=ordList();return head('আমার অর্ডার','parcel','home')+`<main><div class="chmode m3" role="group" aria-label="কোন অর্ডার">${ORD_TAB.map(x=>`<button class="${MYO.t===x[0]?'on':''}" data-act="ordTab" data-id="${x[0]}" aria-pressed="${MYO.t===x[0]}">${x[1]}</button>`).join('')}</div><div id="ordl" class="stack">${MYO.html}</div></main>`};
PART.myord=()=>{const h=ordList();if(h!==MYO.html){MYO.html=h;fill('#ordl',h)}}; // only when changed: an opened "আরও" stays open
LOAD.myord=async()=>{if(!dmAuth())return;need('med');MYO.state='loading';PART.myord();const r=await Promise.all([medCall({action:'mine'}),orCall({action:'mine'})]);MYO.state=r.every(x=>x.ok)?'ok':'fail';if(view==='myord')PART.myord()};
// ---- thank you ----
let SHOK=null;
V.ordok=()=>{const o=SHOK;return head(o&&o.add?'অর্ডারে যোগ হয়েছে':'অর্ডার সম্পন্ন','parcel','home')+`<main>${o?`<div class="card shok"><span>${SV('<path d="M5 12.500l4.500 4.500L19 7.500"/>',40)}</span><h2>${o.add?'আগের অর্ডারে যোগ হয়েছে':'অর্ডার পাওয়া গেছে'}</h2><p>আমরা ফোন করে নিশ্চিত করব</p><div class="ordr"><span>অর্ডার নম্বর</span><b>${shNo(o.id)}</b></div>${o.kind==='m'?ordDue(o):`<div class="ordr"><span>নেওয়ার তারিখ</span><b>${longDay(o.day)}</b></div>`}</div><button class="btn gold" data-act="ordSee">অর্ডার দেখুন</button><button class="btn line" data-go="home">হোমে যান</button>`:empty('parcel','','<button class="btn gold" data-act="ordSee">আমার অর্ডার</button>')}</main>`};
const shDone=(o,kind,add)=>{SHOK=o?{...o,kind,add}:null;goDone(o?'ordok':'myord')};
Object.assign(A,{
 ordTab(e){MYO.t=e.dataset.id;render()},ordRetry(){LOAD.myord()},ordSee(){MYO.t='';goDone('myord')},
 async ordAgain(e){const o=ordAll().find(x=>x.id===e.dataset.id&&x.kind===e.dataset.k);if(!o)return;
  if(o.kind==='c'){const d=OR.d=orBlank();d.rows=o.items.filter(x=>ORB.some(b=>b[0]===x.b)).map(x=>({b:x.b,q:String(x.q),g:x.g||'',c:x.c||'',o:x.c&&!ORCO.includes(x.c)?1:0}));return go('order')}
  await need('med');if(!MO.d)MO.d=medBlank();const d=MO.d;let miss=0;for(const x of o.items){if(x.c){if(medL().some(y=>y.id===x.id&&medOk(y))){d.sel[x.id]=1;d.b=o.b||d.b;if(!medN())d.q=String(x.c)}else miss++}else if(medM().some(y=>y.id===x.id&&y.p&&!y.off))d.qty[x.id]=Math.max(d.qty[x.id]||0,x.k);else miss++}
  if(!shCount())return toast('এই ওষুধগুলো এখন নেই');medKeep();go('mcart');if(miss)toast(`${bn(miss)}টি ওষুধ এখন নেই`)},
 medFav(e){const id=e.dataset.id,l=shFav(),on=l.includes(id);keep('fn_med_fav',on?l.filter(x=>x!==id):[...l,id].slice(-60));e.outerHTML=shHeart(id);toast(on?'পছন্দের তালিকা থেকে বাদ':'পছন্দের তালিকায় রাখা হয়েছে')},
 medShare(e){const x=medM().find(y=>y.id===e.dataset.id);if(x)fnShareText(`${medName(x)}${x.co?` (${x.co})`:''}${x.p?`\nদাম ৳ ${fmt(x.p)}`:''}\n\nঅর্ডার দিন ফসল নেক্সা অ্যাপে:\n${PLAYLINK}`)},
 medBuy(e){const id=e.dataset.id;if(!MO.d.qty[id]){MO.d.qty[id]=1;medKeep()}go('mcart')},
 medClear(){if(confirmKey!=='mdclr')return askYesNo('mdclr',{title:'ঝুড়ি খালি করবেন?',text:'বাছাই করা সব ওষুধ বাদ যাবে।',yes:'খালি করুন',no:'না, থাকুন',danger:true},()=>A.medClear());confirmKey=null;MO.d.qty={};MO.d.sel={};medKeep();render()}
});
