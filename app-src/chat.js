// ---------- রেট চ্যাট: একজন রেট জানতে চায়, অন্যরা উত্তর দেয় ----------
// /api/rate-submissions?chat=1 (Supabase only). Polled every 8 s while the screen is open and the app is in front;
// after the first load only newer messages are asked for (&after=<id>), so an idle room costs almost nothing.
const CHAT={items:[],state:'idle',enabled:true,q:true,re:'',text:'',name:'',sending:false,timer:0};
try{CHAT.name=localStorage.getItem('fn_chat_name')||''}catch(e){}
const chatWho=()=>{try{return localStorage.getItem('fn_chat_who')||''}catch(e){return ''}};
const chatDev=()=>{try{let id=localStorage.getItem('fn_app_uid');if(!/^[a-z0-9]{16,40}$/.test(id||'')){id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('fn_app_uid',id)}return id}catch(e){return ''}};
const CHAT_URL='/api/rate-submissions?chat=1';
V.rchat=()=>head('রেট চ্যাট','rooster','rates','জানতে চান? জিজ্ঞাসা করুন, জানলে উত্তর দিন')+`<main>
<div class="testbar"><b>নিয়ম:</b> শুধু রেট ও বাজারের কথা লিখুন। অন্যের রেট ভালো করে যাচাই করে সিদ্ধান্ত নিন। লিংক, গালি বা বিজ্ঞাপন দেওয়া যাবে না, এমন মেসেজ মুছে ফেলা হয় ও পাঠানো বন্ধ করা হয়।</div>
<div id="cstat"></div><div id="clist" class="chat"></div><div id="cform"></div></main>`;
function chatLine(m,byId){const mine=m.who&&m.who===chatWho(),par=m.re&&byId.get(m.re);
 return `<div class="msg ${mine?'me':''} ${m.q?'ask':''}" id="m-${m.id}"><div class="mh"><b>${esc(m.name)}</b>${m.q?'<em class="newb ask">রেট জিজ্ঞাসা</em>':''}<small>${ago(m.t)}</small></div>
 ${par?`<div class="quote">↪ ${esc(par.name)}: ${esc(par.text.slice(0,70))}${par.text.length>70?'…':''}</div>`:''}<p>${esc(m.text)}</p>
 <button class="reply" data-act="chatReply" data-id="${m.id}">${m.q?'উত্তর দিন':'জবাব'}</button></div>`}
function chatForm(){const r=CHAT.re&&CHAT.items.find(m=>m.id===CHAT.re);
 return `${r?`<div class="replying">↪ ${esc(r.name)}-কে জবাব: ${esc(r.text.slice(0,60))}<button class="x" data-act="chatNoReply" aria-label="বাতিল">✕</button></div>`:''}
 <div class="chatbox"><div class="seg"><button class="small ${CHAT.q?'on':''}" data-act="chatMode" data-id="1" aria-pressed="${CHAT.q}">❓ রেট জিজ্ঞাসা</button><button class="small ${CHAT.q?'':'on'}" data-act="chatMode" data-id="0" aria-pressed="${!CHAT.q}">💬 উত্তর / কথা</button></div>
 <input data-input="cname" maxlength="30" value="${esc(CHAT.name)}" placeholder="আপনার নাম (সবাই দেখবে)" aria-label="আপনার নাম">
 <textarea id="ctext" class="plain chatin" data-input="ctext" maxlength="300" placeholder="${CHAT.q?'যেমন: নরসিংদীতে আজ ব্রয়লারের রেট কত?':'আপনার জানা রেট বা কথা লিখুন'}" aria-label="মেসেজ">${esc(CHAT.text)}</textarea>${hp}
 <button class="btn gold" data-act="chatSend" id="csend">${CHAT.sending?'পাঠানো হচ্ছে…':'পাঠান'}</button></div>`}
