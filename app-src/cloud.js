// ---------- ক্লাউড ব্যাকআপ: লগইন ছাড়া, গোপন কোড দিয়ে ----------
// The phone makes a code (XXXX-XXXX-XXXX), encrypts the accounts with it (AES-GCM, PBKDF2) and sends only the ciphertext and a
// one-way id to POST /api/rate-submissions?cb=1 (Supabase only, see api/_cloudbk.js). The server cannot read it. A new phone types
// the code and gets everything back. Uploads are quiet and batched: at most one per 5 minutes, only when something changed.
const CB={code:'',at:0,state:'idle',err:'',busy:false,timer:0,dirty:false,hash:'',show:false,rcode:'',rbusy:false,off:false};
const CB_ALPHA='ABCDEFGHJKMNPQRSTUVWXYZ23456789',CB_GAP=300000;
try{CB.code=localStorage.getItem('fn_cb_code')||'';CB.at=Number(localStorage.getItem('fn_cb_at'))||0;CB.hash=localStorage.getItem('fn_cb_hash')||''}catch(e){}
if(!/^[A-Z2-9]{12}$/.test(CB.code))CB.code='';
const cbFmt=c=>c.replace(/(.{4})(?=.)/g,'$1-');
const cbClean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').slice(0,12);
const cbNew=()=>{const r=crypto.getRandomValues(new Uint8Array(12));return Array.from(r,x=>CB_ALPHA[x%CB_ALPHA.length]).join('')};
const cbB64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)};
const cbUn64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const cbHex=u=>Array.from(u,b=>b.toString(16).padStart(2,'0')).join('');
async function cbKeys(code){const te=new TextEncoder();
 const id=cbHex(new Uint8Array(await crypto.subtle.digest('SHA-256',te.encode('fn-cb-id-v1:'+code)))).slice(0,32);
 const base=await crypto.subtle.importKey('raw',te.encode(code),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:te.encode('fn-cb-key-v1'),iterations:100000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 return {id,key}}
async function cbPack(obj,key){let raw=new TextEncoder().encode(JSON.stringify(obj)),z='0';
 if(window.CompressionStream){try{raw=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());z='1'}catch(e){}}
 const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,raw)),all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);return z+cbB64(all)}
async function cbUnpack(s,key){const z=s[0],all=cbUn64(s.slice(1));let raw=new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:all.subarray(0,12)},key,all.subarray(12)));
 if(z==='1')raw=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
 return JSON.parse(new TextDecoder().decode(raw))}
const cbSupported=()=>!!(window.crypto&&crypto.subtle&&crypto.getRandomValues&&window.TextEncoder);
const cbHasData=()=>db.batches.length>0||(db.reminders&&db.reminders.length>0);
const cbSig=()=>{const s=JSON.stringify(db);let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return h+':'+s.length};
// called from save(): remember that something changed and upload quietly later
function cloudDirty(){if(typeof pfDirty==='function')pfDirty();if(!CB.code||CB.off||locked)return;CB.dirty=true;clearTimeout(CB.timer);CB.timer=setTimeout(()=>cloudPush(false),Math.max(20000,CB.at+CB_GAP-Date.now()))}
async function cloudPush(force){if(CB.busy||!CB.code||!cbSupported()||locked)return false;if(!cbHasData()&&!force)return false;
 const sig=cbSig();if(!force&&sig===CB.hash&&!CB.dirty)return true;CB.busy=true;CB.state='busy';
 try{const {id,key}=await cbKeys(CB.code),b=await cbPack(db,key);
  const r=await postJSON('/api/rate-submissions?cb=1',{action:'put',id,b},20000);
  if(r.enabled===false){CB.off=true;CB.state='off';return false}
  if(!r.ok)throw 0;
  CB.at=Date.now();CB.hash=sig;CB.dirty=false;CB.state='ok';try{localStorage.setItem('fn_cb_at',String(CB.at));localStorage.setItem('fn_cb_hash',sig)}catch(e){}return true
 }catch(e){CB.state='fail';clearTimeout(CB.timer);CB.timer=setTimeout(()=>cloudPush(false),120000);return false}
 finally{CB.busy=false;if(view==='backup')fill('#cbBox',cbCard())}}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&CB.dirty&&CB.code&&Date.now()-CB.at>60000)cloudPush(false)});
