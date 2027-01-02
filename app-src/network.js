// ---------- ফসল নেক্সা নেটওয়ার্ক: everybody in the app (owner, 2 Jan 2027) ----------
// /api/rate-submissions?nw=1 (api/_network.js). Name, kind, company, place, since when; picture as everywhere. A number only when its owner said yes, opened one at a time
// like in the dealer list (A.dirTel, directory.js), and only of dealers, paikars and vets (owner, 2 Jan 2027). The list needs the login. Everybody is told once on Home (#homeNet) and can hide himself or show his number there and in "আমার প্রোফাইল".
const NW={items:[],state:'idle',more:false,p:0,t:'',d:'',q:'',n:0,cnt:null,cat:0,me:null,at:0,busy:false,ask:false};
const NW_URL='/api/rate-submissions?nw=1',NW_T=[['','সবাই'],['farmer','খামারি'],['dealer','ডিলার'],['paikar','পাইকার'],['vet','ডাক্তার'],['company','কোম্পানি'],['visitor','অন্যান্য']];
const NW_LAB={farmer:'খামারি',dealer:'ডিলার / ব্যবসায়ী',paikar:'পাইকার',vet:'পশু চিকিৎসক',company:'কোম্পানির প্রতিনিধি',visitor:'ভিজিটর'};
const nwHome=()=>`<button class="hmc hmcm chatTop nwbox" data-go="netw"><span class="hm2">${['farmer','dealer','paikar','vet'].map(k=>img('pt_'+k)).join('')}</span><b>ফসল নেক্সা নেটওয়ার্ক<i id="nwcnt">${nwCnt()}</i></b></button>`;
const nwCnt=()=>NW.cnt&&NW.cnt.total?bn(NW.cnt.total)+' জন':'';
async function nwCount(){if(NW.cnt&&Date.now()-NW.cat<18e5)return;if(Date.now()-NW.cat<60000)return;NW.cat=Date.now();
 try{const {r,j}=await request(NW_URL,{},12000);if(!r.ok||!j||!j.enabled)return;NW.cnt={total:Number(j.total)||0,counts:obj(j.counts)};const e=document.getElementById('nwcnt');if(e)e.textContent=nwCnt();presPaint();if(view==='netw')nwTabs()}catch(e){}}
const nwDay=t=>t>1.6e12?longDay(new Date(t+216e5).toISOString().slice(0,10)):'';
const nwCard=x=>`<article class="card dircard nwc"><div class="dirh">${av(x.n,'cmav sm',avKey({pid:x.id}))}<b class="nm">${esc(x.n)}${x.me?' <small>(আপনি)</small>':''}</b>${x.v?'<em class="newb ok">✔ যাচাইকৃত</em>':''}</div>
 <div class="dirm"><span class="chip">${NW_LAB[x.t]}</span>${x.co?`<small>🏢 ${esc(x.co)}</small>`:''}${x.d?`<small>📍 ${esc(x.d)}</small>`:''}</div>${nwDay(x.j)?`<div class="dirm"><small>যুক্ত হয়েছেন ${nwDay(x.j)}</small></div>`:''}
 ${x.me?'<div class="dirb"><button class="btn line" data-act="pfOpen">আমার প্রোফাইল</button></div>':`${x.c?`<div class="dirnum">${dirNum(x.id)}</div>`:''}<div class="dirb"><button class="btn gold" data-act="dmWrite" data-id="${x.id}">💬 মেসেজ</button>${admOn()?`<button class="btn line nwx" data-act="nwHide" data-id="${x.id}">লুকান</button>`:''}</div>`}</article>`;
