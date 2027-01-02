// ---------- red "নতুন" marks (owner, 5 Dec 2026; whole app checked 29 Dec 2026) ----------
// A tile, tab, card or side-menu row shows the mark when its section has something newer than this phone last had it open (localStorage fn_app_seen); opening clears it.
// Newest times: SRC.mkt = one shared answer for ads, "কিনতে চাই", খামারি পোস্ট, dealer list, ready price box and ready picture; the rest is loaded on Home anyway.
// New app features: add {k:<section>, t:'YYYY-MM-DD'} to APP_NEW (7 days or until opened). Built-in books: their own `at`. Reads only. First run: only the last 24 h count.
const APP_NEW=[{k:'guide',t:'2026-12-26'},{k:'health',t:'2027-01-02'},{k:'tpost',t:'2027-01-02'},{k:'netw',t:'2027-01-02'}];
SRC.mkt={u:'/api/market?latest=1',pick:j=>({latest:Number(j.latest)||0,...Object.fromEntries(['quick','pic','comm','tpost','wanted','dir'].map(k=>[k,ts(obj(j.more)[k])]))})};NET.mkt={data:null,state:'idle',at:0};
const NM={seen:{}};
try{NM.seen=JSON.parse(localStorage.getItem('fn_app_seen')||'{}')||{};if(!NM.seen._0){NM.seen._0=Date.now()-86400000;localStorage.setItem('fn_app_seen',JSON.stringify(NM.seen))}}catch(e){NM.seen={_0:Date.now()-86400000}}
const nmSeen=k=>NM.seen[k]||NM.seen._0||0;
function nmNewest(k){const m=NET.mkt.data||{};let t=0;const up=(...x)=>{for(const v of x)if(v>t&&v<Date.now()+864e5)t=v};
 if(k==='rates'){const d=NET.site.data,f=NET.feed.data,r=NET.reports.data,c=NET.chick.data;up(d&&d.updatedAt?Date.parse(d.updatedAt)||0:0,f&&f.at||0,m.quick,m.pic,c&&Object.keys(c.r||{}).length?c.t:0);if(r&&r.date===dhakaDay())for(const l of Object.values(r.d))for(const x of l)up(x.t)}
 else if(k==='books')up(...(NET.books.data||[]).map(x=>x.createdAt||0),...Object.values(BKS).map(b=>b.t0||0),...PBK.map(b=>b.createdAt||0));
 else if(k==='sell')up(m.latest,m.wanted);
 else if(k==='comm')up(m.comm);
 else if(k==='tpost')up(m.tpost);
 else if(k==='dir')up(m.dir);
 else if(k==='vids')up(...vdAll().map(v=>v.d));
 else if(k==='chicks')up(...chAds().map(x=>x.createdAt));
 for(const u of APP_NEW)if(u.k===k&&Date.now()-Date.parse(u.t)<7*864e5)up(Date.parse(u.t));
 return t}
const NM_K=['rates','books','sell','comm','tpost','netw','dir','chicks','guide','tools','vids'];
const nmIs=k=>{const t=nmNewest(k);return t>0&&t>nmSeen(k)};
function nmMark(k){NM.seen[k]=Math.max(Date.now(),nmNewest(k));try{localStorage.setItem('fn_app_seen',JSON.stringify(NM.seen))}catch(e){}}
const nmHere=()=>{let v=view;for(let i=0;v&&i<4;i++){if(NM_K.includes(v))return v;v=PARENT[v]}return ''};
let nmWas='';
function paintNew(){if(document.body.classList.contains('gated'))return;const here=nmHere();
 if(nmWas&&nmWas!==here)nmMark(nmWas);if(here&&(nmWas!==here||nmIs(here)))nmMark(here);nmWas=here; // also on leaving: what you sent yourself there is not new to you
 document.querySelectorAll('.grid3 .tile,nav button,.hmcm,#drawer .dr-item').forEach(b=>{const k=b.dataset.go||(b.dataset.act==='openTools'||(b.getAttribute('href')||'').includes('tools')?'tools':'');let m=b.querySelector('.nmk');
  const show=NM_K.includes(k)&&k!==here&&nmIs(k);
  if(!show){if(m)m.remove();return}if(!m){m=document.createElement('span');m.className='nmk';m.textContent='নতুন';(b.querySelector('.dr-tx')||b).appendChild(m)}})}
document.addEventListener('click',e=>{if(e.target.closest('a.tile[href*="tools"],[data-act="openTools"]'))nmMark('tools')},true);
{const prev=LOAD.home;LOAD.home=()=>{prev&&prev();need('books',{quiet:true});need('mkt',{quiet:true});need('feed',{quiet:true});need('market',{quiet:true})}}
{const w=WATCH.home;WATCH.home=()=>[...w(),'mkt','books','market','vids'];EVERY.vids=1800000;EVERY.mkt=120000;EVERY.books=600000}
{const prev=PART.home;PART.home=()=>{prev&&prev();paintNew()}}

// ---------- a new chat message while the app is open on another screen (owner, 29 Dec 2026: it must reach everybody at once) ----------
// The phone shows no notification while the app is in front, so a bar comes down with the message; a tap opens the chat. One small shared answer every 20 s
// (edge cached 10 s), not on the chat screen itself (that one asks every 2.5-5 s). Never redraws the screen: somebody may be typing.
const CW={shown:'',t:0,busy:false,wait:0};
function cwBar(m){let b=document.getElementById('cwbar');if(!b){b=document.createElement('button');b.id='cwbar';b.setAttribute('role','status');b.onclick=()=>{cwHide();if(typeof pcClose==='function')try{pcClose()}catch(e){}const p=CW.p;if(p){DM.to={id:p,n:dmWho(p).n};if(view==='dmw')render();go('dmw')}else go('rchat')};document.body.appendChild(b)}CW.p=m.p||'';
 b.innerHTML=`${img(m.ic||'chat')}<span><b>${esc(m.n||'লাইভ চ্যাট')}</b><small>${esc(m.x)}</small></span><i>দেখুন</i>`;requestAnimationFrame(()=>b.classList.add('on'));buzz(20);clearTimeout(CW.t);CW.t=setTimeout(cwHide,7000)}
function cwHide(){const b=document.getElementById('cwbar');if(b)b.classList.remove('on')}
async function chatWatch(){if(document.hidden||window.fnAway||CW.busy||Date.now()<CW.wait||navigator.onLine===false||document.body.classList.contains('gated'))return;if(view==='rchat'){if(!CW.p)cwHide();return}CW.busy=true;
 try{const j=await getJSON(SRC.chatmeta.u),n=NET.chatmeta;n.data=SRC.chatmeta.pick(j);n.state='ok';n.at=n.got=Date.now();n.fails=0;paintUnread();
  const l=obj(j.last),id=/^m-\d{13}-[a-f0-9]{6}$/.test(l.id||'')?l.id:'',seen=localStorage.getItem('fn_chat_seen')||'';
  if(id&&id>CW.shown){const first=!CW.shown;CW.shown=id;if(view!=='rchat'&&id>seen&&(l.w===''||l.w!==chatWho())&&!noteOff()&&Date.now()-Number(id.slice(2,15))<(first?60000:180000))cwBar({n:txt(l.n,30),x:txt(l.x,90)})}
 }catch(e){CW.wait=Date.now()+90000}CW.busy=false} // server or net trouble: leave it alone for a while
setInterval(chatWatch,20000);setTimeout(chatWatch,4000);
