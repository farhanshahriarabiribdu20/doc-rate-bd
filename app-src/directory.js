// ---------- ডিলার ও পাইকার তালিকা (জেলা অনুযায়ী) ----------
// /api/rate-submissions?dir=1 (Supabase only, api/_dir.js). Lists only people who ticked "show me in the list" in their profile and
// rows the admin added by hand; "✔ যাচাইকৃত" = admin checked. Read only here (edge cached), no polling, no writes.
const DIR={items:[],state:'idle',enabled:true,d:'',t:'all',busy:false};
const DIR_URL='/api/rate-submissions?dir=1',DIR_ID=/^[pm]-[a-f0-9]{16}$/;
const DIR_TYPE={dealer:'ডিলার / ব্যবসায়ী',paikar:'পাইকার'};
function dirCard(x){const wa='https://wa.me/88'+x.p;
 return `<article class="card dircard"><div class="dirh"><b class="nm">${esc(x.n)}</b>${x.v?'<em class="newb ok">✔ যাচাইকৃত</em>':''}</div>
 <div class="dirm"><span class="chip">${DIR_TYPE[x.t]||''}</span><small>📍 ${esc(x.d)}</small></div>
 <div class="dirb"><a class="btn gold call" href="tel:${x.p}">${svg('phone')} ফোন করুন</a><a class="btn line" href="${wa}" target="_blank" rel="noopener">WhatsApp</a></div></article>`}
V.dir=()=>head('ডিলার ও পাইকার','users','home')+`<main><div class="card dirsel"><select id="dirDist" data-change="dirdist" aria-label="জেলা">${districtOptions(DIR.d,'জেলা বাছুন')}</select></div>
<div id="dirtabs" class="chips scroll"></div><div id="dirstat"></div><div id="dirlist"></div></main>`;
function dirPaint(){const sl=document.getElementById('dirDist');if(sl&&sl.value!==DIR.d)sl.value=DIR.d;
 fill('#dirtabs',DIR.d?[['all','সব'],['dealer','ডিলার'],['paikar','পাইকার']].map(t=>`<button class="small ${DIR.t===t[0]?'on':''}" data-act="dirTab" data-id="${t[0]}" aria-pressed="${DIR.t===t[0]}">${t[1]}</button>`).join(''):'');
 if(!DIR.enabled)return fill('#dirlist','<div class="card">তালিকা এখন চালু নেই। পরে আবার দেখুন।</div>');
 if(!DIR.d)return fill('#dirlist',empty('users','জেলা বেছে নিন'));
 fill('#dirstat',DIR.state==='loading'?'<div class="skel" aria-busy="true"><i></i><i></i><i></i></div>':DIR.state==='fail'?'<button class="rtdot" data-act="dirLoad" aria-label="আবার আনুন">↻ আবার আনুন</button>':'');
 const list=DIR.items.filter(x=>DIR.t==='all'||x.t===DIR.t);
 fill('#dirlist',list.length?list.map(dirCard).join(''):(DIR.state==='ok'?empty('users','এই জেলায় এখনো কেউ নেই',`<button class="btn gold" data-act="pfOpen">আমার নাম যোগ করুন</button>`):''))}
PART.dir=dirPaint;
async function dirLoad(){if(!DIR.d)return dirPaint();const d=DIR.d;DIR.busy=true;DIR.state='loading';DIR.items=[];dirPaint();
 try{const {r,j}=await request(DIR_URL+'&d='+encodeURIComponent(d),{},12000);if(!r.ok||!j||!j.success)throw 0;if(d!==DIR.d)return;
  if(j.enabled===false){DIR.enabled=false;DIR.state='ok';return}
  DIR.items=arr(j.items).filter(x=>DIR_ID.test(x.id||'')&&/^01[3-9]\d{8}$/.test(x.p||'')&&DIR_TYPE[x.t]).map(x=>({id:x.id,n:txt(x.n,40),t:x.t,d:txt(x.d,20),p:x.p,v:x.v?1:0}));DIR.state='ok'}
 catch(e){if(d===DIR.d)DIR.state='fail'}finally{DIR.busy=false;if(view==='dir')dirPaint()}}
LOAD.dir=()=>{DIR.enabled=true;DIR.t='all';DIR.items=[];DIR.state='idle';if(!DIR.d){const m=typeof myDistrict==='function'?myDistrict():'';DIR.d=m&&DISTRICTS.includes(m)?m:''}dirLoad()};
Object.assign(CHANGE,{dirdist(el){DIR.d=DISTRICTS.includes(el.value)?el.value:'';dirLoad()}});
Object.assign(A,{dirTab(e){DIR.t=e.dataset.id==='dealer'||e.dataset.id==='paikar'?e.dataset.id:'all';dirPaint()},dirLoad(){dirLoad()}});
