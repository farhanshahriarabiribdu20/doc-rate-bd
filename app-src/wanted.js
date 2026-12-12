// ---------- "কিনতে চাই" feed: Facebook-style posts, sellers answer with a comment (owner, 12 Dec 2026) ----------
// /api/rate-submissions?wt=1 (Supabase only, see api/_wanted.js). A post lives 15 days or until the poster taps "পেয়ে গেছি".
// The old "buy" ads (api/market.js kind=buy) are still listed below the new posts, without comments. No polling: the list loads when the
// tab opens, after posting/answering and with "আবার আনুন". Reuses the community helpers (cmAv, cmAgo, cmText, CM_TAG, CMI, cmDev ...).
const WT_URL='/api/rate-submissions?wt=1',WT_ID=/^w-\d{13}-[a-f0-9]{6}$/,WT_KEEP=15;
const WT={posts:[],reps:new Map(),state:'idle',enabled:true,open:'',menu:'',re:'',busy:false,bust:false,cf:{q:'',pc:'',text:'',name:''}};
let WD=null,WDopened=0;
const wtDefaultText='আমার কাছে আছে, যোগাযোগ করুন।';
const wtLeft=t=>Math.max(1,Math.ceil((t+WT_KEEP*864e5-Date.now())/864e5));
const wtName=()=>(typeof pfChatName==='function'&&pfChatName())||cmMe()||'';
const wtBlank=()=>({name:wtName(),product:'broiler',customName:'',quantity:'',unit:'kg',price:'',district:(typeof myDistrict==='function'&&myDistrict())||pfOf().dt||'',details:'',photo:''});
PARENT.wpost='sell';
function wtParse(j){const all=arr(j.items).filter(m=>WT_ID.test(m.id||'')).map(m=>({id:m.id,t:ts(m.t),name:txt(m.name,30),text:txt(m.text,300),re:WT_ID.test(m.re||'')?m.re:'',
  pt:CM_TAG[m.pt]?m.pt:'',pid:/^p-[a-f0-9]{16}$/.test(m.pid||'')?m.pid:'',who:txt(m.who,8),ph:txt(m.ph,11),dt:txt(m.dt,20),img:/^https:\/\//.test(m.img||'')?txt(m.img,300):'',cl:m.cl?1:0,
  product:PRODUCTS.some(p=>p[0]===m.pr)?m.pr:'other',customName:txt(m.cn,40),quantity:Number(m.q)||0,unit:UNITS[m.u]?m.u:'kg',price:Number(m.pc)||0,
  createdAt:ts(m.t),district:txt(m.dt,20),location:'',sellerName:txt(m.name,30),details:txt(m.text,300),wt:1}));
 WT.posts=all.filter(m=>!m.re);WT.reps=new Map();all.filter(m=>m.re).sort((a,b)=>a.t-b.t).forEach(m=>{(WT.reps.get(m.re)||WT.reps.set(m.re,[]).get(m.re)).push(m)})}
async function wtLoad(){if(WT.busy||!WT.enabled)return;WT.busy=true;if(!WT.posts.length)WT.state='loading';wtRepaint();
 try{const {r,j}=await request(WT_URL+(WT.bust?'&n='+Date.now():''),{},12000);WT.bust=false;if(!r.ok||!j||!j.success)throw 0;
  if(j.enabled===false){WT.enabled=false;WT.posts=[];WT.state='ok'}else{wtParse(j);WT.state='ok'}}catch(e){WT.state='fail'}finally{WT.busy=false;wtRepaint()}}
const wtRepaint=()=>{if(view==='sell'&&sell.tab==='buy')sellList()};
function wtMenu(p){const mine=cmMine(p);
 return `<div class="cmmenu" role="menu">${mine?`${p.cl?'':`<button data-act="wtClose" data-id="${p.id}">${img('check')}<span>পেয়ে গেছি</span></button>`}<button class="red" data-act="wtDel" data-id="${p.id}">🗑<span>পোস্ট মুছুন</span></button>`:`<button class="red" data-act="wtReport" data-id="${p.id}">⚑<span>রিপোর্ট করুন</span></button>`}</div>`}
