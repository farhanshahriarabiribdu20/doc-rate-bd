'use strict';
const KEY='fn_app_v1';
const BIRDS=['ব্রয়লার','সোনালী','কক','লেয়ার','দেশি','হাঁস'];
const blank=()=>({v:1,name:'',batches:[],cur:null,reminders:[]});
let storageOk=true, locked=false, db=blank(); // the stored accounts are read by boot(), at the end
function valid(d){return d&&d.v===1&&Array.isArray(d.batches)&&Array.isArray(d.reminders)&&d.batches.every(b=>b&&typeof b.id==='string'&&Array.isArray(b.logs)&&Array.isArray(b.money))}
// a real calendar date with a sensible year (a date box also accepts 20261 or 0026)
const isDate=v=>typeof v==='string'&&/^(20\d\d)-\d\d-\d\d$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(Date.parse(v)).toISOString().slice(0,10)===v;
// fixes what an earlier version let through, so one mistyped entry does not hide the whole farm
function repair(d){let n=0;if(!baseValid(d)||!Array.isArray(d.reminders))return 0;
 for(const x of [...d.reminders,...d.batches.flatMap(b=>[...b.logs,...b.money])])if(x&&typeof x.date==='string'&&!isDate(x.date)){x.date=today();n++}
 for(const b of d.batches)if(b.startAge>MAX_AGE){b.startAge=MAX_AGE;n++}
 return n}
const KEPT='fn_app_v1_kept', MAX_AGE=2000;
const readKey=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
// stored text that had to be changed or could not be read is copied aside first and never overwritten
function keepAside(raw,why){try{let k=KEPT,i=1;while(localStorage.getItem(k)!==null&&localStorage.getItem(k)!==raw)k=KEPT+'_'+(++i);localStorage.setItem(k,raw);localStorage.setItem(KEPT+'_why',why);localStorage.setItem(KEPT+'_last',k);return true}catch(e){return false}}
function boot(){let raw;try{raw=localStorage.getItem(KEY)}catch(e){storageOk=false;return blank()}
 if(raw===null)return blank();
 let d;try{d=JSON.parse(raw)}catch(e){}
 if(valid(d)&&!repairable(d))return d;
 let fixed=null;try{const c=JSON.parse(raw);if(repair(c)&&valid(c))fixed=c}catch(e){}
 if(fixed){if(!keepAside(raw,'fixed'))locked=true;return fixed}
 if(valid(d))return d;
 // unreadable: if even the copy cannot be made, nothing may be saved over the original
 if(!keepAside(raw,'bad'))locked=true;return blank()}
const repairable=d=>[...d.reminders,...d.batches.flatMap(b=>[...b.logs,...b.money])].some(x=>!isDate(x.date))||d.batches.some(b=>b.startAge>MAX_AGE);
function keptNote(){if(locked)return '<div class="testbar warn"><b>আগের হিসাব পড়তে সমস্যা হয়েছে, আর ফোনে জায়গা নেই।</b> আগের হিসাব যেন মুছে না যায়, তাই নতুন কিছু সেভ হবে না। ফোনের কিছু জায়গা খালি করে অ্যাপটি আবার খুলুন।</div>';
 return ''}