V.netw=()=>head('ফসল নেক্সা নেটওয়ার্ক','users','home')+(dirAuth()?`<main><div id="nwtabs" class="chips scroll"></div><div id="nwown">${nwOwn()}</div><div class="card nwf"><input id="nwq" type="search" data-input="nwq" maxlength="30" placeholder="নাম লিখে খুঁজুন" aria-label="নাম লিখে খুঁজুন" value="${esc(NW.q)}"><select data-change="nwd" aria-label="জেলা বা দেশ">${districtOptions(NW.d,'সব জেলা')}<optgroup label="অন্য দেশ">${GEO.slice(0,geoFirst).map(g=>`<option ${g[1]===NW.d?'selected':''}>${g[1]}</option>`).join('')}</optgroup></select></div><div id="nwlist" class="stack"></div><div id="nwmore"></div></main>`:`<main>${empty('users','নেটওয়ার্ক দেখতে প্রোফাইলে লগইন করুন','<button class="btn gold" data-act="pfOpen">লগইন করুন</button>')}</main>`);
// a dealer, paikar or vet whose number is not shown can open it right here
const nwOwn=()=>{const m=NW.me;return m&&m.id===(dirAuth()||{}).id&&m.can&&m.show&&!m.tel?'<button class="btn gold" data-act="nwTel">📞 আমার নম্বর সবাইকে দেখান</button>':''};
const nwTabs=()=>fill('#nwtabs',NW_T.map(([k,l])=>{const c=NW.cnt?(k?NW.cnt.counts[k]:NW.cnt.total):null;return `<button class="small ${NW.t===k?'on':''}" data-act="nwTab" data-id="${k}" aria-pressed="${NW.t===k}">${l}${c===null||c===undefined?'':' '+bn(c)}</button>`}).join(''));
function nwPaint(){if(view!=='netw')return;nwTabs();
 fill('#nwlist',NW.items.map(nwCard).join('')||(NW.state==='ok'?empty('users','এখানে এখনো কেউ নেই'):''));
 fill('#nwmore',NW.state==='loading'?'<div class="skel" aria-busy="true"><i></i><i></i><i></i></div>':NW.state==='fail'?'<button class="rtdot" data-act="nwRetry" aria-label="আবার আনুন">↻ আবার আনুন</button>':NW.more?'<button class="btn line" data-act="nwMore">আরও দেখুন</button>':'')}
PART.netw=nwPaint;
async function nwLoad(next){const a=dirAuth();if(!a)return;const no=++NW.n,p=next?NW.p+1:0;if(!next)NW.items=[];NW.state='loading';NW.more=false;nwPaint();
 const r=await postJSON(NW_URL,{action:'list',...a,t:NW.t,d:NW.d,c:GEOBY[NW.d]?1:0,q:NW.q.trim(),p},15000);if(no!==NW.n)return; // a newer question is on its way
 if(!r.ok||!Array.isArray(r.items)){NW.state='fail';NW.next=next;if(r.status===401)toast('আবার লগইন করুন');return nwPaint()}
 const had=new Set(NW.items.map(x=>x.id));NW.p=p;NW.more=!!r.more;NW.state='ok';
 NW.items.push(...arr(r.items).filter(x=>/^p-[a-f0-9]{16}$/.test(x.id||'')&&NW_LAB[x.t]&&!had.has(x.id)).map(x=>({id:x.id,n:txt(x.n,40),t:x.t,d:txt(x.d,60),co:txt(x.co,40),j:Number(x.j)||0,c:x.c?1:0,v:x.v?1:0,me:x.me?1:0,m:1})));nwPaint()}
LOAD.netw=()=>{nwCount();nwMine().then(()=>{if(view==='netw')fill('#nwown',nwOwn())});if(!navSkip||!NW.items.length)nwLoad();else nwPaint()};
let nwT=0;
Object.assign(INPUT,{nwq(el){NW.q=el.value;clearTimeout(nwT);nwT=setTimeout(()=>{if(view==='netw')nwLoad()},500)}});
Object.assign(CHANGE,{nwd(el){NW.d=DISTRICTS.includes(el.value)||GEOBY[el.value]?el.value:'';nwLoad()}});
// ---- my own row: told once on Home, later in "আমার প্রোফাইল" ----
const nwGot=()=>{try{return localStorage.getItem('fn_net_ask')===(dirAuth()||{}).id}catch(e){return true}},nwSet=()=>{try{localStorage.setItem('fn_net_ask',dirAuth().id)}catch(e){}NW.ask=false;fill('#homeNet','')};
const nwAsk=()=>NW.ask?`<div class="card dirask"><b>ফসল নেক্সা নেটওয়ার্কে আপনিও আছেন</b><p>অ্যাপে লগইন করা সবাই আপনার নাম, ছবি, ধরন ও জেলা দেখতে পাবেন। ${NW.me&&NW.me.can?'মোবাইল নম্বরও দেখালে খামারিরা সরাসরি কল করতে পারবেন। দেখাব?':'আপনার মোবাইল নম্বর দেখানো হবে না।'}</p><div class="dirb">${NW.me&&NW.me.can?'<button class="btn line" data-act="nwAns" data-id="0">নম্বর দেখাবেন না</button><button class="btn" data-act="nwAns" data-id="1">হ্যাঁ, দেখান</button>':'<button class="btn" data-act="nwAns" data-id="k">ঠিক আছে</button>'}</div><button class="nwoff" data-act="nwAns" data-id="x">নেটওয়ার্কে আমাকে দেখাবেন না</button></div>`:'';
async function nwMine(){const a=dirAuth();if(!a||NW.busy||Date.now()-NW.at<60000)return NW.me;NW.at=Date.now();const r=await postJSON(NW_URL,{action:'mine',...a},12000);if(r.ok&&r.show!==undefined)NW.me={...r,id:a.id};else NW.at=0;return NW.me}
async function nwAskLoad(){if(!dirAuth()||nwGot()||NW.askAt&&Date.now()-NW.askAt<36e5)return;NW.askAt=Date.now();const m=await nwMine();if(!m)return;if(m.asked)return nwSet();NW.ask=true;if(view==='home'&&!DIRQ.row)fill('#homeNet',nwAsk())}
{const h=LOAD.home;LOAD.home=()=>{h();nwCount();setTimeout(nwAskLoad,2500)}}
async function nwSend(o,msg){const a=dirAuth();if(!a||NW.busy)return false;NW.busy=true;const r=await postJSON(NW_URL,{action:'set',...a,...o},20000);NW.busy=false;if(!r.ok){toast(r.error&&/[া-৿]/.test(r.error)?r.error:'এখন হলো না, আবার চেষ্টা করুন');return false}
 NW.me={...r,id:a.id};NW.at=Date.now();nwSet();toast(msg);if(view==='profile')fill('#pfNet',nwPf());if(view==='netw'){fill('#nwown',nwOwn());nwLoad()}return true}
