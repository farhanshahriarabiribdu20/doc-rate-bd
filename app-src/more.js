// রোগ শনাক্তকরণ ও সমাধান (two steps, as in the design), বই, যোগাযোগ and the Android back button.
// ---------- রোগে সাহায্য: the website's disease guide data and rules (src/data/diseases.js) ----------
const HBIRDS=[['ব্রয়লার','broiler'],['কালার বার্ড','color'],['সোনালী','sonali'],['কক','sonali'],['লেয়ার','layer'],['ফাওমি','fayoumi'],['দেশি','desi'],['হাঁস','']];
// photos: only while this screen is used, never stored. ai = the answer for them (api/_photodx.js), aiSel = the signs it ticked
const health={bird:-1,age:'',sel:new Set(),shown:false,open:'',photos:[],vid:null,vb:false,note:'',ai:null,aiSel:[],busy:false,on:null,pre:false,no:[],skip:[],qn:0};
const HXMAX=3,HXNOTE=600,HXLV={3:'বেশি মিল',2:'মাঝারি মিল',1:'কম মিল'};
// the farmer's only running batch: bird and age are known already
function hPre(){if(health.pre||health.bird>=0)return;health.pre=true;const l=db.batches.filter(b=>!b.closed&&stats(b).live>0);if(l.length!==1)return;const i=HBIRDS.findIndex(b=>b[0]===l[0].bird);if(i<0)return;health.bird=i;if(!health.age)health.age=String(stats(l[0]).age)}
// pictures, one video and the farmer's own words; the words' box is never redrawn while he types (hxPaint)
const hxTile=(u,t,act,l,v)=>`<div${v?' class="hxv"':''}><img src="${esc(u)}" alt="${t}">${v?`<i>${svg('video')}</i>`:''}<button data-act="${act}" ${l} aria-label="${t} সরান">${IC_X}</button></div>`;
const hxMed=()=>{const p=health.photos,v=health.vid;return `${p.length||v?`<div class="chthumbs">${p.map((u,i)=>hxTile(u,'ছবি '+bn(i+1),'hxDrop',`data-i="${i}"`)).join('')}${v?hxTile(v[0],'ভিডিও','hxDropV','',1):''}</div>`:''}
<div class="hxad">${p.length<HXMAX?`<label class="photobtn hxp" for="hxf">${svg('camera')}${p.length?`আরও ছবি (${bn(p.length)}/${bn(HXMAX)})`:'ছবি দিন'}</label>`:''}${v?'':health.vb?'<span class="photobtn hxp"><i class="hxspin"></i> ভিডিও পড়া হচ্ছে…</span>':`<label class="photobtn hxp" for="hxvf">${svg('video')}ভিডিও দিন</label>`}</div>`};
const hxBtn=()=>`<button class="btn gold" data-act="hxGo" ${health.busy||health.vb?'disabled':''}>${health.busy?'<i class="hxspin"></i> বিশ্লেষণ চলছে…':'বিশ্লেষণ করুন'}</button>`;
const hxBox=()=>health.on===false?'':`<div class="card hxc"><b class="hxt">ছবি, ভিডিও বা লিখে রোগ দেখুন</b><p class="hxh">পায়খানা, মুখ-চোখ, পা বা মরা মুরগি কাটা অঙ্গ: কাছ থেকে, আলোতে</p>
<input id="hxf" class="phin" type="file" accept="image/*" multiple data-change="hxf"><input id="hxvf" class="phin" type="file" accept="video/*" data-change="hxvf"><div id="hxm">${hxMed()}</div>
<label class="hxnl" for="hxn">কী হয়েছে, নিজের ভাষায় লিখুন</label><textarea id="hxn" data-input="hxn" rows="3" maxlength="${HXNOTE}" placeholder="যেমন: ৩ দিন ধরে ঝিমাচ্ছে, খাবার কম খায়, শ্বাসে ঘড়ঘড় শব্দ, আজ ৫টা মরেছে">${esc(health.note)}</textarea><div id="hxg">${hxBtn()}</div></div>`;
const hxPaint=()=>{if(health.on===false||!$('#hxm'))return fill('#hxbox',hxBox());fill('#hxm',hxMed());fill('#hxg',hxBtn())};
// 4 sharp still frames of a video, cut on the phone: the video itself is never sent (a weak net, and the AI reads pictures only)
const hxWait=(el,ev,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>end(no),ms),end=f=>{clearTimeout(t);el.removeEventListener(ev,y);el.removeEventListener('error',n);f()},y=()=>end(ok),n=()=>end(no);el.addEventListener(ev,y);el.addEventListener('error',n)});
async function hxFrames(file){const v=document.createElement('video'),url=URL.createObjectURL(file);v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';
 try{const meta=hxWait(v,'loadedmetadata',15000);v.src=url;v.load();await meta;
  if(!v.videoWidth)throw 0;let len=v.duration;
  if(!Number.isFinite(len)){const d=hxWait(v,'seeked',8000);v.currentTime=1e6;await d;len=Number.isFinite(v.duration)?v.duration:v.currentTime} // recorded without a length
  if(!(len>0))throw 0;
  const draw=(side)=>{const k=Math.min(1,side/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(v.videoWidth*k));c.height=Math.max(1,Math.round(v.videoHeight*k));c.getContext('2d',{willReadFrequently:true}).drawImage(v,0,0,c.width,c.height);return c};
  const sharp=()=>{const c=draw(160),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,w=c.width*4;let e=0,l=0,n=0;for(let i=w;i<d.length-4;i+=8){const g=d[i]+2*d[i+1]+d[i+2];e+=Math.abs(g-d[i+4]-2*d[i+5]-d[i+6])+Math.abs(g-d[i-w]-2*d[i-w+1]-d[i-w+2]);l+=g;n++}l/=n*4;return l<14?0:e/n}; // edges; a black frame = 0
  const jpg=()=>{let u='';for(const [s,q] of [[760,.6],[640,.55],[560,.45],[440,.4]]){u=draw(s).toDataURL('image/jpeg',q);if(u.length<=90000)break}return u.length<=90000?u:''};
  const out=[],end=Date.now()+40000;
  for(let p=0;p<4;p++){let best=-1,pic='';for(let j=0;j<3;j++){if(Date.now()>end&&out.length)break;const s=hxWait(v,'seeked',6000);v.currentTime=Math.min(Math.max(0,len-.05),len*(p*3+j+.5)/12);try{await s}catch(e){continue}
    await new Promise(r=>setTimeout(r,40));const q=sharp();if(q>best&&q>0){const u=jpg();if(u){best=q;pic=u}}}if(pic&&!out.includes(pic))out.push(pic)}
  if(!out.length)throw 0;return out}
 finally{v.removeAttribute('src');v.load();URL.revokeObjectURL(url)}}
