// ---------- রেটের ছবির নিচে লাইক ও কমেন্ট (owner, 25 Dec 2026) ----------
// /api/rate-submissions?pc=1 (Supabase only; the bar is hidden when it is off or cannot be read). Comments open in a sheet of their own (#pcSheet
// on <body>), because the rate screen redraws itself every minute or two and would wipe what is being typed.
const PC={pics:{},got:0,busy:false,on:false,bust:false,open:'',text:'',name:'',edit:false,sending:false};
const PC_URL='/api/rate-submissions?pc=1',PC_ID=/^c-(?:[gbq]|ml)-[a-z0-9]{6,12}-[a-f0-9]{6}-\d{13}-[a-f0-9]{6}$/;
const pcLikes=()=>cmGet('fn_pic_likes',{});
const pcName=()=>pfChatName()||PC.name||(()=>{try{return localStorage.getItem('fn_chat_name')||''}catch(e){return ''}})();
const pcWho=r=>{if(r.who)try{localStorage.setItem('fn_chat_who',r.who)}catch(e){}};
// the picture of a like / comment bar: a rate picture, a book (b-…, booksoc.js) or the question of the day (q-…, quiz.js)
function pcBarIn(id){if(id[0]==='b')return bkBarIn(id);if(id[0]==='m')return inBar(id);if(id[0]==='q')return bkBarIn(id,qzShBtn);const p=PC.pics[id];if(!PC.on||!p)return '';const on=!!pcLikes()[id],n=p.items.length;
 return `${p.vw?`<div class="pcvw">${CMI.eye}<span>${bn(p.vw)} জন দেখেছেন</span></div>`:''}<div class="pcbar"><button class="${on?'on':''}" data-act="pcLike" data-id="${id}" aria-pressed="${on}">${CMI.like}<span>লাইক${p.lk?' '+bn(p.lk):''}</span></button><button data-act="pcOpen" data-id="${id}">${CMI.cmt}<span>কমেন্ট${n?' '+bn(n):''}</span></button></div>`}
const pcBar=id=>`<div class="pcslot" data-pcs="${id}">${pcBarIn(id)}</div>`;
const pcBars=()=>document.querySelectorAll('.pcslot').forEach(e=>{e.innerHTML=pcBarIn(e.dataset.pcs)});
// many ads: only those near the screen are asked for, the rest while scrolling
const pcNear=()=>{const l=[...document.querySelectorAll('.pcslot')],m=l.length>8?l.filter(e=>{const c=(e.closest('article,.card')||e).getBoundingClientRect();return c.bottom>-300&&c.top<innerHeight+900}):l;return [...new Set(m.map(e=>e.dataset.pcs))].slice(0,20)};
let pcSc=0;addEventListener('scroll',()=>{if(pcSc)return;pcSc=setTimeout(()=>{pcSc=0;if(document.querySelector('.pcslot')&&pcNear().some(i=>!PC.pics[i]))pcLoad()},250)},{passive:true});
async function pcLoad(force){const ids=pcNear();
 if(ids.length&&PC.on)pcWatch(); // the screen was just redrawn: watch the new elements
 if(!ids.length||PC.busy||(!force&&Date.now()-PC.got<45000&&ids.every(i=>PC.pics[i])))return;PC.busy=true;let more=false;
 const act=PC.act;
 const n=PC.bust?'&n='+Date.now():'',view0=view;ids.sort();
 try{for(let q=0;q<ids.length;q+=8){const part=ids.slice(q,q+8); // the server answers for 8 at a time
  const {r,j}=await request(PC_URL+'&ids='+part.join(',')+n,{},12000);if(!r.ok||!j||!j.success)throw 0;
  if(act!==PC.act)return; // a like or comment was made meanwhile: this answer is older than what the screen shows
  PC.bust=false;PC.on=j.enabled!==false;PC.got=Date.now();
  for(const i of part){const p=obj(obj(j.pics)[i]);PC.pics[i]={lk:pos(p.lk),vw:pos(p.vw),it:pos(p.it),items:arr(p.items).filter(m=>PC_ID.test(m.id)).map(m=>({id:m.id,t:ts(m.t),name:txt(m.name,30),text:txt(m.text,300),who:txt(m.who,8),pid:txt(m.pid,20),pt:CM_TAG[m.pt]?m.pt:''}))}}
  if(view!==view0)break}
  pcBars();pcList();pcWatch();more=PC.on&&pcNear().some(i=>!PC.pics[i])}catch(e){}finally{PC.busy=false}if(more)pcLoad()}