function wtRep(r){const mine=cmMine(r);
 const offer=(r.quantity||r.price)?`<span class="wtoffer">${r.quantity?`পরিমাণ ${fmt(r.quantity)}`:''}${r.quantity&&r.price?' · ':''}${r.price?`দাম ৳ ${fmt(r.price)}`:''}</span>`:'';
 return `<div class="cmrep">${cmAv(r.name,'sm')}<div class="cmrb"><div class="cmbub"><b class="nm" style="color:hsl(${chatHue(r.name)} 55% 30%)">${esc(r.name)}</b>${r.pt&&CM_TAG[r.pt]?`<em class="cmtag">${CM_TAG[r.pt]}</em>`:''}${offer}<p>${cmText(r.text)}</p></div>
 <div class="cmrm"><small>${cmAgo(r.t)}</small>${contactLine(r)}${!mine&&r.pid?`<button class="small" data-act="wtDm" data-pid="${r.pid}" data-name="${esc(r.name)}">মেসেজ</button>`:''}${mine?`<button class="small" data-act="wtDel" data-id="${r.id}">মুছুন</button>`:''}</div></div></div>`}
function wtForm(p){const u=UNITS[p.unit]||UNITS.kg,nm=wtName();
 return `<div class="card cmform wtform">${nm?'':`<input class="cnamein" data-input="wtname" maxlength="30" value="${esc(WT.cf.name)}" placeholder="আপনার নাম" aria-label="আপনার নাম">`}
 <div class="grid2"><input data-input="wtq" inputmode="decimal" value="${esc(WT.cf.q)}" placeholder="পরিমাণ (${u[0]})" aria-label="পরিমাণ"><input data-input="wtpc" inputmode="decimal" value="${esc(WT.cf.pc)}" placeholder="দাম ৳ (${u[1]})" aria-label="দাম"></div>
 <textarea class="plain" rows="2" maxlength="300" data-input="wttext" aria-label="লেখা">${esc(WT.cf.text)}</textarea>
 <div class="cmbtns"><button class="btn gold" data-act="wtSend" data-id="${p.id}" id="wtsend">${WT.sending?'পাঠানো হচ্ছে…':'জানান'}</button><button class="small" data-act="wtCancel">বাতিল</button></div>${hp}</div>`}
function wtCard(p){const reps=WT.reps.get(p.id)||[],mine=cmMine(p),open=WT.open===p.id,u=UNITS[p.unit]||UNITS.kg,tag=CM_TAG[p.pt]||'';
 const price=pos(p.price)?`৳ ${fmt(p.price)} ${u[1]} দামে`:'দর আলোচনা সাপেক্ষে';
 return `<article class="card wtp ${p.cl?'done':''}" id="wt-${p.id}"><div class="cmh">${cmAv(p.name)}<div class="cmwho"><div class="cmnm"><b class="nm">${esc(p.name)}</b>${tag?`<em class="cmtag">${tag}</em>`:''}${contactLine(p)}</div><small>${cmAgo(p.t)}</small></div><button class="cmdots" data-act="wtMenu" data-id="${p.id}" aria-label="আরও">${CMI.dots}</button>${WT.menu===p.id?wtMenu(p):''}</div>
 <div class="wtbox"><span class="wtchip ${p.cl?'ok':''}">${p.cl?'পেয়ে গেছেন':'কিনতে চাই'}</span><b class="wttl">${esc(prodName(p))} · ${fmt(p.quantity)} ${u[0]}</b><strong class="wtpr">${price}</strong>${p.details?`<p class="cmtx">${cmText(p.details)}</p>`:''}</div>
 ${p.img?`<img class="cmimg" loading="lazy" src="${esc(p.img)}" alt="ছবি">`:''}
 <div class="wtacts"><button class="cmact" data-act="wtOpen" data-id="${p.id}" aria-expanded="${open}">${CMI.cmt}<b>${reps.length?bn(reps.length)+' জন জানিয়েছেন':'কেউ জানাননি'}</b></button>${p.cl?'':mine?`<button class="btn line wtbtn" data-act="wtClose" data-id="${p.id}">পেয়ে গেছি</button>`:`<button class="btn gold wtbtn" data-act="wtAnswer" data-id="${p.id}">আমার কাছে আছে</button>`}</div>
 <small class="cmleft">আর ${bn(wtLeft(p.t))} দিন থাকবে${mine?' · আপনার পোস্ট':''}</small>
 ${open||WT.re===p.id?`<div class="cmreps">${reps.map(wtRep).join('')}${WT.re===p.id?wtForm(p):''}</div>`:''}</article>`}
