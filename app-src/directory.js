// ---------- ডিলার ও পাইকার তালিকা (জেলা অনুযায়ী) ----------
// /api/rate-submissions?dir=1 (Supabase only, api/_dir.js). Lists only people who ticked "show me in the list" in their profile and
// rows the admin added by hand; the list never carries a number: only a masked one, "কল" asks the server for ONE number (needs the login, 25 a day) and "মেসেজ দিন" writes in-app (dm.js); "✔ যাচাইকৃত" = admin checked. Read only here (edge cached), no polling, no writes.
const DIR={items:[],state:'idle',enabled:true,d:'',t:'all',busy:false};
const DIR_URL='/api/rate-submissions?dir=1',DIR_ID=/^[pm]-[a-f0-9]{16}$/;
const DIR_TYPE={dealer:'ডিলার / ব্যবসায়ী',paikar:'পাইকার'};
const dirAuth=()=>{try{const l=JSON.parse(localStorage.getItem('fn_pf')||'null');return l&&l.id&&l.auth?{id:l.id,auth:l.auth}:null}catch(e){return null}};
function dirCard(x){
 return `<article class="card dircard"><div class="dirh">${av(x.n,'cmav sm',avKey({pid:x.id}))}<b class="nm">${esc(x.n)}${x.nw?' <em class="newb">নতুন</em>':''}</b>${x.v?'<em class="newb ok">✔ যাচাইকৃত</em>':''}</div>
 <div class="dirm"><span class="chip">${DIR_TYPE[x.t]||''}</span>${x.co?`<small>🏢 ${esc(x.co)}</small>`:''}<small>📍 ${esc(x.d)}</small></div>
 <div class="dirm"><small>📞 নম্বরের জন্য অ্যাডমিন প্যানেলে যোগাযোগ করুন: <a href="tel:${HOTLINE}"><b>${HOTLINE}</b></a></small></div>
 <div class="dirb">${x.m?`<button class="btn gold" data-act="dmWrite" data-id="${x.id}">💬 মেসেজ</button>`:''}</div></article>`}
V.dir=()=>head('ডিলার ও পাইকারের তালিকা','handshake','home')+`<main><button class="btn gold dir-add" data-act="dirAddOpen">＋ আমার নাম যোগ করুন</button><div class="card dirsel"><select id="dirDist" data-change="dirdist" aria-label="জেলা">${districtOptions(DIR.d,'সব জেলা')}</select></div>
<div id="dirtabs" class="chips scroll"></div><div id="dirtot"></div><div id="dirstat"></div><div id="dirlist"></div></main>`;
function dirPaint(){const sl=document.getElementById('dirDist');if(sl&&sl.value!==DIR.d)sl.value=DIR.d;
 fill('#dirtabs',[['all','সব'],['dealer','ডিলার'],['paikar','পাইকার']].map(t=>`<button class="small ${DIR.t===t[0]?'on':''}" data-act="dirTab" data-id="${t[0]}" aria-pressed="${DIR.t===t[0]}">${t[1]}</button>`).join(''));
 if(!DIR.enabled)return fill('#dirlist','<div class="card">তালিকা এখন চালু নেই। পরে আবার দেখুন।</div>');
 fill('#dirstat',DIR.state==='loading'?'<div class="skel" aria-busy="true"><i></i><i></i><i></i></div>':DIR.state==='fail'?'<button class="rtdot" data-act="dirLoad" aria-label="আবার আনুন">↻ আবার আনুন</button>':'');
 const list=DIR.items.filter(x=>DIR.t==='all'||x.t===DIR.t);
 fill('#dirtot',DIR.state==='ok'&&list.length?`<div class="dir-total">মোট <b>${bn(list.length)}</b> জন${DIR.d?' · '+esc(DIR.d):''}</div>`:'');
 fill('#dirlist',list.length?list.map(dirCard).join(''):(DIR.state==='ok'?empty('users',DIR.d?'এই জেলায় এখনো কেউ নেই':'এখনো কেউ নেই',`<button class="btn gold" data-act="dirAddOpen">আমার নাম যোগ করুন</button>`):''))}