// "N জন দেখেছেন": a phone counts once per picture, when at least a third of the picture was on screen for a second
let pcIO=null;const pcVT={};
function pcWatch(){if(!('IntersectionObserver'in window))return;if(pcIO)pcIO.disconnect();const done=cmGet('fn_pic_seen',{});
 pcIO=new IntersectionObserver(es=>es.forEach(e=>{const s=e.target.querySelector('.pcslot'),id=s&&s.dataset.pcs;if(!id)return;clearTimeout(pcVT[id]);if(e.isIntersecting)pcVT[id]=setTimeout(()=>id[0]==='m'?pcAdSeen(id):pcView(id),1000)}),{threshold:.33});
 document.querySelectorAll('.pcslot').forEach(s=>{const c=s.dataset.pcs[0]==='m'?s.closest('article'):s.closest('.shot');if(c&&!done[s.dataset.pcs])pcIO.observe(c)})}
// ads: collected for a few seconds and sent together (one request for all that were seen); your own ad does not count
const PCQ=new Set();let pcQT=0;
function pcAdSeen(id){if(document.hidden||PCQ.has(id)||cmGet('fn_ad_seen',{})[id]||inOwn(id))return;PCQ.add(id);clearTimeout(pcQT);pcQT=setTimeout(pcSeenGo,PCQ.size>=10?0:4000)}
async function pcSeenGo(){const l=[...PCQ].slice(0,10);if(!l.length||PC.vs)return;PC.vs=1;const r=await postJSON(PC_URL,{action:'views',pics:l,dev:cmDev()},12000);PC.vs=0;l.forEach(i=>PCQ.delete(i));if(!r.ok)return;
 const d=cmGet('fn_ad_seen',{});for(const i of l){d[i]=1;if(PC.pics[i])PC.pics[i].vw++}const k=Object.keys(d);if(k.length>400)k.slice(0,k.length-400).forEach(x=>delete d[x]);cmSet('fn_ad_seen',d);pcBars();if(PCQ.size)pcQT=setTimeout(pcSeenGo,1500)}
async function pcView(id){if(cmGet('fn_pic_seen',{})[id]||PC['v'+id]||document.hidden)return;PC['v'+id]=1;
 const r=await postJSON(PC_URL,{action:'view',pic:id,dev:cmDev()},12000);PC['v'+id]=0;if(!r.ok)return;
 const d=cmGet('fn_pic_seen',{});d[id]=1;const k=Object.keys(d);if(k.length>100)k.slice(0,k.length-100).forEach(x=>delete d[x]);cmSet('fn_pic_seen',d);
 const p=PC.pics[id];if(p){p.vw=Math.max(p.vw,pos(r.vw));PC.bust=true;pcBars()}}
const pcRow=m=>{const mine=m.who&&m.who===cmWho();
 return `<div class="pcrow">${cmAv(m.name,'sm',m)}<div class="pcrb"><div class="pcbub"><b>${esc(m.name)}</b>${ptTag(CM_TAG,m.pt,'cmtag')}<p>${cmText(m.text)}</p></div><div class="pcrm"><small>${m.pending?'পাঠানো হচ্ছে…':cmAgo(m.t)}</small>${m.pending?'':mine?`<button data-act="pcDel" data-id="${m.id}">মুছুন</button>`:`<button data-act="pcReport" data-id="${m.id}">রিপোর্ট</button>`}</div></div></div>`};
function pcList(end){const p=PC.pics[PC.open],el=document.getElementById('pcList');if(!p||!el)return;
 el.innerHTML=p.items.length?p.items.map(pcRow).join(''):'<p class="pcnone">এখনো কোনো কমেন্ট নেই</p>';
 const h=document.getElementById('pcHead');if(h)h.textContent='কমেন্ট'+(p.items.length?' '+bn(p.items.length):'');if(end)el.scrollTop=el.scrollHeight}
