// ---------- বার্তা: ডিলার/পাইকারকে অ্যাপের ভেতর থেকে মেসেজ (api/_dm.js, ?dm=1) ----------
// No phone number is shown: a farmer writes from the directory, the dealer answers from "আমার বার্তা" (drawer). Needs the profile login
// (id + auth in fn_pf). The inbox is read on demand (when the screen opens) and once after the app starts / comes back (at most every 3
// minutes), never polled. Unread = messages newer than the newest one this phone has seen (fn_dm_seen).
const DM_URL='/api/rate-submissions?dm=1',DM_MID=/^\d{13}-[a-f0-9]{6}$/;
const DM={to:null,re:'',items:[],state:'idle',unread:0,sp:false,busy:false,at:0,enabled:true};
const dmAuth=()=>{try{const l=JSON.parse(localStorage.getItem('fn_pf')||'null');return l&&l.id&&l.auth?{id:l.id,auth:l.auth}:null}catch(e){return null}};
const dmSeen=()=>{try{return localStorage.getItem('fn_dm_seen')||''}catch(e){return ''}};
const dmCount=()=>{const s=dmSeen();return DM.items.filter(x=>!s||x.mid>s).length};
const dmAgo=t=>{const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?'এইমাত্র':m<60?bn(m)+' মিনিট আগে':m<1440?bn(Math.round(m/60))+' ঘণ্টা আগে':bn(Math.round(m/1440))+' দিন আগে'};
// Android: this profile's own Firebase topic, so a private message is announced at once; left again on logout
function dmTopic(me){if(!window.FNApp||typeof FNApp.setTopic!=='function')return;try{const old=localStorage.getItem('fn_dm_topic')||'';if(old&&old!==me)FNApp.setTopic('u-'+old,false);
 if(/^p-[a-f0-9]{16}$/.test(me||'')){FNApp.setTopic('u-'+me,!noteOff());localStorage.setItem('fn_dm_topic',me)}else localStorage.removeItem('fn_dm_topic')}catch(e){}}
async function dmFetch(){const a=dmAuth();if(!a)return false;const r=await postJSON(DM_URL,{action:'inbox',...a},15000);
 if(!r.ok)return false;if(r.enabled===false){DM.enabled=false;return true}
 DM.items=arr(r.items).filter(x=>DM_MID.test(x.mid||'')).map(x=>({mid:x.mid,f:x.f,fn:txt(x.fn,40),ft:x.ft,fd:txt(x.fd,60),text:txt(x.text,300),ph:PH_ANY.test(x.ph||'')?x.ph:'',t:Number(x.t)||0}));
 dmTopic(r.me);admSet(r.adm===1);DM.at=Date.now();DM.unread=dmCount();return true}
async function dmCheck(){if(document.hidden||!dmAuth()||Date.now()-DM.at<180000)return;const before=DM.unread;
 try{if(await dmFetch()&&DM.unread>before&&view!=='inbox')toast('📩 নতুন বার্তা এসেছে')}catch(e){}}
setTimeout(dmCheck,9000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(dmCheck,1500)});

V.dmw=()=>head('বার্তা লিখুন','chat','dir')+`<main><div class="card"><b>${esc(DM.to?DM.to.n:'')}</b>${DM.re?`<p class="mut">${esc(DM.reText||'')}</p>`:''}
 <textarea id="dmText" maxlength="300" rows="5" placeholder="${DM.re?'উত্তর লিখুন':'যেমন: ২০০০ বাচ্চা লাগবে, আজকের রেট কত?'}" aria-label="বার্তা"></textarea>
 <label class="pfls"><input type="checkbox" id="dmSp" ${DM.sp?'checked':''}> <span>আমার নম্বরও পাঠান (উনি কল করতে পারবেন)</span></label>
 <button class="btn gold" data-act="dmSend" ${DM.busy?'disabled':''}>${DM.busy?'পাঠানো হচ্ছে…':'পাঠান'}</button></div></main>`;