function wtList(){
 const q=sell.q.trim().toLowerCase(),old=NET.wanted.data,my=myDistrict();
 const ok=i=>(sell.filter==='all'||i.product===sell.filter)&&(!sell.district||i.district===sell.district)&&(!q||`${i.location} ${i.sellerName} ${i.details}`.toLowerCase().includes(q));
 const cmp={new:(a,b)=>b.createdAt-a.createdAt,dist:(a,b)=>(b.district===my)-(a.district===my)||b.createdAt-a.createdAt,low:(a,b)=>(pos(a.price)?a.price:1e9)-(pos(b.price)?b.price:1e9)||b.createdAt-a.createdAt,qty:(a,b)=>b.quantity-a.quantity};
 const s=cmp[sell.sort]||cmp.new,posts=(WT.enabled?WT.posts:[]).filter(ok).sort(s),olds=(old||[]).filter(ok).sort(s);
 const stat=WT.state==='loading'&&!posts.length?'<div class="skel" aria-busy="true" aria-label="পোস্ট আনা হচ্ছে"><i></i><i></i><i></i></div>':WT.state==='fail'&&!WT.posts.length?'<button class="rtdot" data-act="wtRetry" aria-label="আবার আনুন">↻ আবার আনুন</button>':'';
 const empt=!posts.length&&!olds.length&&WT.state!=='loading'&&NET.wanted.state!=='loading';
 fill('#dyn',stat+posts.map(wtCard).join('')+olds.map(typeof adPost==='function'?adPost:adCard).join('')+(empt?empty('cart',(WT.posts.length||(old||[]).length)?'এই বাছাইয়ে কোনো পোস্ট নেই।':'এখনো কেউ কিনতে চান বলে জানাননি।'):''))}

// ---------- compose ----------
const wdOpt=(l,sel)=>l.map(([v,t])=>`<option value="${v}" ${v===sel?'selected':''}>${t}</option>`).join('');
const wdField=(k,label,extra='')=>`<label for="w-${k}">${label}</label><input id="w-${k}" data-input="wd" data-k="${k}" value="${esc(WD[k]||'')}" ${extra}>`;
V.wpost=()=>{WD=WD||wtBlank();return head('কিনতে চাই','tag','sell')+`<main><div class="card">
 ${wtName()?'':wdField('name','আপনার নাম *','maxlength="30" autocomplete="name"')}
 <label for="w-product">কী কিনতে চান? *</label><select id="w-product" data-change="wd" data-k="product">${wdOpt(PRODUCTS.map(p=>[p[0],p[3]]),WD.product)}</select>
 <div id="wcustom" ${WD.product==='other'?'':'hidden'}>${wdField('customName','পণ্যের নাম','maxlength="40" placeholder="যেমন: কবুতর, কোয়েল"')}</div>
 <div class="grid2"><div>${wdField('quantity','পরিমাণ *','inputmode="decimal"')}</div><div><label for="w-unit">একক *</label><select id="w-unit" data-change="wd" data-k="unit">${wdOpt(Object.entries(UNITS).map(([k,u])=>[k,u[0]]),WD.unit)}</select></div></div>
 ${wdField('price','কত দামে কিনবেন ৳ (ফাঁকা = আলোচনা সাপেক্ষে)','inputmode="decimal"')}
 <label for="w-district">জেলা *</label><select id="w-district" data-change="wd" data-k="district">${districtOptions(WD.district,'জেলা বেছে নিন')}</select>
 <label for="w-details">কী লাগবে, বিস্তারিত লিখুন</label><textarea id="w-details" class="plain" data-input="wd" data-k="details" maxlength="300" placeholder="যেমন: ১.৮ কেজির মতো ওজন, কাল সকালে লাগবে">${esc(WD.details)}</textarea>
 <input id="wphoto" class="phin" type="file" accept="image/*" data-change="wphoto"><label class="photobtn" for="wphoto">${svg('camera')} ছবি দিন (ইচ্ছা হলে)</label><div id="wpreview">${wdPreview()}</div>${hp}</div>
 <div id="err" class="card warn" hidden role="alert"></div><button class="btn gold" data-act="wtPost" id="wgo">পোস্ট করুন</button></main>`};