const hCount=g=>g.items.filter(([k])=>health.sel.has(k)).length;
const hGroup=(g,i)=>{const n=hCount(g);return `<details class="card hgrp" ${n||(!i&&!health.sel.size)?'open':''}><summary>${g.title}<em class="hgn" data-g="${i}" ${n?'':'hidden'}>${bn(n)}</em></summary><div class="grid2">${g.items.map(([k,l])=>`<button class="small ${health.sel.has(k)?'on':''}" data-act="hsym" data-id="${k}" aria-pressed="${health.sel.has(k)}">${l}</button>`).join('')}</div></details>`};
const hGroups=()=>DIS.SYMPTOM_GROUPS.map(hGroup).join('');
const hxOld=()=>{const l=store('fn_dx',[]);return Array.isArray(l)?l.filter(x=>x&&x.ai&&Array.isArray(x.sel)&&HBIRDS[x.b]):[]};
const hxList=()=>{const l=hxOld();return l.length?`<details class="card hgrp"><summary>আগের বিশ্লেষণ<em class="hgn">${bn(l.length)}</em></summary>${l.map((x,i)=>`<button class="hxo" data-act="hxOpen" data-i="${i}"><b>${HBIRDS[x.b][0]}${x.age?', '+bn(x.age)+' দিন':''}</b><small>${esc(x.top||'রোগের লক্ষণ চোখে পড়েনি')} · ${whenAt(x.t)}</small></button>`).join('')}</details>`:''};
V.health=()=>{hPre();return head('রোগ শনাক্তকরণ ও সমাধান','steth','home','')+`<main>
<div class="card hxw"><div><label for="hbird">কোন পাখি?</label><select id="hbird" data-change="hbird"><option value="-1">বেছে নিন</option>${HBIRDS.map((b,i)=>`<option value="${i}" ${health.bird===i?'selected':''}>${b[0]}</option>`).join('')}</select></div>
<div><label for="hage">বয়স (দিন)</label><input id="hage" data-input="hage" value="${esc(health.age)}" inputmode="numeric" maxlength="4" placeholder="না জানলে ফাঁকা"></div></div>
<div id="hxbox">${hxBox()}</div>
<h2>কী কী দেখছেন?</h2><div id="hgroups" class="stack">${hGroups()}</div>
<button class="btn gold" data-act="hshow">সম্ভাব্য রোগ দেখুন</button><div id="halert"></div><div id="dyn" class="stack"></div><div id="hxold">${hxList()}</div>
<div class="card warn dis-note">${DIS.DISCLAIMER}</div></main>`};
LOAD.health=async()=>{if(health.on!==null)return;try{const {r,j}=await request('/api/rate-submissions?dx=1',{},12000);if(r.ok&&typeof j?.enabled==='boolean'&&health.on!==j.enabled){health.on=j.enabled;if(view==='health')hxPaint()}}catch(e){}};
// what to do about one disease (also on the search result's own screen)
// medicines of one disease: generic name, the brands sold in Bangladesh, warnings; never a dose (DIS.rxOf)
const rxHtml=(d,type,weak)=>{const r=DIS.rxOf(d.id,type);return `<div class="dxm"><b class="dxmt">💊 ওষুধ</b>${weak?'<p class="dxmw">মিল কম। আগে রোগ নিশ্চিত করুন, তারপর ওষুধ।</p>':''}${r.virus?'<p class="dxmw">এটা ভাইরাসের রোগ, অ্যান্টিবায়োটিকে সারে না।</p>':''}${r.groups.map(g=>`<h4>${g.t}</h4>${g.items.map(x=>`<div class="dxmi"><b>${x.n}</b>${x.ab?'<em>অ্যান্টিবায়োটিক, ভেটের প্রেসক্রিপশনে</em>':''}${x.b.length?`<span>${x.b.join(' · ')}</span>`:''}${x.egg?'<i>ডিম পাড়া মুরগিতে দেবেন না</i>':''}${x.w?`<i>${x.w}</i>`:''}</div>`).join('')}`).join('')}${r.notes.length?`<ul>${r.notes.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}<p class="mut">${DIS.MED_NOTE}</p></div>`};
const disBody=(d,type='',weak=false)=>`<div class="dbody"><p>${d.what}</p><b>এখন কী করবেন</b><ul>${d.todo.map(t=>`<li>${t}</li>`).join('')}</ul>${rxHtml(d,type,weak)}<b>🌿 প্রাকৃতিক ও সহায়ক যত্ন</b><ul>${(d.natural||[]).map(t=>`<li>${t}</li>`).join('')}</ul><b>ভবিষ্যতে ঠেকাতে</b><p>${d.prevent}</p></div>`;
const hxKeys=(t,l,more='')=>l.length||more?`<div class="card"><b>${t}</b><div class="hxs">${l.map(k=>{const on=health.sel.has(k);return `<button class="${on?'on':''}" data-act="hxSign" data-id="${k}" aria-pressed="${on}">${on?'✓ ':''}${DIS.SYMPTOM_LABEL[k]}</button>`}).join('')}</div>${more}${l.length?'<p class="mut">ভুল মনে হলে চেপে বাদ দিন।</p>':''}</div>`:'';
const hxSeen=()=>{const a=health.ai;if(!a)return '';
 if(a.kind==='other')return '<div class="card warn">এটা মুরগি বা পায়খানার ছবি মনে হচ্ছে না। কাছ থেকে পরিষ্কার ছবি দিন।</div>'+hxKeys('আপনার লেখা থেকে',a.told||[]);
 const poor=a.poor?'<p class="late">⚠️ ছবি ঝাপসা বা অন্ধকার। কাছ থেকে, আলোতে আবার তুললে ধারণা ভালো হবে।</p>':'';
 if(a.healthy)return `<div class="card"><b>ছবিতে রোগের লক্ষণ চোখে পড়েনি</b>${poor}<p>মুরগি অসুস্থ মনে হলে উপরে লক্ষণ বেছে নিন বা ভেটকে দেখান।</p></div>`;
 const told=hxKeys('আপনার লেখা থেকে',a.told||[]);
 return (a.kind==='text'?'':hxKeys('ছবিতে যা দেখা গেছে',a.signs,(a.signs.length?'':'<p>আলাদা কোনো লক্ষণ ধরা পড়েনি</p>')+poor))+told};
const hDanger=()=>!!health.ai&&!health.ai.poor&&health.ai.dis.some(d=>d.p>=40&&DIS.DISEASES.find(x=>x.id===d.id)?.danger);
const hType=()=>health.bird<0?'':HBIRDS[health.bird][1];
const hList=()=>{const sel=[...health.sel],age=Number(en(health.age))||0;return health.ai&&health.ai.dis.length?DIS.photoRank(health.ai.dis,sel,hType(),age,health.ai.poor,health.no):DIS.diagnose(sel,hType(),age,5,health.no)};
// one yes / no question at a time: the sign that separates the likely diseases best; every answer ranks the list again (at most HQMAX)
const HQMAX=5;
const hqReset=()=>{health.no=[];health.skip=[];health.qn=0};
const hqNext=res=>health.qn>=HQMAX?'':DIS.askNext(res,[...health.sel,...health.no,...health.skip]);
const hqBox=res=>{const k=hqNext(res);return k?`<div class="card hq"><small>নিশ্চিত হতে প্রশ্ন ${bn(health.qn+1)}/${bn(HQMAX)}</small><b>${k.startsWith('pm_')?'মরা মুরগি কেটে দেখলে: ':''}${DIS.SYMPTOM_LABEL[k]}?</b><div>${[['y','হ্যাঁ'],['n','না'],['s','জানি না']].map(([v,l])=>`<button data-act="hq" data-id="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`:''};
const hqTop=()=>{health.open=hList()[0]?.id||''};
function healthResult(){
 const sel=[...health.sel],ai=health.ai;
 fill('#halert',DIS.isEmergency(sel)||hDanger()?'<div class="card warn" role="alert"><b>🚨 জরুরি, দেরি করবেন না</b><br>এখনই ভেট বা কোম্পানির টেকনিক্যাল অফিসারকে ডাকুন। অসুস্থ ও মরা মুরগি অন্য শেডে নেবেন না, মরা মুরগি গর্তে পুঁতুন। বাইরের লোক ও গাড়ি ঢোকা বন্ধ করুন, মুরগি বা ডিম বিক্রি করবেন না। একসাথে অনেক মরলে উপজেলা প্রাণিসম্পদ অফিসে জানান।</div>':'<div class="card warn"><b>বিপদ সতর্কতা</b><br>হঠাৎ অনেক মুরগি মরলে দেরি না করে উপজেলা প্রাণিসম্পদ অফিস বা ভেটকে জানান। মরা মুরগি বিক্রি করবেন না।</div>');
 if(!health.shown)return fill('#dyn','');
 if(!hType())return fill('#dyn','<div class="card">হাঁসের তথ্য এই গাইডে এখনো নেই। ভেট বা উপজেলা প্রাণিসম্পদ অফিসে দেখান।</div>');
 if(ai&&!sel.length&&!ai.dis.length)return fill('#dyn',hxSeen());
 const res=hList(),fb=ai&&ai.id?hxOld().find(x=>x.ai.id===ai.id)?.fb:0;
 fill('#dyn',hxSeen()+hqBox(res)+(res.length?`<h2>সম্ভাব্য সমস্যা (বেশি মিল আগে)</h2>`+(ai?'<p class="hxn">এআই-এর ধারণা, নিশ্চিত রোগ নির্ণয় নয়। ভেট দেখিয়ে নিশ্চিত হোন।</p>':'')+res.map((d,i)=>`<div class="card"><button class="dhead" data-act="hopen" data-id="${d.id}" aria-expanded="${health.open===d.id}"><b class="rank">${bn(i+1)}</b><span><b>${d.name}${d.danger?' <em class="newb">দ্রুত ছড়ায়</em>':''}</b><small>${d.alt}</small>${d.lv?`<em class="hxl l${d.lv}">${HXLV[d.lv]}</em>`:''}${d.matched.length?`<small>${bn(d.matched.length)}টি লক্ষণ মিলেছে: ${d.matched.map(k=>DIS.SYMPTOM_LABEL[k]).join(', ')}</small>`:''}${d.ageNote?`<small class="late">⚠️ ${bn(d.ageNote)}</small>`:''}</span><b class="chev">${health.open===d.id?'▴':'▾'}</b></button>${health.open===d.id?disBody(d,hType(),d.lv===1||(!d.lv&&d.matched.length<3)):''}</div>`).join('')
  +`<button class="btn line" data-act="hxShare">ভেট বা টেকনিক্যাল অফিসারকে পাঠান</button>`+(ai&&ai.id?`<div class="card hxfb"><b>ভেট দেখানোর পর: মিলেছে?</b><div class="grid2"><button class="small ${fb===1?'on':''}" data-act="hxFb" data-v="1" aria-pressed="${fb===1}">মিলেছে</button><button class="small ${fb===2?'on':''}" data-act="hxFb" data-v="0" aria-pressed="${fb===2}">মেলেনি</button></div></div>`:'')
 :ai&&(ai.kind==='other'||ai.healthy)?'':'<div class="card">এই লক্ষণ দিয়ে নির্দিষ্ট কোনো সমস্যা মেলানো গেল না। আরও লক্ষণ বেছে নিন, অথবা সরাসরি ডাক্তারকে দেখান।</div>'));
}
PART.health=healthResult;
const hxClear=()=>{health.aiSel.forEach(k=>health.sel.delete(k));health.aiSel=[];health.ai=null;hqReset()};
const hxTop=()=>$('#halert')?.scrollIntoView({block:'start'});
Object.assign(INPUT,{hxn(el){health.note=el.value},hage(el){health.age=el.value;if(health.shown)healthResult()}});
const mark=(el,on)=>{el.classList.toggle('on',on);el.setAttribute('aria-pressed',String(on))};
// one sign on or off, everywhere it is shown (the folds are not redrawn, so they stay as the farmer left them)
function hToggle(k){health.no=health.no.filter(x=>x!==k);health.sel.has(k)?health.sel.delete(k):health.sel.add(k);const on=health.sel.has(k),b=document.querySelector(`[data-act=hsym][data-id="${k}"]`);if(b)mark(b,on);
 DIS.SYMPTOM_GROUPS.forEach((g,i)=>{const e=document.querySelector(`.hgn[data-g="${i}"]`),n=hCount(g);if(e){e.hidden=!n;e.textContent=bn(n)}});healthResult()}
Object.assign(CHANGE,{
 hbird(el){health.bird=Number(el.value);hqReset();if(health.shown&&hType())hqTop();healthResult()},
 async hxf(el){const fs=[...el.files];el.value='';let bad=false;if(fs.length>HXMAX-health.photos.length)toast(`একবারে ${bn(HXMAX)}টি ছবি`);
  for(const f of fs){if(health.photos.length>=HXMAX)break;try{let u='';for(const [s,q] of [[1000,.75],[900,.65],[760,.6],[640,.5]]){u=await shrink(f,s,q);if(u.length<=190000)break}if(u.length>190000)throw 0;if(health.photos.length<HXMAX)health.photos.push(u)}catch(e){bad=true}}
  if(bad)toast('ছবিটি পড়া যায়নি, অন্য ছবি দিন');hxPaint()},
 async hxvf(el){const f=el.files[0];el.value='';if(!f||health.vb)return;health.vb=true;hxPaint();try{health.vid=await hxFrames(f)}catch(e){toast('ভিডিওটি পড়া যায়নি, অন্য ভিডিও বা ছবি দিন')}health.vb=false;hxPaint()}
});
Object.assign(A,{
 hsym(e){hToggle(e.dataset.id)},
 hxSign(e){hToggle(e.dataset.id)},
 hshow(){if(health.bird<0)throw 'আগে কোন পাখি তা বেছে নিন';if(!health.ai&&health.note.trim())for(const k of chSigns(health.note))if(!health.sel.has(k))hToggle(k);if(!health.sel.size&&!health.ai)throw 'কী দেখছেন তা বেছে নিন';health.shown=true;hqReset();if(hType())hqTop();healthResult();hxTop()},
 hq(e){const {id,v}=e.dataset;health.qn++;if(v==='n')health.no.push(id);else if(v==='s')health.skip.push(id);else hToggle(id);hqTop();healthResult();const k=health.ai?.id;if(k)keep('fn_dx',hxOld().map(x=>x.ai.id===k?{...x,sel:[...health.sel],no:health.no,skip:health.skip,qn:health.qn,top:hList()[0]?.name||x.top}:x))},
 hopen(e){health.open=health.open===e.dataset.id?'':e.dataset.id;healthResult()},
 hxDrop(e){if(health.busy)return;health.photos.splice(Number(e.dataset.i),1);hxPaint()},
 hxDropV(){if(health.busy)return;health.vid=null;hxPaint()},
 async hxGo(){if(health.busy||health.vb)return;const note=health.note.trim(),pics=health.photos.length||health.vid;if(!pics&&note.length<8)return toast(note?'আরেকটু বিস্তারিত লিখুন':'ছবি বা ভিডিও দিন, অথবা সমস্যাটা লিখুন');if(health.bird<0)return toast('আগে কোন পাখি তা বেছে নিন');if(!hType())return toast('হাঁসের রোগ এখনো দেখা যায় না');const a=dmAuth();if(!a)return toast('আগে প্রোফাইলে লগইন করুন'),A.pfOpen();
  hxClear();const b=health.bird,age=en(health.age);health.busy=true;health.shown=false;health.open='';if(view==='health'){fill('#hgroups',hGroups());healthResult()}hxPaint();
  const r=await postJSON('/api/rate-submissions?dx=1',{imgs:health.photos,vid:health.vid||[],note,bird:HBIRDS[b][1],age,sx:[...health.sel],dt:myDistrict(),gid:a.id,gauth:a.auth},75000);
  health.busy=false;
  if(!r.ok||!Array.isArray(r.signs)||!Array.isArray(r.dis)){hxPaint();return toast(r.error||'নেট সমস্যা, আবার চাপুন')}
  health.ai={id:r.id,kind:r.kind,poor:!!r.poor,healthy:!!r.healthy,signs:r.signs.filter(k=>DIS.SYMPTOM_LABEL[k]),told:(r.told||[]).filter(k=>DIS.SYMPTOM_LABEL[k]),note,dis:r.dis};
  health.aiSel=[...health.ai.signs,...health.ai.told].filter(k=>!health.sel.has(k));health.aiSel.forEach(k=>health.sel.add(k));health.shown=true;hqTop();
  if(r.kind!=='other'||health.ai.told.length)keep('fn_dx',[{t:Date.now(),b,age,ai:health.ai,sel:[...health.sel],top:hList()[0]?.name||'',fb:0},...hxOld()].slice(0,8));
  if(view!=='health')return toast('বিশ্লেষণ শেষ, রোগ শনাক্তকরণে দেখুন');
  hxPaint();fill('#hgroups',hGroups());fill('#hxold',hxList());healthResult();hxTop()},
 hxOpen(e){const x=hxOld()[Number(e.dataset.i)];if(!x||health.busy)return;Object.assign(health,{bird:x.b,age:String(x.age||''),sel:new Set(x.sel),aiSel:[...(x.ai.signs||[]),...(x.ai.told||[])],ai:x.ai,photos:[],vid:null,note:x.ai.note||'',shown:true,no:x.no||[],skip:x.skip||[],qn:x.qn||0});hqTop();render();hxTop()},
 async hxFb(e){const id=health.ai?.id,a=dmAuth(),v=Number(e.dataset.v);if(!id||!a)return;const r=await postJSON('/api/rate-submissions?dx=1',{action:'fb',id,v,gid:a.id,gauth:a.auth});if(!r.ok)return toast(r.error||'নেট সমস্যা, আবার চাপুন');
  keep('fn_dx',hxOld().map(x=>x.ai.id===id?{...x,fb:v?1:2}:x));if(view==='health')healthResult();toast('ধন্যবাদ')},
 hxShare(){const res=hList(),s=[...health.sel].map(k=>DIS.SYMPTOM_LABEL[k]);fnShareText(`🐔 আমার মুরগির সমস্যা\nপাখি: ${HBIRDS[health.bird][0]}${en(health.age)?`, বয়স ${bn(en(health.age))} দিন`:''}${myDistrict()?`\nজেলা: ${myDistrict()}`:''}\n\nযা দেখা যাচ্ছে:\n${s.map(x=>'• '+x).join('\n')}${health.no.length?`\n\nযা নেই:\n${health.no.map(k=>'• '+DIS.SYMPTOM_LABEL[k]).join('\n')}`:''}${health.note.trim()?`\n\nবিবরণ: ${health.note.trim()}`:''}\n\nঅ্যাপের ধারণা (নিশ্চিত নয়): ${res.slice(0,3).map(d=>d.name).join(', ')}\n\nকী করব জানাবেন।\n\nফসল নেক্সা অ্যাপ: ${PLAYLINK}`)}
});

// ---------- বই ----------
// book list: three looks of the same cards (CSS only, .bkv-*), the choice stays on the phone
const BKVIEWS=[['card','কার্ড'],['grid','গ্রিড'],['list','তালিকা']];
let bkView=store('fn_app_book_view','card');if(!BKVIEWS.some(l=>l[0]===bkView))bkView='card';
V.books=()=>head('বই','books','home','বিনামূল্যে পিডিএফ')+`<main><div id="pbl" class="stack"></div><div class="laybar" role="group" aria-label="দেখার ধরন"><span>দেখার ধরন</span>${BKVIEWS.map(l=>`<button class="small ${bkView===l[0]?'on':''}" data-act="bkview" data-id="${l[0]}" aria-pressed="${bkView===l[0]}">${l[1]}</button>`).join('')}</div><div id="dyn" class="stack bkv-${bkView}"></div></main>`;
A.bkview=e=>{bkView=e.dataset.id;keep('fn_app_book_view',bkView);document.querySelectorAll('[data-act=bkview]').forEach(b=>{const on=b===e;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});const d=$('#dyn');if(d)d.className='stack bkv-'+bkView};
const sizeText=kb=>!kb?'':kb>=1024?bn((kb/1024).toFixed(1))+' MB':bn(Math.round(kb))+' KB';
// a book that is built into the app (bookread.js) opens here; the others are still a PDF file
PART.books=()=>{const l=NET.books.data,ks=(l||[]).map(b=>bkKey(b.title)),own=Object.keys(BKS).filter(k=>!ks.includes(k)&&(l||NET.books.state!=='loading')).sort((a,b)=>(BKS[b].t0||0)-(BKS[a].t0||0));
 const rd=(k,id)=>`<button class="btn" data-act="readBook" data-k="${k}" data-id="${id||''}">পড়ুন</button>`;
 const rn=(k,d)=>{const n=(BKOWN[BKS[k].soc]||0)+(d||0);return n?bn(n)+' জন পড়েছেন':''};
 fill('#dyn',status('books','বই')+own.map(k=>`<article class="card book"><div class="cover" data-act="readBook" data-k="${k}">${BKS[k].cov?`<img${BKS[k].lg?'':' class="bkcv"'} src="${IMG[BKS[k].cov]}" alt="">`:img('books')}</div><div><b>${esc(BKS[k].t)}${bkNew(BKS[k].t0)}</b><p>${esc(BKS[k].sub)}</p><small>${rn(k)}</small></div>${rd(k)}${bkSoc('',k)}</article>`).join('')+(l?l.map((b,i)=>`<article class="card book"><div class="cover" data-act="${ks[i]?'readBook':'getBook'}" data-k="${ks[i]}" data-id="${b.id}">${b.cover?`<img src="${esc(b.cover)}" alt="" loading="lazy">`:img('books')}</div><div><b>${esc(b.title)}${bkNew(b.createdAt)}</b>${b.author?`<small class="bkau">✍️ ${esc(b.author)}</small>`:''}${b.desc?`<p>${esc(b.desc)}</p>`:''}<small>${ks[i]?rn(ks[i],b.downloads):b.downloads?bn(b.downloads)+' জন ডাউনলোড করেছেন':'প্রথম ডাউনলোডকারী আপনিই হোন'}</small></div>${ks[i]?rd(ks[i],b.id):`<button class="btn" data-act="getBook" data-id="${b.id}">⬇ <span class="bkvx">পিডিএফ </span>ডাউনলোড${b.pdfKb?`<span class="bkvx"> (${sizeText(b.pdfKb)})</span>`:''}</button>`}${bkSoc(b.id,ks[i])}</article>`).join(''):''));pcLoad()};
LOAD.books=()=>{need('books');need('site')};
// a Google Drive "share" address is a web page, not the file
const driveDirect=u=>{const m=/^https?:\/\/(?:drive|docs)\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/.exec(u);return m?'https://drive.google.com/uc?export=download&id='+m[1]:''};
const bookName=t=>(String(t||'book').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60)||'book')+'.pdf';
function saveBook(b){const d=driveDirect(b.pdfUrl);if(d)openExt(d);else saveFile(b.pdfUrl,bookName(b.title),true)}
// one phone = one reader of a built-in book, like countBook
function countOwn(s){const key='fn_bookdl_'+s;try{if(localStorage.getItem(key))return;localStorage.setItem(key,'1')}catch(e){}
 postJSON('/api/gallery?books=1&dl='+encodeURIComponent(s),{});bkOwn({...BKOWN,[s]:(BKOWN[s]||0)+1})}
function countBook(b){const key='fn_bookdl_'+b.id;try{if(localStorage.getItem(key))return;localStorage.setItem(key,'1')}catch(e){}
 postJSON('/api/gallery?books=1&dl='+encodeURIComponent(b.id),{});b.downloads=(b.downloads||0)+1;redraw()}
A.getBook=e=>{const b=(NET.books.data||[]).find(x=>x.id===e.dataset.id);if(b)gated('বইটি',()=>{saveBook(b);countBook(b)})};

// ---------- যোগাযোগ ----------
const HOTLINE='01790220686';
function channels(){const s=NET.site.data?.settings||{},tg=s.telegramChatUrl||s.telegramUrl;
 return [['ইউটিউব চ্যানেল','খামারের ভিডিও, বাজার বিশ্লেষণ',follows().yt],['ফেসবুক পেজ','অফিসিয়াল পেজ',follows().fb],['ফেসবুক গ্রুপ','খামারিদের আলোচনা','https://www.facebook.com/share/g/18vu9Y5cja/'],['হোয়াটসঅ্যাপ গ্রুপ','রেট ও বাজারের খবর',WA_GROUP],...(tg?[['টেলিগ্রাম','রেট ও খামারিদের কথা',tg]]:[]),['ওয়েবসাইট','fosholnexa.com','https://fosholnexa.com']]}
const CSV={
 phone:['#1b7a35','<path d="M6.6 10.8a15 15 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.6 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.6 3.6a1 1 0 01-.25 1z"/>'],
 wa:['#25a244','<path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.15l-.3-.18-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.25-.12-1.45-.72-1.7-.8-.22-.08-.4-.12-.56.12-.17.25-.64.8-.78.96-.15.17-.3.18-.54.06a6.7 6.7 0 01-3.3-2.9c-.25-.42.25-.4.72-1.34.08-.17.04-.3-.02-.43-.06-.12-.56-1.35-.77-1.85-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.3-.22.25-.86.84-.86 2.05s.88 2.38 1 2.55c.12.16 1.74 2.66 4.2 3.73 1.56.67 2.17.73 2.95.62.48-.07 1.45-.6 1.66-1.17.2-.58.2-1.07.14-1.17-.06-.1-.22-.17-.47-.3z"/>'],
 yt:['#e02424','<path d="M21.6 7.2a2.5 2.5 0 00-1.75-1.77C18.3 5 12 5 12 5s-6.3 0-7.85.43A2.5 2.5 0 002.4 7.2C2 8.76 2 12 2 12s0 3.24.4 4.8a2.5 2.5 0 001.75 1.77C5.7 19 12 19 12 19s6.3 0 7.85-.43a2.5 2.5 0 001.75-1.77C22 15.24 22 12 22 12s0-3.24-.4-4.8zM10 15V9l5.2 3z"/>'],
 fb:['#1877f2','<path d="M13.5 22v-8.2h2.8l.5-3.3h-3.3V8.4c0-.95.45-1.7 1.8-1.7h1.6V3.8A19 19 0 0014.6 3.7c-2.6 0-4.3 1.6-4.3 4.4v2.4H7.5v3.3h2.8V22z"/>'],
 web:['#0e7490','<path d="M12 2a10 10 0 100 20 10 10 0 000-20zm6.9 9h-3a15.7 15.7 0 00-1.2-5.2A8 8 0 0118.9 11zM12 4c.8 1 1.6 3.1 1.9 7h-3.8C10.4 7.1 11.2 5 12 4zM4.6 13h3a15.700 15.700 0 001.2 5.2A8 8 0 014.6 13zm3-2h-3a8 8 0 014.2-5.2A15.700 15.700 0 007.6 11zM12 20c-.8-1-1.6-3.1-1.9-7h3.8c-.3 3.9-1.100 6-1.900 7zm2.200-1.800c.7-1.500 1.100-3.300 1.200-5.200h3a8 8 0 01-4.200 5.200z"/>'],
 tg:['#229ed9','<path d="M21.8 4.1L2.9 11.4c-1.300.5-1.300 1.300-.2 1.600l4.800 1.500 1.800 5.500c.2.6.4.8.9.8s.7-.2 1-.5l2.300-2.200 4.800 3.500c.9.5 1.500.2 1.800-.8l3.100-14.600c.3-1.200-.5-1.800-1.400-1.400zM9 14l8.700-5.500c.4-.3.8-.1.5.2L11 15.300z"/>']};
const cico=k=>{const c=CSV[k]||CSV.phone;return `<span class="cico" style="background:${c[0]}1a;color:${c[0]}"><svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${c[1]}</svg></span>`};
const linkRow=(ic,t,sub,href)=>`<a class="card item" href="${esc(href)}" ${href.startsWith('tel:')?'':'target="_blank" rel="noopener"'}>${CSV[ic]?cico(ic):img(ic)}<span><b>${t}</b><small>${sub}</small></span><b class="chev">›</b></a>`;
const FB_KINDS=['পরামর্শ','তথ্য আপডেট','সমস্যা','সাধারণ'];
const feedback={kind:'পরামর্শ',text:'',name:'',phone:'',sending:false};
// name + mobile number are required (owner, 5 Dec 2026: so we can contact the person); remembered on this phone so it is typed once
try{const c=JSON.parse(localStorage.getItem('fn_fb_contact')||'null');if(c){feedback.name=String(c.n||'').slice(0,80);feedback.phone=String(c.p||'').slice(0,20)}}catch(e){}
const fbPhone=v=>phAny(v);
function fbCheck(){if(feedback.name.trim().length<2)throw 'আপনার নাম লিখুন';const ph=fbPhone(feedback.phone);if(!ph)throw 'ঠিক মোবাইল নম্বর লিখুন (০১ দিয়ে ১১ সংখ্যা, বিদেশি হলে + ও দেশের কোড সহ)';feedback.phone=ph;try{localStorage.setItem('fn_fb_contact',JSON.stringify({n:feedback.name.trim(),p:ph}))}catch(e){}}
V.contact=()=>head('যোগাযোগ','phone','home','FosholNexa BD')+`<main>
${linkRow('phone','ফোন করুন','০১৭৯০-২২০৬৮৬ (সকাল ৮টা - রাত ১০টা)','tel:'+HOTLINE)}${linkRow('wa','হোয়াটসঅ্যাপে লিখুন','০১৭৯০-২২০৬৮৬','https://wa.me/88'+HOTLINE)}
<div id="dyn" class="stack"></div>
<div class="card"><h2>মতামত দিন</h2><select data-change="fbk" aria-label="বিষয়">${FB_KINDS.map(k=>`<option ${k===feedback.kind?'selected':''}>${k}</option>`).join('')}</select><textarea class="plain" data-input="fbt" maxlength="2000" placeholder="আপনার কথা লিখুন" aria-label="মতামত">${esc(feedback.text)}</textarea><input data-input="fbn" maxlength="80" value="${esc(feedback.name)}" placeholder="আপনার নাম (লিখতেই হবে)" aria-label="নাম" required><input data-input="fbp" type="tel" maxlength="20" value="${esc(feedback.phone)}" placeholder="মোবাইল নম্বর, যেমন ০১৭XXXXXXXX (লিখতেই হবে)" aria-label="মোবাইল নম্বর" inputmode="numeric" required>${hp}<button class="btn" data-act="sendFeedback" id="go" style="margin-top:8px">মতামত পাঠান</button></div>
<button class="btn gold" data-act="shareApp">অ্যাপটি অন্য খামারিকে পাঠান</button>
${listrow('backup','clip','সেটিংস')}</main>`;
const CICON={'ইউটিউব চ্যানেল':'yt','ফেসবুক পেজ':'fb','ফেসবুক গ্রুপ':'fb','ওয়েবসাইট':'web','হোয়াটসঅ্যাপ গ্রুপ':'wa','টেলিগ্রাম':'tg'};
PART.contact=()=>fill('#dyn',channels().map(c=>linkRow(CICON[c[0]]||'phone',c[0],c[1],c[2])).join(''));
LOAD.contact=()=>need('site');
Object.assign(CHANGE,{fbk(el){feedback.kind=el.value}});
Object.assign(INPUT,{fbt(el){feedback.text=el.value},fbn(el){feedback.name=el.value},fbp(el){feedback.phone=el.value}});
Object.assign(A,{
 shareApp(){shareText('🐔 খামারিদের জন্য ফ্রি অ্যাপ ফসল নেক্সা: আজকের বাজারদর, ব্যাচের হিসাব, রোগের লক্ষণ আর কেনা-বেচা এক জায়গায়।\n\nPlay Store থেকে নামান:\n'+PLAYLINK)},
 async sendFeedback(){if(feedback.sending)return;if(!feedback.text.trim())throw 'আপনার কথা লিখুন';fbCheck();feedback.sending=true;const btn=$('#go');btn.disabled=true;
  const r=await postJSON('/api/feedback',{category:feedback.kind,name:feedback.name.trim(),phone:feedback.phone.trim(),feedback:feedback.text.trim(),website:$('#hp')?.value||''});
  feedback.sending=false;if(btn.isConnected)btn.disabled=false;
  if(!r.ok)return toast(r.error==='Feedback is too long'?'লেখাটি অনেক বড়':r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
  feedback.text='';if(view==='contact'){const y=scrollY;render();scrollTo(0,y)}toast('ধন্যবাদ, আপনার মতামত পৌঁছেছে')}
});

// ---------- always-there feedback button: farmers tell us what the app still needs ----------
let ask=null;
const askLayer=document.createElement('div');document.body.appendChild(askLayer);
function paintAsk(){askLayer.innerHTML=ask?`<div class="sheet" role="dialog" aria-modal="true" aria-label="মতামত"><div class="card"><h2>অ্যাপে আর কী কী লাগবে?</h2>
<textarea id="asktext" class="plain" data-input="askt" maxlength="1900" placeholder="যেমন: ওষুধের খরচের আলাদা হিসাব চাই" aria-label="আপনার কথা">${esc(ask.text)}</textarea><input data-input="fbn" maxlength="80" value="${esc(feedback.name)}" placeholder="আপনার নাম (লিখতেই হবে)" aria-label="নাম" required><input data-input="fbp" type="tel" maxlength="20" value="${esc(feedback.phone)}" placeholder="মোবাইল নম্বর, যেমন ০১৭XXXXXXXX (লিখতেই হবে)" aria-label="মোবাইল নম্বর" inputmode="numeric" required><input id="askhp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
<div id="askerr" class="testbar warn" hidden role="alert"></div><button class="btn gold" data-act="askSend" id="askgo">পাঠান</button><button class="btn line" data-act="askClose">বন্ধ করুন</button></div></div>`:'';
 document.body.style.overflow=ask?'hidden':''}
let askDraft=''; // kept if the sheet is closed before sending
function openAsk(){ask={text:askDraft,sending:false};paintAsk()}
function closeAsk(){ask=null;paintAsk()}
Object.assign(INPUT,{askt(el){askDraft=el.value;if(ask)ask.text=el.value}});
Object.assign(A,{
 askOpen:openAsk, askClose:closeAsk,
 async askSend(){const me=ask;if(!me||me.sending)return;if(!me.text.trim())throw 'আপনার কথা লিখুন';fbCheck();me.sending=true;const btn=$('#askgo');btn.disabled=true;btn.textContent='পাঠানো হচ্ছে…';
  const r=await postJSON('/api/feedback',{category:'পরামর্শ',name:feedback.name.trim(),phone:feedback.phone.trim(),feedback:'[অ্যাপ থেকে] '+me.text.trim(),website:$('#askhp')?.value||''});
  me.sending=false;
  if(r.ok){askDraft='';if(ask===me)closeAsk();return toast('ধন্যবাদ, আপনার কথা পৌঁছেছে')}
  const why=r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।';
  if(ask===me){btn.disabled=false;btn.textContent='পাঠান';const e=$('#askerr');e.textContent=why;e.hidden=false}else toast(why)}
});
// the floating buttons get out of the way while the farmer is typing
const typingIn=el=>el&&(el.tagName==='TEXTAREA'||(el.tagName==='INPUT'&&!['checkbox','radio','file','button'].includes(el.type)));
document.addEventListener('focusin',e=>document.body.classList.toggle('typing',typingIn(e.target)));
document.addEventListener('focusout',()=>document.body.classList.remove('typing'));

// Android back button: close what is open, then go one screen up, then let the app close
let exitArm=0;
function exitToast(){let t=document.getElementById('exitToast');if(!t){t=document.createElement('div');t.id='exitToast';t.className='exit-toast';t.textContent='আবার পেছনে চাপলে অ্যাপ বন্ধ হবে';document.body.appendChild(t)}t.classList.add('on');setTimeout(()=>t.classList.remove('on'),2200)}
window.fnBack=()=>{if(admBack())return true;
 const dr=document.getElementById('drawer');if(dr&&!dr.hidden&&typeof drawerClose==='function'){drawerClose();return true}
 if(document.getElementById('locbox')){A.locX();return true}if(document.getElementById('iosbox')){iosX();return true}const ab=document.getElementById('askbox');if(ab){ab.remove();confirmKey=null;return true}
 if(document.getElementById('cmenu')){chatMenuClose();return true}if(document.getElementById('pcSheet')){pcClose();return true}if(document.getElementById('bkShare')){bkShareX();return true}
 if(ask){closeAsk();return true}if(gate){gate=null;paint();return true}if(shot){shot=null;paint();return true}if(pic){pic='';paintPic();return true}
 if(view==='rchat'&&typeof CHAT==='object'){if(CHAT.thread){A.chatThreadX();return true}if(CHAT.rcOpen){A.chatMore();return true}}
 if(document.body.classList.contains('gated'))return false;
 if(view==='remind'&&remForm){remForm=false;render();return true}if(view==='profile'&&PF.local&&PF.mode==='fill'){A.pfMode({dataset:{m:'menu'}});return true}
 if(navBack())return true;
 if(view!=='home'){go('home');return true}
 if(Date.now()<exitArm)return false;exitArm=Date.now()+2200;exitToast();return true};
A.goBack=()=>{if(!window.fnBack())go('home')};