setTimeout(()=>{if(CB.code&&!CB.off&&cbHasData()&&cbSig()!==CB.hash)cloudPush(false)},8000);
const cbWhen=t=>{if(!t)return '';const m=Math.round((Date.now()-t)/60000);return m<2?'এইমাত্র':m<60?bn(m)+' মিনিট আগে':m<1440?bn(Math.round(m/60))+' ঘণ্টা আগে':bn(Math.round(m/1440))+' দিন আগে'};
function cbCard(){
 if(!cbSupported())return `<div class="card"><h2>☁️ ক্লাউড ব্যাকআপ</h2><p class="mut">এই ফোনের ব্রাউজারে এটা চলছে না। নিচের ফাইল ব্যাকআপ ব্যবহার করুন।</p></div>`;
 if(CB.off)return `<div class="card"><h2>☁️ ক্লাউড ব্যাকআপ</h2><p class="mut">এখন চালু নেই। নিচের ফাইল ব্যাকআপ ব্যবহার করুন।</p></div>`;
 const rest=`<div class="cbrest"><label for="cbIn">নতুন ফোনে? আপনার কোডটি লিখুন</label><input id="cbIn" value="${esc(CB.rcode)}" placeholder="XXXX-XXXX-XXXX" maxlength="14" autocapitalize="characters" autocomplete="off" inputmode="text"><button class="btn line" data-act="cbRestore" ${CB.rbusy?'disabled':''} style="margin-top:8px">${CB.rbusy?'খোঁজা হচ্ছে…':'হিসাব ফিরিয়ে আনুন'}</button><div id="cbNote"></div></div>`;
 if(!CB.code)return `<div class="card cbcard"><h2>☁️ ক্লাউডে ব্যাকআপ রাখুন</h2><p>ফোন হারালে বা বদলালে হিসাব ফিরে পাবেন। লগইন লাগে না, বিনা পয়সায়।</p><button class="btn gold" data-act="cbOn">চালু করুন</button><p class="mut" style="margin-top:8px">আপনার হিসাব কোড দিয়ে তালাবন্ধ হয়ে যায়, আমরা কেউ পড়তে পারি না।</p>${rest}</div>`;
 const st=CB.state==='busy'?'⏳ রাখা হচ্ছে…':CB.state==='fail'?'⚠️ এবার রাখা যায়নি, একটু পরে নিজে আবার চেষ্টা করবে':CB.at?`✅ শেষ ব্যাকআপ: ${cbWhen(CB.at)}`:'⏳ প্রথম ব্যাকআপ হচ্ছে…';
 return `<div class="card cbcard"><h2>☁️ ক্লাউড ব্যাকআপ চালু আছে</h2><p class="cbst">${st}</p><p class="mut">এখন থেকে হিসাব বদলালে নিজে নিজে রাখা হবে।</p>
 <div class="cbcode"><span>আপনার গোপন কোড</span><b id="cbCodeV">${CB.show?cbFmt(CB.code):'••••-••••-••••'}</b></div>
 <button class="btn gold" data-act="cbWa">কোডটা WhatsApp-এ নিজেকে পাঠান</button>
 <button class="btn line" data-act="cbShow" style="margin-top:8px">${CB.show?'কোড লুকান':'কোড দেখুন'}</button>
 <p class="mut" style="margin-top:8px"><b>কোডটা হারাবেন না।</b> কোড ছাড়া হিসাব ফেরানো যায় না। কাউকে দেবেন না।</p>
 <button class="btn line" data-act="cbNow" style="margin-top:8px" ${CB.busy?'disabled':''}>এখনই ব্যাকআপ রাখুন</button>${rest}
 <button class="btn line" data-act="cbOff" style="margin-top:12px">ক্লাউড ব্যাকআপ বন্ধ করুন</button></div>`}
const cbRedraw=()=>fill('#cbBox',cbCard());
// a small nudge on Home for people who have accounts but no cloud copy
function cloudNudge(){if(CB.code||CB.off||!cbSupported()||!db.batches.length)return '';let t=0;try{t=Number(localStorage.getItem('fn_cb_nudge'))||0}catch(e){}
 if(Date.now()-t<3*864e5)return '';
 return `<div class="card cbnudge"><b>☁️ হিসাব হারানোর ভয় নেই</b><p>ফোন হারালে বা বদলালে আপনার হিসাব চলে যায়। এক চাপে ক্লাউডে রাখুন।</p><div class="grid2"><button class="btn gold" data-go="backup">রাখুন</button><button class="btn line" data-act="cbLater">পরে</button></div></div>`}