const wdPreview=()=>WD&&WD.photo?`<div class="preview"><img src="${esc(WD.photo)}" alt="বাছাই করা ছবি"><button class="small" data-act="wtDrop">ছবি সরান</button></div>`:'';
LOAD.wpost=()=>{WDopened=Date.now()};
Object.assign(INPUT,{wd(el){if(WD)WD[el.dataset.k]=el.value},wtq(el){WT.cf.q=el.value},wtpc(el){WT.cf.pc=el.value},wttext(el){WT.cf.text=el.value},wtname(el){WT.cf.name=el.value}});
Object.assign(CHANGE,{wd(el){if(!WD)return;WD[el.dataset.k]=el.value;if(el.dataset.k==='product'){const c=$('#wcustom');if(c)c.hidden=el.value!=='other'}},
 async wphoto(el){const f=el.files&&el.files[0];el.value='';if(!f||!WD)return;
  try{let u=await shrink(f,900,.7);if(u.length>540000)u=await shrink(f,700,.55);if(u.length>540000)return toast('ছবিটি অনেক বড়, অন্য ছবি দিন');WD.photo=u;fill('#wpreview',wdPreview())}catch(e){toast('ছবিটি পড়া যায়নি, অন্য ছবি দিন')}}});
const wtAuth=()=>(typeof ptAuth==='function'&&ptAuth()?{gid:ptAuth().id,gauth:ptAuth().auth}:{});
const wtOne=id=>WT.posts.find(x=>x.id===id);