PART.dir=dirPaint;
async function dirLoad(){const d=DIR.d;DIR.busy=true;DIR.state='loading';DIR.items=[];dirPaint();
 try{const {r,j}=await request(DIR_URL+(d?'&d='+encodeURIComponent(d):'&all=1')+(DIR.fresh?'&n='+Date.now():''),{},12000);if(!r.ok||!j||!j.success)throw 0;if(d!==DIR.d)return;
  if(j.enabled===false){DIR.enabled=false;DIR.state='ok';return}
  DIR.items=arr(j.items).filter(x=>DIR_ID.test(x.id||'')&&DIR_TYPE[x.t]).map(x=>({id:x.id,n:txt(x.n,40),t:x.t,d:txt(x.d,20),pm:txt(x.pm,16),co:txt(x.co,40),c:x.c?1:0,m:x.m?1:0,v:x.v?1:0,nw:x.nw===1}));DIR.state='ok';DIR.fresh=0}
 catch(e){if(d===DIR.d)DIR.state='fail'}finally{DIR.busy=false;if(view==='dir')dirPaint()}}
LOAD.dir=()=>{DIR.enabled=true;DIR.t='all';DIR.items=[];DIR.state='idle';DIR.d='';dirLoad()};
Object.assign(CHANGE,{dirdist(el){DIR.d=DISTRICTS.includes(el.value)?el.value:'';dirLoad()}});
Object.assign(A,{async dirTel(e){const a=dirAuth();if(!a)return toast('আগে প্রোফাইলে লগইন করুন');if(DIR.busy)return;const wa=!!e.dataset.wa;DIR.busy=true;
  try{const r=await postJSON(DIR_URL,{action:'tel',id:a.id,auth:a.auth,to:e.dataset.id},15000);DIR.busy=false;
   if(r.status===429)return toast('আজকের জন্য নম্বর খোলার সীমা শেষ, কাল আবার চেষ্টা করুন');
   const p=r.ok?r.p:'';if(!PH_ANY.test(p||''))return toast('এখন নম্বর পাওয়া গেল না');
   if(wa)openExt('https://wa.me/'+(p[0]==='+'?p.slice(1):'88'+p));else location.href='tel:'+p}
  catch(x){DIR.busy=false;toast('এখন হলো না, আবার চেষ্টা করুন')}},
 dirTab(e){DIR.t=e.dataset.id==='dealer'||e.dataset.id==='paikar'?e.dataset.id:'all';dirPaint()},dirLoad(){dirLoad()}});

// ---- "আমার নাম যোগ করুন": a logged-in user adds / changes / removes his own row (name, mobile, district, type) ----
const DIRF={row:null,busy:false,loaded:false};
// a new row starts with what the profile already knows (number, district, company, type)
const dirPf=()=>{try{return JSON.parse(localStorage.getItem('fn_pf')||'null')||{}}catch(e){return {}}};
V.diradd=()=>head('আমার নাম যোগ করুন','handshake','dir')+`<main><div class="card"><label for="daN">নাম</label><input id="daN" maxlength="40" autocomplete="name" value="${esc(DIRF.row?DIRF.row.n:(dirPf().name||''))}">
 <label for="daP">মোবাইল নম্বর</label><input id="daP" inputmode="tel" maxlength="20" placeholder="01XXXXXXXXX" value="${esc(DIRF.row?DIRF.row.p:(dirPf().ph||''))}">
 <label for="daD">জেলা</label><select id="daD">${districtOptions(DIRF.row?DIRF.row.d:(dirPf().dt||(typeof myDistrict==='function'?myDistrict():'')),'জেলা বাছুন')}</select>
 <div class="chips"><button class="small ${(DIRF.t||'dealer')==='dealer'?'on':''}" data-act="daType" data-id="dealer">ডিলার</button><button class="small ${DIRF.t==='paikar'?'on':''}" data-act="daType" data-id="paikar">পাইকার</button></div>
 <div id="daCoBox" ${(DIRF.t||'dealer')==='dealer'?'':'hidden'}><label for="daCo">কোন কোম্পানির ডিলার</label><input id="daCo" maxlength="40" placeholder="কোম্পানির নাম লিখুন" value="${esc(DIRF.row?DIRF.row.co||'':(dirPf().type==='dealer'&&dirPf().cn||''))}"></div>
 <button class="btn gold" data-act="daSave" ${DIRF.busy?'disabled':''}>${DIRF.busy?'সংরক্ষণ হচ্ছে…':'তালিকায় যোগ করুন'}</button>
 ${DIRF.row&&DIRF.row.s?'<button class="btn line" data-act="daDel">আমার নাম সরান</button>':''}</div></main>`;