V.inbox=()=>head('আমার বার্তা','chat','home')+'<main><div id="dmstat"></div><div id="dmlist" class="stack"></div></main>';
function dmPaint(){if(view!=='inbox')return;
 if(!DM.enabled)return fill('#dmlist','<div class="card">বার্তা এখন চালু নেই। পরে আবার দেখুন।</div>');
 if(!dmAuth())return fill('#dmlist',empty('chat','বার্তা দেখতে প্রোফাইলে লগইন করুন',`<button class="btn gold" data-act="pfOpen">প্রোফাইল</button>`));
 fill('#dmstat',DM.state==='loading'?'<div class="skel" aria-busy="true"><i></i><i></i><i></i></div>':DM.state==='fail'?'<button class="rtdot" data-act="dmReload" aria-label="আবার আনুন">↻ আবার আনুন</button>':'');
 const seen=DM.seenAtOpen||'';
 fill('#dmlist',DM.items.length?DM.items.map(x=>`<article class="card dmc${!seen||x.mid>seen?' new':''}"><div class="dirh">${av(x.fn||'ইউজার','cmav sm',avKey({pid:x.f}))}<b class="nm">${esc(x.fn||'ইউজার')}</b>${x.ft==='admin'?ADMB:DIR_TYPE&&DIR_TYPE[x.ft]?`<span class="chip">${DIR_TYPE[x.ft]}</span>`:''}${!seen||x.mid>seen?'<em class="newb">নতুন</em>':''}</div>
 <small>${x.fd?'📍 '+esc(x.fd)+' · ':''}${dmAgo(x.t)}</small><p>${esc(x.text)}</p>
 <div class="dirb"><button class="btn gold" data-act="dmReply" data-id="${x.mid}">উত্তর দিন</button>${x.ph?`<a class="btn line call" href="tel:${x.ph}">${svg('phone')} কল</a>`:''}<button class="btn line" data-act="dmDel" data-id="${x.mid}" aria-label="মুছুন">মুছুন</button></div></article>`).join(''):(DM.state==='ok'?empty('chat','এখনো কোনো বার্তা আসেনি'):''))}
PART.inbox=dmPaint;
LOAD.inbox=async()=>{DM.seenAtOpen=dmSeen();if(!dmAuth()){dmPaint();return}DM.state='loading';dmPaint();
 try{const ok=await dmFetch();DM.state=ok?'ok':'fail'}catch(e){DM.state='fail'}
 if(DM.state==='ok'&&DM.items.length){try{localStorage.setItem('fn_dm_seen',DM.items.reduce((m,x)=>x.mid>m?x.mid:m,dmSeen()))}catch(e){}DM.unread=0}
 dmPaint()};
Object.assign(A,{
 dmWrite(e){if(!dmAuth())return toast('আগে প্রোফাইলে লগইন করুন');const x=(view==='netw'?NW.items:DIR.items||[]).find(y=>y.id===e.dataset.id);if(!x)return;DM.to={id:x.id,n:x.n};DM.re='';DM.reText='';go('dmw')},
 dmReply(e){const x=DM.items.find(y=>y.mid===e.dataset.id);if(!x)return;DM.to={id:x.f,n:x.fn||'ইউজার'};DM.re=x.mid;DM.reText='“'+x.text.slice(0,80)+(x.text.length>80?'…':'')+'”';go('dmw')},
 async dmSend(){const a=dmAuth();if(!a||!DM.to||DM.busy)return;const text=($('#dmText')||{}).value||'';if(text.trim().length<2)return toast('বার্তা লিখুন');
  DM.sp=!!($('#dmSp')||{}).checked;DM.busy=true;render();
  const r=await postJSON(DM_URL,{action:'send',...a,to:DM.to.id,text,sp:DM.sp,...(DM.re?{re:DM.re}:{})},20000);DM.busy=false;
  if(r.ok){toast('বার্তা পাঠানো হয়েছে ✅');DM.sp=false;if(DM.re)go('inbox');else if(!navBack())go('dir')}
  else{render();const t=$('#dmText');if(t)t.value=text;toast(r.error&&/[া-৿]/.test(r.error)?r.error:r.status===401?'আবার লগইন করুন':r.status===404?'এই ব্যক্তিকে বার্তা পাঠানো যাচ্ছে না':'এখন হলো না, আবার চেষ্টা করুন')}},
 async dmDel(e){const a=dmAuth();if(!a)return;const mid=e.dataset.id;const r=await postJSON(DM_URL,{action:'del',...a,mid},15000);if(r.ok){DM.items=DM.items.filter(x=>x.mid!==mid);dmPaint()}else toast('এখন মোছা গেল না')},
 dmReload(){LOAD.inbox()}
});