function pcClose(){PC.open='';const s=document.getElementById('pcSheet');if(s)s.remove();document.body.classList.remove('pcopen')}
function pcSheet(){const o=document.getElementById('pcSheet');if(o)o.remove();const n=pcName(),s=document.createElement('div');s.id='pcSheet';
 s.innerHTML=`<div class="pcback" data-act="pcX"></div><div class="pcpanel" role="dialog" aria-modal="true" aria-label="কমেন্ট"><div class="pctop"><b id="pcHead">কমেন্ট</b><button class="pcx" data-act="pcX" aria-label="বন্ধ করুন">${IC_X}</button></div><div id="pcList"></div>
 <div class="pcform">${n?'':`<input id="pcName" data-input="pcname" maxlength="30" placeholder="আপনার নাম" aria-label="আপনার নাম" value="${esc(PC.name)}">`}<div class="pcline"><textarea id="pcText" rows="1" maxlength="300" data-input="pctext" placeholder="কমেন্ট লিখুন…" aria-label="কমেন্ট">${esc(PC.text)}</textarea><button class="pcsend" data-act="pcSend" aria-label="পাঠান"><svg viewBox="0 0 24 24"><path d="M4 12l16-8-5 16-3.5-6.5z"/></svg></button></div>${hp}</div></div>`;
 document.body.appendChild(s);document.body.classList.add('pcopen');pcList(true)}
Object.assign(INPUT,{pcname(el){PC.name=el.value},pctext(el){PC.text=el.value;el.style.height='auto';el.style.height=Math.min(110,el.scrollHeight)+'px'}});
Object.assign(A,{
 async pcLike(e){const id=e.dataset.id,p=PC.pics[id];if(!p||p.liking)return;p.liking=true;PC.act=(PC.act||0)+1;PC.bust=true;
  const set=(v,d)=>{const l=pcLikes();if(v)l[id]=1;else delete l[id];const k=Object.keys(l);if(k.length>100)k.slice(0,k.length-100).forEach(x=>delete l[x]);cmSet('fn_pic_likes',l);p.lk=Math.max(0,p.lk+d);pcBars()};
  const on=!pcLikes()[id];set(on,on?1:-1);
  const r=await postJSON(PC_URL,{action:'like',pic:id,v:on?1:0,dev:cmDev()},12000);p.liking=false;
  if(r.ok){pcWho(r);p.lk=pos(r.lk);pcBars()}else{set(!on,on?-1:1);toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}},
 pcOpen(e){PC.open=e.dataset.id;PC.bust=true;pcSheet();pcLoad(true)},
 pcX(){pcClose()},
 async pcSend(){if(PC.sending)return;const id=PC.open,p=PC.pics[id],text=PC.text.trim(),name=pcName().trim();if(!p)return;
  if(!text)throw 'কিছু লিখুন';if(!name)throw 'আপনার নাম লিখুন';if(badName(name))throw 'এই নামটি ব্যবহার করা যাবে না, অন্য নাম লিখুন';
  PC.sending=true;PC.act=(PC.act||0)+1;PC.bust=true;const m={id:'x',t:Date.now(),name,text,who:cmWho(),pt:typeof admOn==='function'&&admOn()?'admin':'',pending:true},box=()=>document.getElementById('pcText');
  p.items.push(m);PC.text='';const b=box();if(b){b.value='';b.style.height='auto'}pcList(true);pcBars();
  const a=typeof ptAuth==='function'&&ptAuth(),r=await postJSON(PC_URL,{pic:id,name,text,dev:cmDev(),...(a?{gid:a.id,gauth:a.auth}:{}),website:document.querySelector('#pcSheet #hp')?.value||''},15000);
  PC.sending=false;
  if(r.ok&&r.id){pcWho(r);m.id=r.id;m.who=r.who||m.who;m.pending=false;try{localStorage.setItem('fn_chat_name',name)}catch(e){}}
  else{p.items=p.items.filter(x=>x!==m);if(!PC.text){PC.text=text;const t=box();if(t)t.value=text}toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}
  pcList(r.ok);pcBars()},
 pcDel(e){const id=e.dataset.id,pic=PC.open;askYesNo('pcdel'+id,{title:'কমেন্ট মুছবেন?',text:'কমেন্টটি সবার কাছ থেকে মুছে যাবে।',yes:'হ্যাঁ, মুছুন',no:'না, থাকুক',danger:true},async()=>{PC.act=(PC.act||0)+1;PC.bust=true;
  const r=await postJSON(PC_URL,{action:'del',id,dev:cmDev()},12000);if(!r.ok&&r.status!==404)return toast(r.error||'মোছা যায়নি');
  const p=PC.pics[pic];if(p)p.items=p.items.filter(x=>x.id!==id);pcList();pcBars()})},
 async pcReport(e){const r=await postJSON(PC_URL,{action:'report',id:e.dataset.id,dev:cmDev()},12000);toast(r.ok?'রিপোর্ট পাঠানো হয়েছে, ধন্যবাদ':(r.error||'পাঠানো যায়নি'))}
});