// shown in settings only when old accounts could not be read at all, so that copy can still be sent to us
function keptCard(){const k=readKey(KEPT+'_last'),raw=k&&readKey(KEPT+'_why')==='bad'&&readKey(k);return raw?`<div class="card"><h2>আলাদা করে রাখা আগের হিসাব</h2><p class="mut">আগের লেখা পড়া যায়নি, তাই কপি করে রাখা আছে। আমাদের পাঠালে ফিরিয়ে আনতে সাহায্য করতে পারব।</p><textarea id="kept" readonly aria-label="রাখা কপি">${esc(raw)}</textarea><button class="btn line" data-act="copyKept" style="margin-top:8px">এই কপিটি কপি করুন</button></div>`:''}
function save(){if(locked){toast('সেভ করা যাচ্ছে না: আগের হিসাব রক্ষা করা হচ্ছে');return false}try{localStorage.setItem(KEY,JSON.stringify(db));storageOk=true;if(typeof syncReminders==='function')syncReminders();if(typeof cloudDirty==='function')cloudDirty()}catch(e){storageOk=false;toast('সতর্কতা: এই ফোনে তথ্য সেভ হচ্ছে না');return false}return true}
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const bn=s=>String(s).replace(/[0-9]/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const en=s=>String(s??'').replace(/[০-৯]/g,d=>'০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/,/g,'').trim();
const fmt=n=>bn((Math.round(n*100)/100).toLocaleString('en-IN'));
const tk=n=>(n<0?'−':'')+'৳ '+fmt(Math.abs(n));
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const dt=s=>bn(s.split('-').reverse().join('/'));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const sum=(a,f)=>a.reduce((t,x)=>t+(f(x)||0),0);
function toast(m){const t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',3500)}
const batch=()=>db.batches.find(b=>b.id===db.cur)||db.batches[0];
function stats(b){
 const dead=sum(b.logs,l=>l.dead), sales=b.money.filter(m=>m.type==='sale'), exps=b.money.filter(m=>m.type==='expense');
 const sold=sum(sales,m=>m.birds), cost=sum(exps,m=>m.amount), income=sum(sales,m=>m.amount);
 const due=sum(exps,m=>m.due)-sum(b.money.filter(m=>m.type==='payment'),m=>m.amount);
 const get=sum(sales,m=>m.due)-sum(b.money.filter(m=>m.type==='receive'),m=>m.amount);
 const w=[...b.logs].filter(l=>l.weight>0).sort((x,y)=>x.date.localeCompare(y.date)).pop();
 const age=Math.max(0,Math.round((Date.parse(today())-Date.parse(b.start))/864e5))+b.startAge;
 return {dead,sold,live:b.count-dead-sold,cost,income,due,get,age,feed:sum(b.logs,l=>l.feed),eggs:sum(b.logs,l=>l.eggs),weight:w?w.weight:0}
}
function num(id,{int=false,req=false,max=1e11}={}){const raw=en($('#'+id).value);if(raw===''){if(req)throw 'সব দরকারি ঘর পূরণ করুন';return 0}const n=Number(raw);if(!Number.isFinite(n)||n<0)throw 'সঠিক সংখ্যা লিখুন';if(int&&!Number.isInteger(n))throw 'পূর্ণ সংখ্যা লিখুন';if(n>max)throw 'সংখ্যাটি অনেক বড়, আবার দেখুন';return n}
function dateVal(id){const v=$('#'+id).value;if(!v)throw 'তারিখ দিন';if(!isDate(v))throw 'তারিখটি ঠিক নেই, সাল দেখে আবার দিন';return v}
let view='home', arg=null, confirmKey=null;
const NAVSTACK=[];let navSkip=false;
function navTrack(v,a){if(navSkip||v===view&&a===arg)return;if(v==='home'){NAVSTACK.length=0;return}const top=NAVSTACK[NAVSTACK.length-1];if(top&&top[0]===v){NAVSTACK.pop();return}if(view!=='home')NAVSTACK.push([view,arg]);if(NAVSTACK.length>40)NAVSTACK.shift()}
function navBack(){const t=NAVSTACK.pop();if(!t)return false;navSkip=true;try{go(t[0],t[1])}finally{navSkip=false}return true}
function go(v,a=null){navTrack(v,a);stopSpeak();extra='';remForm=false;if(typeof layer==='object'){shot=null;gate=null;paint()}view=v;arg=a;confirmKey=null;render();scrollTo(0,0);if(typeof LOAD==='object'&&LOAD[v])LOAD[v]()}
let extra='', remForm=false;
const img=(k,n)=>`<img src="${IMG[k]}" alt="" ${n?`width="${n}" height="${n}"`:''}>`;
const svg=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[n]}</svg>`;
const head=(t,ic,back='home',sub='')=>{const [b,a]=back.split(':');const top=NAV.some(n=>n[0]===view)&&!a;return `<header class="head">${top?`<button class="back" data-act="goBack" aria-label="পেছনে যান">${svg('back')}</button><button class="back" data-act="menuOpen" aria-label="মেনু খুলুন">${svg('menu')}</button>`:`<button class="back" data-go="${b}" ${a?`data-arg="${a}"`:''} aria-label="পেছনে যান">${svg('back')}</button>`}<div><h1>${t}</h1></div>${img(ic)}</header>`};
const PATHS={chat:'<path d="M21 11.5a8.5 8.5 0 0 1-12.3 7.6L3 20.5l1.4-5A8.5 8.5 0 1 1 21 11.5z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/>',fav:'<path d="M12 21s-7.5-4.7-9.4-9.3A5.2 5.2 0 0 1 12 6.4a5.2 5.2 0 0 1 9.4 5.3C19.5 16.3 12 21 12 21z"/>',camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',tools:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',home:'<path d="M3 11l9-8 9 8v10H3z"/>',calc:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',tag:'<path d="M3 3h9l9 9-9 9-9-9z"/><circle cx="8" cy="8" r="1.5"/>',shop:'<path d="M3 9l2-5h14l2 5M5 9v11h14V9M3 9h18"/>',heart:'<path d="M12 4v16M4 12h16"/>',back:'<path d="M15 5l-7 7 7 7"/>',phone:'<path d="M5 3h4l2 5-3 2a12 12 0 006 6l2-3 5 2v4c-9 2-18-7-16-16z"/>'};
// a tappable card row: 3D icon, title, one line under it, › or a value on the right
const listrow=(go,ic,t,sub,right='<b class="chev">›</b>',a='')=>`<button class="card item" data-go="${go}" ${a?`data-arg="${a}"`:''}>${img(ic)}<span><b>${t}</b>${sub?`<small>${sub}</small>`:''}</span>${right}</button>`;
const row=(a,b,st='')=>`<div class="row"><span>${a}</span><b style="${st}">${b}</b></div>`;
const field=(id,label,type='text',val='',extra='')=>`<label for="${id}">${label}</label><input id="${id}" type="${type}" value="${esc(val)}" ${extra}>`;
const numf=(id,label)=>field(id,label,'text','','inputmode="decimal" placeholder="০"');
const del=(key,label='মুছুন')=>`<button class="small" data-act="del" data-key="${key}" style="color:#a61b1b">${label}</button>`;
function dueTasks(){return db.reminders.filter(r=>!r.done&&r.date<=today())}
function needLog(){return db.batches.filter(b=>!b.closed&&stats(b).live>0&&!b.logs.some(l=>l.date===today()))}
const TILES=[['guide','book','খামার পরিচালনা গাইড'],['batch','clip','ব্যাচের হিসাব'],['rates','tag','বাজার দর'],['sell','market','কেনা-বেচা'],['health','steth','রোগ শনাক্তকরণ ও সমাধান'],['dir','handshake','ডিলার ও পাইকারের তালিকা'],['remind','alarm','রিমাইন্ডার'],['tools','tool','খামার টুলস'],['books','books','বই'],['contact','phone','যোগাযোগ']];
// most used first for each profile type; the rest sit under "আরও" (owner idea, 6 Dec 2026)
const TILE_TOP={farmer:['guide','rates','sell','health','dir','tools'],dealer:['rates','sell','guide','books','dir','tools'],paikar:['rates','sell','guide','books','dir','tools'],company:['rates','sell','books','tools','dir','contact'],vet:['health','rates','sell','books','dir','tools'],visitor:['rates','sell','books','tools','dir','contact']};
let tilesAll=false;
const homeName=()=>{const w=String(db.name||'').trim().split(/\s+/).filter(x=>!/^(md\.?|mohammad|muhammad|মোঃ|মো:|মোহাম্মদ|মোহাম্মাদ)$/i.test(x));return w[0]||''};
function tileBadge(k){let n=0;if(k==='remind')n=dueTasks().length;else if(k==='batch')n=db.batches.filter(b=>!b.closed&&stats(b).live>0).length;return n?`<em class="tbd">${bn(n)}</em>`:''}
function tilesHtml(){let t;try{t=(JSON.parse(localStorage.getItem('fn_pf')||'null')||{}).type}catch(e){}const top=TILE_TOP[t]||TILE_TOP.farmer,by=Object.fromEntries(TILES.map(x=>[x[0],x]));
 const wide=top.includes('guide')?'batch':'guide',first=top.map(k=>by[k]).filter(Boolean),rest=TILES.filter(x=>!top.includes(x[0])&&x[0]!==wide);
 const one=(x,c)=>x[0]==='tools'?`<a class="tile" href="/app/tools.html">${img(x[1])}${x[2]}</a>`:`<button class="tile${c===true?' gdt':''}" data-go="${x[0]}">${tileBadge(x[0])}${img(x[1])}${x[2]}</button>`;
 return `<div class="grid3">${first.map(one).join('')}${one(by[wide],true)}${tilesAll?rest.map(one).join(''):''}${rest.length?`<button class="tile tmore" data-act="tilesMore" aria-expanded="${tilesAll}"><span class="tmi">${tilesAll?'−':'⋯'}</span>${tilesAll?'কম দেখুন':'আরও'}</button>`:''}</div>`}
const V={};
V.home=()=>{const b=batch(),n=dueTasks().length+needLog().length,s=b&&stats(b);
return `<header class="hero"><div><button class="back" data-act="menuOpen" aria-label="মেনু খুলুন">${svg('menu')}</button><img src="${IMG.logo}" alt="FosholNexa BD লোগো"><div><div class="wm">Foshol<i>Nexa</i><b>BD</b></div><div class="swoosh"></div><strong>আসসালামু আলাইকুম, ${esc(homeName())||'খামারি ভাই'}</strong></div></div></header><main>
${typeof SHOW_WX!=='undefined'&&SHOW_WX?`<div id="wxBox">${wxCard()}</div>`:''}${keptNote()}${typeof cloudNudge==='function'?cloudNudge():''}${n?`<button class="card task" data-go="remind">${img('alarm')}<span style="flex:1"><b>আজকের কাজ: ${bn(n)}টি</b><br><small>${dueTasks().length?bn(dueTasks().length)+'টি রিমাইন্ডার ':''}${needLog().length?bn(needLog().length)+'টি ব্যাচের হিসাব বাকি':''}</small></span><b>›</b></button>`:''}
${typeof healthCards==='function'?healthCards():''}<div id="homeStrip">${typeof homeStrip==='function'?homeStrip():''}</div><div class="hmrow"><button class="hmc hmcm chatTop" data-go="comm"><img class="hmlogo" src="${IMG.logo}" alt="ফসল নেক্সা"><b>কমিউনিটি পোস্ট</b></button><button class="hmc chatTop" data-go="rchat">${img('chat')}<b>লাইভ চ্যাট</b><em class="nw">নতুন</em><em class="unr" hidden></em></button></div><div id="homeSend">${typeof rdCard==='function'?rdCard():''}</div>${tilesHtml()}
<button class="btn gold" data-go="${b?'batch':'new'}">${b?'+ আজকের হিসাব লিখুন':'+ প্রথম ব্যাচ যোগ করুন'}</button>
${b?`<button class="card item strip" data-go="report"><span><b>${esc(b.name)} · ${b.bird}</b><small>বয়স ${bn(s.age)} দিন · জীবিত ${bn(s.live)} · মৃত্যু ${bn(s.dead)}</small><small class="${b.logs.some(l=>l.date===today())?'lg-ok':'lg-todo'}">${b.logs.some(l=>l.date===today())?'✓ আজকের এন্ট্রি দেওয়া হয়েছে':'আজকের এন্ট্রি বাকি'}</small></span><b class="chev">›</b></button>`:''}
<div id="homeDyn">${homeDyn()}</div><div id="homeAds">${typeof homeAds==='function'?homeAds():''}</div>
<div id="onlineBar">${onlineBar()}</div>
${typeof ptCard==='function'?ptCard():''}
${storageOk?'':'<p class="mut foot"><b>এখানে সেভ করা যাচ্ছে না।</b> <a href="#" data-go="backup">সেটিংস ও ব্যাকআপ</a></p>'}</main>`};
V.new=()=>head('নতুন ব্যাচ','chick')+`<main><div class="card">${field('bname','ব্যাচের নাম','text','ব্যাচ '+bn(db.batches.length+1),'maxlength="30"')}
<label for="bird">কোন পাখি?</label><select id="bird">${BIRDS.map(x=>`<option>${x}</option>`).join('')}</select>
${numf('count','কয়টা বাচ্চা বা পাখি?')}${field('start','খামারে আনার তারিখ','date',today(),`max="${today()}"`)}${numf('sage','আনার দিন বয়স কত দিন ছিল? (একদিনের বাচ্চা হলে ১)')}</div><button class="btn" data-act="newBatch">ব্যাচ সেভ করুন</button></main>`;
const picker=()=>`<div class="chips">${db.batches.map(b=>`<button class="small ${b.id===batch().id?'on':''}" data-act="pick" data-id="${b.id}">${esc(b.name)} · ${b.bird}</button>`).join('')}<button class="small" data-go="new">+ নতুন</button></div>`;
V.batch=()=>{const b=batch();if(!b)return V.new();const s=stats(b);
const st=(id,l,u,ic,hide)=>`<div class="step" id="row-${id}" ${hide?'hidden':''}>${img(ic)}<label for="${id}">${l}<small>${u}</small></label><button data-act="step" data-id="${id}" data-d="-1" aria-label="${l} কমান">−</button><input id="${id}" inputmode="decimal" placeholder="০"><button data-act="step" data-id="${id}" data-d="1" aria-label="${l} বাড়ান">+</button></div>`;
return head('ব্যাচের হিসাব','clip','home',esc(b.name)+' · '+b.bird)+`<main>${picker()}${healthCard(b,true)}
<div class="card">${row('বয়স / জীবিত',bn(s.age)+' দিন / '+bn(s.live))}${row('মোট খরচ',tk(s.cost))}${row('বাকি আছে',tk(s.due),'color:#a61b1b')}${s.get>0?row('আমি পাব',tk(s.get),'color:#0f5223'):''}</div>
<div class="card"><h2>আজকের হিসাব লিখুন</h2>${(()=>{const p=prevLog(b);return p?`<button class="btn line prevb" data-act="fillPrev">↻ গতকালের মতো ভরুন${p.feed>0?` (খাবার ${fmt(p.feed)} কেজি)`:''}</button>`:''})()}${st('feed','খাবার','কেজি','feed')}${st('dead','মৃত্যু','টি','dead')}${st('eggs','ডিম','টি','egg')}${st('weight','গড় ওজন','গ্রাম','scale',1)}${st('water','পানি','লিটার','water',1)}${st('temp','তাপমাত্রা','°সে.','thermo',1)}${field('ld','তারিখ','date',today(),`min="${b.start}" max="${today()}"`)}</div>
<div class="grid3 six">${[['weight','ওজন'],['water','পানি'],['temp','তাপমাত্রা']].map(x=>`<button class="small" data-act="more" data-id="${x[0]}" aria-expanded="false">${x[1]}</button>`).join('')}<button class="small" data-go="money" data-arg="expense">খরচ</button><button class="small" data-go="ledger">বাকি</button><button class="small" data-go="money" data-arg="sale">বিক্রি</button></div>
<button class="btn" data-act="saveLog">সেভ করুন</button>
${listrow('sellnow','tag','আজ বিক্রি করলে লাভ কত')}${s.live>0?`<button class="card item" data-act="sellBatch">${img('market')}<span><b>এই ব্যাচ বিক্রির বিজ্ঞাপন দিন</b></span><b class="chev">›</b></button>`:''}${listrow('analysis','graph','বিশ্লেষণ ও গ্রাফ')}${VAC_TYPE[b.bird]?listrow('vaccine','alarm','টিকার রিমাইন্ডার',vacTodo(b).length?bn(vacTodo(b).length)+'টি তারিখ যোগ করা বাকি':'টিকার তারিখ দেখুন'):''}
<button class="btn line" data-go="report">রিপোর্ট দেখুন</button></main>`};
V.money=()=>{const b=batch();if(!b)return V.new();const t=arg||'expense';
const form=t==='expense'?`<label for="cat">কীসের খরচ?</label><select id="cat">${['বাচ্চা কেনা','খাবার (ফিড)','ওষুধ ও টিকা','বিদ্যুৎ','লিটার','শ্রমিক','পরিবহন','অন্যান্য'].map(x=>`<option>${x}</option>`).join('')}</select>${numf('amt','মোট কত টাকা?')}${numf('due','এর মধ্যে বাকি কত? (নগদ হলে ফাঁকা রাখুন)')}${whoField('কার কাছ থেকে কিনলেন? (বাকি থাকলে নাম লিখুন)')}`
:t==='sale'?`<label for="cat">কী বিক্রি করলেন?</label><select id="cat"><option>মুরগি/পাখি</option><option>ডিম</option><option>অন্যান্য</option></select>${numf('birds','কয়টা পাখি? (ডিম বা অন্য হলে ফাঁকা)')}${numf('kg','পাখিগুলোর মোট ওজন কত কেজি? (জানলে, সঠিক এফসিআরের জন্য)')}${numf('amt','মোট বিক্রির টাকা')}${numf('due','এর মধ্যে কত টাকা এখনো পাননি? (সব পেলে ফাঁকা)')}${whoField('কার কাছে বিক্রি করলেন? (বাকি থাকলে নাম লিখুন)')}`
:settleForm(b,t);
const canSave=!['payment','receive'].includes(t)||parties(b,t==='payment'?'pay':'get').some(p=>p.due>0);
return head('টাকার হিসাব','graph','batch')+`<main><p style="margin:0"><b>${esc(b.name)} · ${b.bird}</b></p><div class="grid4">${[['expense','খরচ'],['sale','বিক্রি'],['payment','বাকি শোধ'],['receive','টাকা আদায়']].map(x=>`<button class="small ${t===x[0]?'on':''}" data-go="money" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div><div class="card">${field('md','তারিখ','date',today(),`max="${today()}"`)}${form}</div>${canSave?`<button class="btn" data-act="saveMoney" data-type="${t}">সেভ করুন</button>`:''}<button class="btn line" data-go="ledger" data-arg="${t==='sale'||t==='receive'?'get':'pay'}">বাকির খাতা</button><button class="btn line" data-go="report">রিপোর্ট দেখুন</button></main>`};
V.report=()=>{const b=batch();if(!b)return V.new();const s=stats(b),p=s.income-s.cost;
const items=[...b.logs.map(l=>({...l,k:'log',text:[['খাবার',l.feed,'কেজি'],['মৃত্যু',l.dead,'টি'],['ডিম',l.eggs,'টি'],['ওজন',l.weight,'গ্রাম'],['পানি',l.water,'লি.'],['তাপ',l.temp,'°']].filter(x=>x[1]>0).map(x=>`${x[0]} ${fmt(x[1])} ${x[2]}`).join(' · ')})),...b.money.map(m=>({...m,k:'money',text:(m.type==='payment'||m.type==='receive'?`${m.type==='payment'?'বাকি শোধ':'টাকা আদায়'} ${tk(m.amount)}`:`${m.type==='sale'?'বিক্রি':'খরচ'}: ${esc(m.cat)} ${tk(m.amount)}${m.birds?' · '+bn(m.birds)+'টি':''}${m.kg?' · '+fmt(m.kg)+' কেজি':''}${m.due?' · বাকি '+tk(m.due):''}`)+(m.who?' · '+esc(m.who):'')}))].sort((x,y)=>y.date.localeCompare(x.date)||y.id.localeCompare(x.id));
return head('রিপোর্ট','graph','batch')+`<main>${picker()}<div class="card">${row('বয়স',bn(s.age)+' দিন')}${row('জীবিত',bn(s.live)+'টি')}${row('মৃত্যু',bn(s.dead)+'টি ('+fmt(b.count?s.dead*100/b.count:0)+'%)')}${row('বিক্রি হওয়া পাখি',bn(s.sold)+'টি')}${row('মোট খাবার',fmt(s.feed)+' কেজি')}${row('শেষ গড় ওজন',s.weight?fmt(s.weight)+' গ্রাম':'লেখা হয়নি')}${row('মোট ডিম',bn(s.eggs)+'টি')}</div>
<div class="card"><h2>টাকার হিসাব</h2>${row('মোট খরচ (বাকিসহ)',tk(s.cost))}${row('মোট বিক্রি',tk(s.income))}${row('বাকি আছে',tk(s.due),'color:#a61b1b')}${s.get>0?row('আমি পাব (বিক্রির বাকি)',tk(s.get)):''}${row(s.income?(p>=0?'এখন পর্যন্ত লাভ':'এখন পর্যন্ত ঘাটতি'):'লাভ-লোকসান',s.income?tk(Math.abs(p)):'বিক্রি লিখলে দেখাবে',`font-size:17px;color:${p>=0?'#0f5223':'#a61b1b'}`)}${s.live>0&&s.income?`<p class="mut">এখনো ${bn(s.live)}টি পাখি আছে, তাই এটা চূড়ান্ত হিসাব নয়।</p>`:''}<p class="mut">হিসাব = মোট বিক্রি − মোট খরচ। যে খরচ লেখেননি তা ধরা হয়নি।</p></div>
<button class="btn gold" data-act="shareReport">রিপোর্ট ছবি করে পাঠান</button><div class="grid2"><button class="btn line" data-go="analysis">বিশ্লেষণ</button><button class="btn line" data-go="ledger">বাকির খাতা</button></div>
<h2>সব লেখা</h2>${items.length?items.map(i=>`<div class="card"><b>${dt(i.date)}</b><div>${i.text}</div>${del(i.k+':'+i.id)}</div>`).join(''):'<p class="mut">এখনো কিছু লেখা হয়নি।</p>'}
<div>${del('batch:'+b.id,'এই ব্যাচ পুরো মুছুন')}</div></main>`};
V.remind=()=>{const rs=[...db.reminders].sort((a,b)=>a.date.localeCompare(b.date));
const card=r=>`<div class="card"><div class="lrow">${img('alarm')}<span><b>${esc(r.title)}</b><small>${dt(r.date)}${r.batch?' · '+esc(r.batch):''}${!r.done&&r.date<today()?' · <b class="late">সময় পার হয়েছে</b>':''}</small></span>${r.done?'<b>✓ হয়েছে</b>':''}</div><div class="acts">${del('rem:'+r.id)}${r.done?'':`<button class="small done" data-act="done" data-id="${r.id}">হয়েছে</button>`}</div></div>`;
const sec=(t,l)=>l.length?`<h2>${t}</h2>`+l.map(card).join(''):'';
return head('রিমাইন্ডার','alarm','home','কাজের তালিকা')+`<main>${needLog().map(b=>`<button class="card item" data-act="pickGo" data-id="${b.id}">${img('clip')}<span><b>আজকের হিসাব লেখা</b><small>${esc(b.name)}</small></span><b class="chev">›</b></button>`).join('')}
${sec('আজ ও বাকি কাজ',rs.filter(r=>!r.done&&r.date<=today()))}${sec('সামনে',rs.filter(r=>!r.done&&r.date>today()))}${sec('শেষ হয়েছে',rs.filter(r=>r.done).slice(-5))}
${!rs.length&&!needLog().length?'<div class="card">এখনো কোনো রিমাইন্ডার নেই।</div>':''}
${notifCard()}${db.batches.filter(b=>vacTodo(b).length).map(b=>`<button class="card item" data-act="pickVaccine" data-id="${b.id}">${img('steth')}<span><b>টিকার তারিখ বসান</b><small>${esc(b.name)} · ${b.bird}</small></span><b class="chev">›</b></button>`).join('')}
<p class="mut">টিকার নাম ও তারিখ ভেট বা বাচ্চা সরবরাহকারীর পরামর্শে দিন।</p>
${remForm?`<div class="card"><h2>নতুন রিমাইন্ডার</h2>${field('rt','কী কাজ?','text','','maxlength="80" placeholder="যেমন: টিকা, ওজন মাপা"')}${field('rd','কোন তারিখে?','date',today())}<label for="rb">কোন ব্যাচ?</label><select id="rb"><option value="">সব / নির্দিষ্ট নয়</option>${db.batches.map(b=>`<option>${esc(b.name)}</option>`).join('')}</select></div><button class="btn gold" data-act="addRem">রিমাইন্ডার যোগ করুন</button>`:'<button class="btn gold" data-act="remOpen">+ নতুন রিমাইন্ডার</button>'}</main>`};
// "খামার পরিচালনা গাইড": the website's 16 guide articles (scripts/guides-data.mjs), inlined by build.py as GUIDES, so they open without internet
const GD_SEC=[['শুরু ও পালন',['start-small-broiler-farm','broiler-palon-guide','brooding-first-week','sonali-color-bird-guide','layer-hen-guide']],
 ['প্রতিদিনের যত্ন',['poultry-water-management','poultry-feed-storage-quality','litter-management','poultry-shed-ventilation','summer-winter-care']],
 ['রোগ থেকে সুরক্ষা',['poultry-disease-signs','vaccination-biosecurity']],
 ['হিসাব ও বাজার',['poultry-farm-record-keeping','fcr-feed-conversion','farm-profit-break-even','doc-price-market-guide']]];
const GD_IC={'start-small-broiler-farm':'home','broiler-palon-guide':'broiler','brooding-first-week':'chick','sonali-color-bird-guide':'sonali','layer-hen-guide':'layer','poultry-water-management':'water','poultry-feed-storage-quality':'feed','litter-management':'litter','poultry-shed-ventilation':'fan','summer-winter-care':'thermo','poultry-disease-signs':'steth','vaccination-biosecurity':'syringe','poultry-farm-record-keeping':'clip','fcr-feed-conversion':'scale','farm-profit-break-even':'money','doc-price-market-guide':'graph'};
const GD_ORDER=GD_SEC.flatMap(x=>x[1]),gdOf=i=>GUIDES.find(g=>g.i===i)||GUIDES[0],gdName=g=>g.t.split(':')[0].trim();
V.guide=()=>head('খামার পরিচালনা গাইড','book','home')+`<main>${GD_SEC.map(([n,l])=>`<h2 class="gdh">${n}</h2>${l.map(i=>listrow('topic',GD_IC[i],esc(gdName(gdOf(i))),'',undefined,i)).join('')}`).join('')}</main>`;
V.topic=()=>{const g=gdOf(arg),nx=GD_ORDER[(GD_ORDER.indexOf(g.i)+1)%GD_ORDER.length];
 return head(esc(gdName(g)),GD_IC[g.i],'guide')+`<main class="gdp">${g.s.map(([h,ps])=>`<div class="card"><h2>${esc(h)}</h2>${ps.map(p=>typeof p==='string'?`<p>${esc(p)}</p>`:`<ul>${p.ul.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`).join('')}</div>`).join('')}
 <div class="testbar">সাধারণ তথ্য, ভেট এখনো যাচাই করেননি। রোগ, টিকা বা ওষুধের সিদ্ধান্ত ভেটের পরামর্শে নিন।</div>
 ${!window.FNApp&&'speechSynthesis' in window?'<button class="btn line" data-act="speak">🔊 পড়ে শোনান</button><button class="btn line" data-act="stop">থামান</button>':''}
 <button class="btn" data-go="topic" data-arg="${nx}">পরের লেখা: ${esc(gdName(gdOf(nx)))} ›</button></main>`};
function stopSpeak(){try{speechSynthesis.cancel()}catch(e){}}
function speak(){const g=gdOf(arg),ls=g.s.flatMap(([h,ps])=>[h,...ps.flatMap(p=>typeof p==='string'?[p]:p.ul)]);try{const v=speechSynthesis.getVoices().find(v=>/^bn/i.test(v.lang));if(!v)return toast('এই ফোন বা ব্রাউজারে বাংলা কণ্ঠ পাওয়া যায়নি');stopSpeak();ls.forEach(t=>{const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;speechSynthesis.speak(u)})}catch(e){toast('এখানে পড়ে শোনানো যাচ্ছে না')}}
V.backup=()=>head('সেটিংস ও ব্যাকআপ','clip')+`<main>${keptCard()}<button class="card item" data-act="pfOpen"><span style="font-size:24px">👤</span><span><b>আমার প্রোফাইল</b><small>${typeof PF==='object'&&PF.local?esc(PF.local.name):'নাম, নম্বর ও পিন দিয়ে খুলুন'}</small></span><b class="chev">›</b></button><div id="cbBox">${typeof cbCard==='function'?cbCard():''}</div><div class="card howto"><h2>ব্যাকআপ রাখার নিয়ম</h2><p>আপনার হিসাব <b>শুধু এই ফোনে</b> থাকে। অ্যাপ মুছলে বা ফোন বদলালে বা হারালে, ব্যাকআপ না থাকলে হিসাব আর ফিরবে না।</p><b>ব্যাকআপ রাখুন</b><ol><li>নিচের "ব্যাকআপ ফাইল রাখুন" চাপুন। ফাইলটি ফোনের Download ফোল্ডারে যাবে।</li><li>ফাইলটি নিজের WhatsApp বা Google Drive-এ পাঠিয়ে রাখুন, যাতে ফোন হারালেও থাকে।</li><li>সপ্তাহে অন্তত একবার, আর অ্যাপ মোছা বা ফোন বদলানোর আগে অবশ্যই রাখুন।</li></ol><b>হিসাব ফিরিয়ে আনুন</b><ol><li>ফাইলটি ফোনে নামান।</li><li>"ফাইল থেকে ফিরিয়ে আনুন" ঘরে ফাইলটি বেছে নিন।</li><li>"ফিরিয়ে আনুন" চাপুন, তারপর নিশ্চিত করতে আবার চাপুন।</li></ol></div><div class="card"><h2>ফাইলে ব্যাকআপ</h2><p class="mut">খামারের ব্যাচ, টাকার হিসাব ও রিমাইন্ডার একটি ফাইলে রাখুন। টুলসের হিসাব ও আপনার বিজ্ঞাপন এতে থাকে না।</p><button class="btn gold" data-act="saveBackup">ব্যাকআপ ফাইল রাখুন</button><label for="backupFile">ফাইল থেকে ফিরিয়ে আনুন</label><input id="backupFile" type="file"><div id="fileNote"></div></div><div class="card"><h2>অক্ষরের আকার</h2><button class="btn ${bigOn()?'':'line'}" data-act="bigText" aria-pressed="${bigOn()}" style="margin-top:8px">${bigOn()?'✓ বড় অক্ষর চালু (বন্ধ করতে চাপুন)':'বড় অক্ষর চালু করুন'}</button></div><div class="card"><label for="nm" style="margin:0">আপনার নাম (ইচ্ছা হলে)</label><input id="nm" value="${esc(db.name)}" maxlength="30"><button class="btn line" data-act="name" style="margin-top:8px">নাম সেভ করুন</button></div><div class="card"><h2>ব্যাকআপ রাখুন</h2><textarea id="out" readonly aria-label="ব্যাকআপ লেখা">${esc(JSON.stringify(db))}</textarea><button class="btn" data-act="copy" style="margin-top:8px">ব্যাকআপ কপি করুন</button></div><div class="card"><h2>ব্যাকআপ ফিরিয়ে আনুন</h2><textarea id="in" aria-label="ব্যাকআপ লেখা পেস্ট করুন"></textarea><button class="btn ${confirmKey==='restore'?'red':'line'}" data-act="restore">${confirmKey==='restore'?'নিশ্চিত? আবার চাপুন':'ফিরিয়ে আনুন'}</button></div></main>`;
const NAV=[['home','হোম','home'],['rchat','লাইভ চ্যাট','chat'],['rates','বাজার দর','tag'],['sell','কেনা-বেচা','shop'],['tools','টুলস','tools']];
const PARENT={guide:'home',topic:'guide',new:'batch',money:'batch',report:'batch',feed:'rates',urates:'rates',send:'rates',givers:'rates',comm:'home',dir:'home',board:'home',dmw:'dir',diradd:'dir',inbox:'home',post:'sell',myads:'sell',analysis:'batch',sellnow:'batch',ledger:'batch',vaccine:'batch'};
const IC_X='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const IC_BELL='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5a1.5 1.5 0 0 1 1.5 1.5v.7a6 6 0 0 1 4.5 5.8v3.3l1.7 2.6a1 1 0 0 1-.84 1.55H5.14a1 1 0 0 1-.84-1.55L6 13.8V10.5a6 6 0 0 1 4.5-5.8V4A1.5 1.5 0 0 1 12 2.5zM9.8 19.5h4.4a2.2 2.2 0 0 1-4.4 0z"/></svg>';
const IC_BELL_OFF='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 9.5a6 6 0 0 0-9.6-4.8M6.1 8.2A6 6 0 0 0 6 9.5v4L4.3 16.2a1 1 0 0 0 .84 1.55H17M10 20.3a2 2 0 0 0 4 0M3 3l18 18"/></svg>';
const ICON_WA='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6.5 7-6.5s7 2.5 7 6.5z"/><circle cx="17" cy="9" r="2.5"/><path d="M17.5 13.5c3 .3 4.5 2.3 4.5 5.5h-4.5c0-2.2-.8-4-2.2-5.2z"/></svg>';
const ICON_MSG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16a2 2 0 012 2v11a2 2 0 01-2 2H9l-5 4v-4a2 2 0 01-2-2V5a2 2 0 012-2zm3 6.500h10V8H7zm0 4h7V12H7z"/></svg>';
const fabs=()=>`<div id="fabs"><div class="fab-menu"><a class="fab wa" href="${WA_GROUP}" target="_blank" rel="noopener" aria-label="হোয়াটসঅ্যাপ গ্রুপে ঢুকুন">${ICON_WA}<span>WhatsApp গ্রুপ</span></a><button class="fab fbk" data-act="askOpen" aria-label="মতামত দিন">${ICON_MSG}<span>মতামত দিন</span></button></div><button class="fab-main" data-act="fabToggle" aria-label="সাহায্য ও যোগাযোগ" aria-expanded="false">${ICON_MSG}</button></div>`;
function render(){if(typeof lgRender==='function'&&lgRender())return;const on=PARENT[view]||(NAV.some(n=>n[0]===view)?view:'home');
$('#app').innerHTML=(V[view]||V.home)()+`<nav aria-label="মূল মেনু">${NAV.map(n=>`<button class="${on===n[0]?'on':''}" ${n[0]==='tools'?'data-act="openTools"':'data-go="'+n[0]+'"'}>${svg(n[2])}${n[1]}</button>`).join('')}</nav>${fabs()}`;document.body.classList.toggle('inchat',view==='rchat');document.body.dataset.v=view;
if(typeof PART==='object'&&PART[view])PART[view]();if(typeof paintUnread==='function')paintUnread();if(typeof paintNew==='function')paintNew()}
function copyText(t){const fail=()=>{t.focus();t.select();toast('লেখাটা চেপে ধরে নিজে কপি করুন')};if(window.FNApp){FNApp.copy(t.value);return toast('কপি হয়েছে')}try{navigator.clipboard.writeText(t.value).then(()=>toast('কপি হয়েছে'),fail)}catch(e){fail()}}
const A={
 tilesMore(){tilesAll=!tilesAll;render()},
 openTools(){location.href='/app/tools.html'},
 name(){db.name=$('#nm').value.trim();if(save())toast('নাম সেভ হয়েছে');render()},
 newBatch(){const count=num('count',{int:true,req:true,max:1e6});if(!count)throw 'পাখির সংখ্যা লিখুন';const name=$('#bname').value.trim();if(!name)throw 'ব্যাচের নাম দিন';if(db.batches.some(b=>b.name===name))throw 'এই নামে ব্যাচ আছে, অন্য নাম দিন';const start=dateVal('start');if(start>today())throw 'সামনের তারিখ দেওয়া যাবে না';const b={id:uid(),name,bird:$('#bird').value,count,start,startAge:num('sage',{int:true,max:MAX_AGE}),logs:[],money:[]};db.batches.push(b);db.cur=b.id;save();go('batch');toast('ব্যাচ যোগ হয়েছে')},
 more(e){const r=$('#row-'+e.dataset.id);r.hidden=!r.hidden;e.classList.toggle('on',!r.hidden);e.setAttribute('aria-expanded',String(!r.hidden));if(!r.hidden)$('#'+e.dataset.id).focus();else $('#'+e.dataset.id).value=''},
 remOpen(){remForm=true;render();$('#rt').focus()},
 pick(e){db.cur=e.dataset.id;save();confirmKey=null;render()},
 pickGo(e){db.cur=e.dataset.id;save();go('batch')},
 pickVaccine(e){db.cur=e.dataset.id;save();go('vaccine')},
 step(e){const i=$('#'+e.dataset.id),n=Number(en(i.value))||0;i.value=Math.max(0,Math.round((n+Number(e.dataset.d))*100)/100)},
 saveLog(){const b=batch(),l={id:uid(),date:dateVal('ld'),feed:num('feed'),dead:num('dead',{int:true}),eggs:num('eggs',{int:true}),weight:num('weight'),water:num('water'),temp:num('temp')};if(l.date<b.start||l.date>today())throw 'ব্যাচ আনার দিন থেকে আজকের মধ্যে তারিখ দিন';if(!(l.feed||l.dead||l.eggs||l.weight||l.water||l.temp))throw 'অন্তত একটা তথ্য লিখুন';if(l.dead>stats(b).live)throw 'জীবিত পাখির চেয়ে বেশি মৃত্যু লেখা যাবে না';b.logs.push(l);if(save())toast('হিসাব সেভ হয়েছে');render()},
 saveMoney(e){const b=batch(),type=e.dataset.type,m={id:uid(),type,date:dateVal('md'),amount:num('amt',{req:true})};if(m.date>today())throw 'সামনের তারিখ দেওয়া যাবে না';if(!m.amount)throw 'টাকার পরিমাণ লিখুন';
  if(type==='expense'||type==='sale'){m.cat=$('#cat').value;m.due=num('due');if(m.due>m.amount)throw 'বাকি মোট টাকার চেয়ে বেশি হতে পারে না';const who=$('#who').value.trim().replace(/\s+/g,' ');if(who)m.who=who}
  if(type==='sale'){m.birds=num('birds',{int:true});const kg=num('kg');if(m.cat==='মুরগি/পাখি'&&!m.birds)throw 'কয়টা পাখি বিক্রি করলেন লিখুন';if(m.cat!=='মুরগি/পাখি')m.birds=0;else if(kg)m.kg=kg;if(m.birds>stats(b).live)throw 'জীবিত পাখির চেয়ে বেশি বিক্রি লেখা যাবে না'}
  if(type==='payment'||type==='receive'){const p=parties(b,type==='payment'?'pay':'get').find(p=>p.key===$('#party').value);if(!p||m.amount>p.due+0.001)throw 'বাকির চেয়ে বেশি লেখা যাবে না';if(p.name)m.who=p.name}
  b.money.push(m);const ok=save();settling=null;if(type==='payment'||type==='receive')go('ledger',type==='payment'?'pay':'get');else go('report');if(ok)toast('সেভ হয়েছে')},
 del(e){const key=e.dataset.key;if(confirmKey!==key){askYesNo(key,{title:'মুছে ফেলবেন?',text:'মুছলে এটি আর ফিরে পাবেন না।',yes:'হ্যাঁ, মুছুন',danger:1},()=>A.del(e));return}confirmKey=null;const [k,id]=key.split(':');const b=batch();
  if(k==='rem')db.reminders=db.reminders.filter(r=>r.id!==id);
  if(k==='log')b.logs=b.logs.filter(x=>x.id!==id);
  if(k==='money'){const rest=b.money.filter(x=>x.id!==id);if(!ledgerOk({...b,money:rest})){render();return toast('আগে এই বাকির "শোধ" বা "আদায়" লেখাটি মুছুন')}b.money=rest}
  if(k==='batch'){db.reminders=db.reminders.filter(r=>!String(r.src||'').startsWith('vac:'+id+':'));db.batches=db.batches.filter(x=>x.id!==id);db.cur=db.batches[0]?.id||null;save();return go('home')}
  save();render()},
 addRem(){const title=$('#rt').value.trim();if(!title)throw 'কী কাজ তা লিখুন';db.reminders.push({id:uid(),title,date:dateVal('rd'),batch:$('#rb').value,done:false});remForm=false;if(save())toast('রিমাইন্ডার যোগ হয়েছে');render()},
 done(e){const r=db.reminders.find(r=>r.id===e.dataset.id);r.done=true;save();render()},
 speak, stop:stopSpeak,
 copyKept(){copyText($('#kept'))},
 copy(){copyText($('#out'))},
 restore(){const raw=$('#in').value;let d;try{d=JSON.parse(raw);repair(d)}catch(e){}if(!valid(d))throw 'ব্যাকআপ লেখাটা ঠিক নেই';if(confirmKey!=='restore'){askYesNo('restore',{title:'হিসাব ফিরিয়ে আনবেন?',text:'এই ফোনের এখনকার হিসাব মুছে ব্যাকআপের হিসাব বসবে।',yes:'হ্যাঁ, ফিরিয়ে আনুন',danger:1},()=>A.restore());return}confirmKey=null;db=d;const ok=save();go('home');if(ok)toast('তথ্য ফিরে এসেছে')}
};
// ids and bird names come from restored backups too, so keep them to safe characters
const baseValid=valid;
const strictValid=d=>baseValid(d)&&d.batches.every(b=>/^\w+$/.test(b.id)&&BIRDS.includes(b.bird)&&typeof b.name==='string'&&/^\d{4}-\d\d-\d\d$/.test(b.start)&&Number.isFinite(b.count)&&Number.isFinite(b.startAge)&&[...b.logs,...b.money].every(x=>/^\w+$/.test(x.id)&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&['feed','dead','eggs','weight','water','temp','amount','due','birds','kg'].every(k=>x[k]===undefined||Number.isFinite(x[k]))))&&d.reminders.every(r=>/^\w+$/.test(r.id)&&typeof r.title==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&(r.src===undefined||/^vac:\w+:\d+$/.test(r.src)))&&d.batches.every(b=>b.money.every(m=>['expense','sale','payment','receive'].includes(m.type)&&(m.who===undefined||typeof m.who==='string')));
valid=d=>{try{return !!strictValid(d)}catch(e){return false}}; // a damaged list must say "no", not crash
//@MODULES
document.addEventListener('click',e=>{const el=e.target.closest('[data-go],[data-act]');if(!el)return;e.preventDefault();const fail=err=>{if(typeof err==='string')toast(err);else{console.error(err);toast('কিছু একটা সমস্যা হয়েছে')}};try{const p=el.dataset.act?A[el.dataset.act](el):go(el.dataset.go,el.dataset.arg??null);if(p&&p.catch)p.catch(fail)}catch(err){fail(err)}});
db=boot();
applyBig();syncReminders();
try{speechSynthesis.getVoices()}catch(e){}
window.addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;let d;try{d=JSON.parse(e.newValue)}catch(x){}if(!valid(d))return;
 if(d.batches.some(b=>b.id===db.cur))d.cur=db.cur;db=d;if(['home','report','ledger','analysis'].includes(view))render()});
// /app#sell opens that screen (the tools page's bottom bar uses this)
const first=location.hash.slice(1);
if(first&&Object.hasOwn(V,first)){history.replaceState(null,'',location.pathname);go(first)}else{go('home');if(first==='feedback'){history.replaceState(null,'',location.pathname);openAsk()}}