PART.rchat=()=>{
 fill('#cstat',CHAT.state==='fail'?`<div class="testbar"><b>মেসেজ আনা যায়নি।</b> ইন্টারনেট দেখে আবার চেষ্টা হবে। <button class="small" data-act="chatLoad">আবার আনুন</button></div>`:CHAT.state==='loading'&&!CHAT.items.length?'<p class="mut">মেসেজ আনা হচ্ছে…</p>':'');
 if(!CHAT.enabled){fill('#clist','');return fill('#cform','<div class="card">রেট চ্যাট এখন চালু নেই। পরে আবার দেখুন।</div>')}
 const byId=new Map(CHAT.items.map(m=>[m.id,m]));
 const near=innerHeight+scrollY>document.body.scrollHeight-160;
 fill('#clist',CHAT.items.length?CHAT.items.map(m=>chatLine(m,byId)).join(''):(CHAT.state==='ok'?'<div class="card">এখনো কেউ কিছু লেখেননি। প্রথম প্রশ্নটি আপনিই করুন, যেমন আপনার এলাকার আজকের রেট কত।</div>':''));
 if(!$('#ctext'))fill('#cform',chatForm());
 if(near&&CHAT.fresh){CHAT.fresh=false;scrollTo(0,document.body.scrollHeight)}};
async function chatLoad(){if(CHAT.busy||!CHAT.enabled)return;CHAT.busy=true;const last=CHAT.items.length?CHAT.items[CHAT.items.length-1].id:'';
 if(!CHAT.items.length){CHAT.state='loading';PART.rchat()}
 try{const {r,j}=await request(CHAT_URL+(last?'&after='+encodeURIComponent(last):''),{},10000);if(!r.ok||!j||!j.success)throw 0;
  if(j.enabled===false){CHAT.enabled=false;CHAT.state='ok';return PART.rchat()}
  const add=arr(j.items).filter(m=>/^m-\d{13}-[a-f0-9]{6}$/.test(m.id)).map(m=>({id:m.id,t:ts(m.t),name:txt(m.name,30),text:txt(m.text,300),q:m.q===true,re:/^m-\d{13}-[a-f0-9]{6}$/.test(m.re||'')?m.re:'',who:txt(m.who,8)}));
  const have=new Set(CHAT.items.map(m=>m.id)),fresh=add.filter(m=>!have.has(m.id));
  const first=!CHAT.items.length;CHAT.items=last?[...CHAT.items,...fresh].slice(-150):add.slice(-150);
  CHAT.state='ok';CHAT.fresh=first||fresh.length>0;if(first||fresh.length||!last)PART.rchat()}
 catch(e){CHAT.state='fail';if(view==='rchat')PART.rchat()}finally{CHAT.busy=false}}
function chatTick(){clearTimeout(CHAT.timer);if(view!=='rchat')return;if(!document.hidden&&!window.fnAway)chatLoad();CHAT.timer=setTimeout(chatTick,8000)}
LOAD.rchat=()=>{CHAT.items=[];CHAT.state='idle';CHAT.enabled=true;CHAT.re='';chatTick();setTimeout(()=>{if(view==='rchat'&&$('#cform'))PART.rchat()},0)};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='rchat')chatTick()});
Object.assign(INPUT,{cname(el){CHAT.name=el.value},ctext(el){CHAT.text=el.value}});
Object.assign(A,{
 chatLoad(){CHAT.state='idle';chatLoad()},
 chatMode(e){CHAT.q=e.dataset.id==='1';CHAT.re='';fill('#cform',chatForm())},
 chatReply(e){CHAT.re=e.dataset.id;CHAT.q=false;fill('#cform',chatForm());$('#ctext').focus();$('#cform').scrollIntoView({block:'center'})},
 chatNoReply(){CHAT.re='';fill('#cform',chatForm())},
 async chatSend(){if(CHAT.sending)return;const text=CHAT.text.trim(),name=CHAT.name.trim();
  if(!name)throw 'আপনার নাম লিখুন';if(!text)throw 'কিছু লিখুন';
  CHAT.sending=true;$('#csend').disabled=true;$('#csend').textContent='পাঠানো হচ্ছে…';
  const r=await postJSON(CHAT_URL,{text,name,q:CHAT.q&&!CHAT.re,re:CHAT.re,dev:chatDev(),website:$('#hp')?.value||''},15000);
  CHAT.sending=false;
  if(!r.ok){if(view==='rchat'&&$('#csend')){$('#csend').disabled=false;$('#csend').textContent='পাঠান'}return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}
  try{localStorage.setItem('fn_chat_name',name);if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(e){}
  CHAT.text='';CHAT.re='';CHAT.fresh=true;CHAT.state='idle';await chatLoad();fill('#cform',chatForm());scrollTo(0,document.body.scrollHeight)}
});