// ---------- hooks into the sell screen (market.js) ----------
{const l0=LOAD.sell;LOAD.sell=()=>{l0();if(sell.tab==='buy')wtLoad()}}
{const s0=A.stab;A.stab=e=>{s0(e);const lb=document.querySelector('.laybar');if(lb)lb.hidden=sell.tab==='buy';const rt=document.querySelector('[data-key=wanted],[data-key=market]');if(rt)rt.dataset.act=sell.tab==='buy'?'wtRetry':'retry';if(sell.tab==='buy')wtLoad()}}
{const n0=A.newAd;A.newAd=e=>{if(e.dataset.id==='buy'){WD=wtBlank();go('wpost');return}n0(e)}}
Object.assign(A,{
 wtRetry(){WT.bust=true;WT.state='idle';need('wanted',{force:true});wtLoad()},
 wtOpen(e){WT.open=WT.open===e.dataset.id?'':e.dataset.id;if(WT.re&&WT.re!==WT.open)WT.re='';wtRepaint()},
 wtAnswer(e){WT.open=e.dataset.id;WT.re=e.dataset.id;WT.cf={q:'',pc:'',text:wtDefaultText,name:''};wtRepaint();const t=document.querySelector('.wtform textarea');if(t)t.focus()},
 wtCancel(){WT.re='';wtRepaint()},
 wtMenu(e){WT.menu=WT.menu===e.dataset.id?'':e.dataset.id;wtRepaint()},
 wtDrop(){WD.photo='';fill('#wpreview','')},
 wtDm(e){if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন');DM.to={id:e.dataset.pid,n:e.dataset.name||'ইউজার'};DM.re='';DM.reText='';go('dmw')},
 async wtPost(){if(posting)return;const d=WD,name=(wtName()||d.name||'').trim();
  if(name.length<2)throw 'আপনার নাম লিখুন';if(badName(name))throw 'নামে "এডমিন" বা "admin" চলবে না';
  const quantity=Number(en(d.quantity||''));if(!(quantity>=1))throw 'পরিমাণ লিখুন';
  const price=en(d.price||'');if(price&&!(Number(price)>=0))throw 'দামে শুধু সংখ্যা লিখুন';
  if(!d.district)throw 'জেলা বেছে নিন';if(d.product==='other'&&(d.customName||'').trim().length<2)throw 'পণ্যের নাম লিখুন';
  posting=true;const b=$('#wgo');b.disabled=true;b.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
  const r=await postJSON(WT_URL,{name,text:d.details||'',pr:d.product,cn:d.customName||'',q:quantity,u:d.unit,pc:price,dt:d.district,ph:myContact().ph,img:d.photo||'',dev:cmDev(),...wtAuth(),website:$('#hp')?.value||''},40000);
  posting=false;
  if(r.ok){try{localStorage.setItem('fn_chat_name',name);if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(e){}
   WD=null;WT.open=r.id||'';WT.bust=true;WT.state='idle';sell.tab='buy';go('sell');wtLoad();toast('পোস্ট হয়ে গেছে, ১৫ দিন থাকবে');return}
  if(view==='wpost'&&b.isConnected){b.disabled=false;b.textContent='পোস্ট করুন';showError(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}else toast(r.error||'পাঠানো যায়নি')},
 async wtSend(e){if(WT.sending)return;const id=e.dataset.id,p=wtOne(id);if(!p)return;const name=(wtName()||WT.cf.name||'').trim(),text=WT.cf.text.trim();
  if(name.length<2)throw 'আপনার নাম লিখুন';if(badName(name))throw 'নামে "এডমিন" বা "admin" চলবে না';if(text.length<3)throw 'কিছু লিখুন (অন্তত ৩ অক্ষর)';
  const q=en(WT.cf.q||''),pc=en(WT.cf.pc||'');if((q&&!(Number(q)>=0))||(pc&&!(Number(pc)>=0)))throw 'পরিমাণ ও দামে শুধু সংখ্যা লিখুন';
  WT.sending=true;const b=$('#wtsend');if(b){b.disabled=true;b.textContent='পাঠানো হচ্ছে…'}
  const r=await postJSON(WT_URL,{name,text,re:id,q,pc,dt:myContact().dt,ph:myContact().ph,dev:cmDev(),...wtAuth(),website:$('#hp')?.value||''},30000);
  WT.sending=false;
  if(!r.ok){wtRepaint();return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}
  try{localStorage.setItem('fn_chat_name',name);if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(x){}
  WT.re='';WT.open=id;WT.bust=true;WT.state='idle';await wtLoad();toast('আপনার উত্তর পাঠানো হয়েছে')},
 wtClose(e){const id=e.dataset.id;WT.menu='';askYesNo('wtclose'+id,{title:'পেয়ে গেছেন?',text:'পোস্টটি বন্ধ হবে, আর কেউ উত্তর দিতে পারবে না।',yes:'হ্যাঁ, পেয়ে গেছি',no:'না, থাকুক'},async()=>{
  const r=await postJSON(WT_URL,{action:'close',id,dev:cmDev()},12000);if(!r.ok)return toast(r.error||'করা যায়নি');
  const p=wtOne(id);if(p)p.cl=1;wtRepaint();toast('পোস্ট বন্ধ হয়েছে')})},
 wtDel(e){const id=e.dataset.id;WT.menu='';const isPost=!!wtOne(id);
  askYesNo('wtdel'+id,{title:isPost?'পোস্ট মুছবেন?':'উত্তর মুছবেন?',text:isPost?'পোস্ট ও তার সব উত্তর মুছে যাবে।':'আপনার উত্তরটি মুছে যাবে।',yes:'হ্যাঁ, মুছুন',no:'না, থাকুন',danger:true},async()=>{
  const r=await postJSON(WT_URL,{action:'del',id,dev:cmDev()},12000);if(!r.ok)return toast(r.error||'মোছা যায়নি');
  WT.posts=WT.posts.filter(x=>x.id!==id);WT.reps.delete(id);WT.reps.forEach((l,k)=>WT.reps.set(k,l.filter(x=>x.id!==id)));wtRepaint();toast('মুছে গেছে')})},
 async wtReport(e){const id=e.dataset.id;WT.menu='';const r=await postJSON(WT_URL,{action:'report',id,dev:cmDev()},12000);toast(r.ok?'রিপোর্ট পাঠানো হয়েছে, ধন্যবাদ':(r.error||'পাঠানো যায়নি'));wtRepaint()}
});