// the two switches in "আমার প্রোফাইল"; a dealer whose number is open through the dealer list switches it there
const nwPf=()=>{const m=NW.me;if(!m||m.id!==(dirAuth()||{}).id||m.adm)return '';return `<button class="btn line" data-act="nwShow">${m.show?'✔ নেটওয়ার্কে আছেন · আমাকে লুকান':'নেটওয়ার্কে আমাকে দেখান'}</button>${m.show&&m.can&&!m.dir?`<button class="btn line" data-act="nwTel">${m.tel?'✔ নেটওয়ার্কে নম্বর দেখা যায় · বন্ধ করুন':'নেটওয়ার্কে আমার নম্বর দেখান'}</button>`:''}`};
{const h=LOAD.profile;LOAD.profile=()=>{if(h)h();nwMine().then(()=>{if(view==='profile')fill('#pfNet',nwPf())})}}
Object.assign(A,{
 nwTab(e){NW.t=NW_LAB[e.dataset.id]?e.dataset.id:'';nwLoad()},nwMore(){if(NW.state==='ok')nwLoad(true)},nwRetry(){nwLoad(NW.next)},
 nwAns(e){const k=e.dataset.id;return k==='x'?nwSend({show:0,tel:0},'আপনাকে নেটওয়ার্কে দেখানো হবে না'):nwSend({show:1,tel:k==='1'?1:0},k==='1'?'আপনার নম্বর এখন সবাই দেখতে পাবে ✔':k==='k'?'ধন্যবাদ':'আপনার নম্বর দেখানো হবে না')},
 nwShow(){const s=NW.me&&NW.me.show?0:1;return nwSend(s?{show:1}:{show:0,tel:0},s?'এখন নেটওয়ার্কে আপনাকে দেখা যাবে ✔':'আপনাকে নেটওয়ার্কে দেখানো হবে না')},
 nwTel(){const t=NW.me&&NW.me.tel?0:1;return nwSend({tel:t},t?'আপনার নম্বর এখন সবাই দেখতে পাবে ✔':'আপনার নম্বর দেখানো হবে না')},
 nwHide(e){const id=e.dataset.id,x=NW.items.find(y=>y.id===id),key='nwhide:'+id;if(!x)return;if(confirmKey!==key){askYesNo(key,{title:x.n+'-কে লুকাবেন?',text:'নেটওয়ার্কে আর দেখা যাবে না। তাঁর প্রোফাইল ও হিসাব থাকবে।',yes:'হ্যাঁ, লুকান',danger:1},()=>A.nwHide(e));return}confirmKey='';
  postJSON(NW_URL,{action:'hide',...dirAuth(),to:id},20000).then(r=>{if(!r.ok)return toast(r.error||'এখন হলো না');NW.items=NW.items.filter(y=>y.id!==id);nwPaint();toast('লুকানো হয়েছে')})}
});