Object.assign(A,{
 cbOn(){if(!cbSupported())throw 'এই ফোনে চলছে না';CB.code=cbNew();CB.show=true;CB.hash='';try{localStorage.setItem('fn_cb_code',CB.code);localStorage.removeItem('fn_cb_hash')}catch(e){}cbRedraw();cloudPush(true)},
 cbShow(){CB.show=!CB.show;cbRedraw()},
 cbNow(){cloudPush(true).then(ok=>{toast(ok?'ক্লাউডে ব্যাকআপ রাখা হয়েছে':'এখন রাখা গেল না, পরে আবার চেষ্টা করুন')})},
 cbWa(){const m=`আমার FosholNexa খামারি অ্যাপের ব্যাকআপ কোড: ${cbFmt(CB.code)}\nনতুন ফোনে অ্যাপ খুলে সেটিংস > ক্লাউড ব্যাকআপে এই কোড লিখলে হিসাব ফিরে আসবে। কাউকে দেবেন না।`;
  openExt('https://wa.me/?text='+encodeURIComponent(m))},
 cbLater(){try{localStorage.setItem('fn_cb_nudge',String(Date.now()))}catch(e){}render()},
 async cbOff(){if(confirmKey!=='cbOff'){askYesNo('cbOff',{title:'ক্লাউড ব্যাকআপ বন্ধ করবেন?',text:'ক্লাউড থেকে আপনার ব্যাকআপ মুছে যাবে। ফোনের হিসাব থাকবে।',yes:'হ্যাঁ, বন্ধ করুন',danger:1},()=>A.cbOff());return}confirmKey=null;
  try{const {id}=await cbKeys(CB.code);await postJSON('/api/rate-submissions?cb=1',{action:'del',id},15000)}catch(e){}
  CB.code='';CB.at=0;CB.hash='';CB.show=false;CB.state='idle';try{['fn_cb_code','fn_cb_at','fn_cb_hash'].forEach(k=>localStorage.removeItem(k))}catch(e){}cbRedraw();toast('ক্লাউড ব্যাকআপ বন্ধ করা হয়েছে')},
 async cbRestore(){if(CB.rbusy)return;const inp=$('#cbIn'),code=cbClean(inp&&inp.value);CB.rcode=inp?inp.value:'';
  const note=m=>fill('#cbNote',`<div class="cbnote">${m}</div>`);
  if(!/^[A-Z2-9]{12}$/.test(code))return note('কোডটা ১২টি অক্ষর/সংখ্যার হতে হবে, যেমন AB3K-9XQ2-MN7P');
  if(confirmKey!=='cbRestore'&&cbHasData()){confirmKey='cbRestore';return note('এই ফোনের হিসাব মুছে ক্লাউডের হিসাব বসবে। ঠিক থাকলে আবার "হিসাব ফিরিয়ে আনুন" চাপুন।')}
  confirmKey=null;CB.rbusy=true;cbRedraw();
  try{const {id,key}=await cbKeys(code);const r=await postJSON('/api/rate-submissions?cb=1',{action:'get',id},20000);
   if(r.status===404){CB.rbusy=false;cbRedraw();return note('এই কোডে কোনো ব্যাকআপ পাওয়া যায়নি। কোডটা মিলিয়ে দেখুন।')}
   if(!r.ok||!r.b)throw 0;
   let d;try{d=await cbUnpack(r.b,key);repair(d)}catch(e){d=null}
   if(!valid(d)){CB.rbusy=false;cbRedraw();return note('ব্যাকআপ খোলা গেল না। কোডটা আবার দেখুন।')}
  db=d;CB.code=code;CB.show=false;CB.hash='';try{localStorage.setItem('fn_cb_code',code);localStorage.removeItem('fn_cb_hash')}catch(e){}
   CB.rbusy=false;CB.rcode='';const ok=save();go('home');if(ok){toast('হিসাব ফিরে এসেছে ✅');cloudPush(true)}
  }catch(e){CB.rbusy=false;cbRedraw();note('এখন নেট বা সার্ভারে সমস্যা। একটু পরে আবার চেষ্টা করুন।')}}
});
// the sell-now screen (farm.js) needs the market list; farm.js loads before net.js, so its hooks are registered here
LOAD.sellnow=()=>{need('site');need('live')};
PART.sellnow=()=>sellCalc();