LOAD.diradd=async()=>{const a=dirAuth();DIRF.loaded=false;if(!a){go('dir');return toast('আগে প্রোফাইলে লগইন করুন')}
 try{const r=await postJSON(DIR_URL,{action:'mine',...a},12000);if(r.ok&&r.row){DIRF.row=r.row;DIRF.t=r.row.t}else{DIRF.row=null}}catch(e){DIRF.row=null}
 DIRF.loaded=true;if(view==='diradd'&&DIRF.row&&!DIRF.busy)render()};
Object.assign(A,{
 dirAddOpen(){if(!dirAuth())return toast('আগে প্রোফাইলে লগইন করুন');DIRF.row=null;DIRF.t=dirPf().type==='paikar'?'paikar':'';go('diradd')},
 daType(e){DIRF.t=e.dataset.id==='paikar'?'paikar':'dealer';document.querySelectorAll('[data-act="daType"]').forEach(b=>b.classList.toggle('on',b.dataset.id===DIRF.t));const cb=document.getElementById('daCoBox');if(cb)cb.hidden=DIRF.t==='paikar'},
 async daSave(){const a=dirAuth();if(!a||DIRF.busy)return;const n=($('#daN')||{}).value||'',p=phAny(($('#daP')||{}).value||''),d=($('#daD')||{}).value||'';
  if(n.trim().length<2)return toast('নাম লিখুন');if(!p)return toast('সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)');if(!DISTRICTS.includes(d))return toast('জেলা বাছুন');const isP=DIRF.t==='paikar',co=isP?'':(($('#daCo')||{}).value||'').trim();if(!isP&&co.length<2)return toast('কোন কোম্পানির ডিলার তা লিখুন');
  DIRF.busy=true;
  try{const r=await postJSON(DIR_URL,{action:'self',...a,n:n.trim(),p,d,t:isP?'paikar':'dealer',co},15000);DIRF.busy=false;
   if(!r.ok)return toast(r.error||'এখন হলো না, আবার চেষ্টা করুন');
   toast('তালিকায় যোগ হয়েছে ✔');DIR.d='';DIR.t='all';DIR.fresh=1;go('dir')}
  catch(x){DIRF.busy=false;toast('এখন হলো না, আবার চেষ্টা করুন')}},
 daDel(){if(confirmKey!=='dirdel'){askYesNo('dirdel',{title:'আপনার নাম সরাবেন?',text:'তালিকা থেকে আপনার নাম, নম্বর ও জেলা মুছে যাবে।',yes:'হ্যাঁ, সরান',danger:1},()=>A.daDel());return}
  confirmKey='';const a=dirAuth();if(!a)return;
  postJSON(DIR_URL,{action:'selfdel',...a},15000).then(r=>{if(!r.ok)return toast(r.error||'এখন হলো না');toast('সরানো হয়েছে');DIRF.row=null;DIR.fresh=1;go('dir')})}});
