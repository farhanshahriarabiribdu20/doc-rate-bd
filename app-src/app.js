'use strict';
const KEY='fn_app_v1';
const BIRDS=['ব্রয়লার','সোনালী','কক','লেয়ার','দেশি','হাঁস'];
const blank=()=>({v:1,name:'',batches:[],cur:null,reminders:[]});
let storageOk=true, db=load();
function valid(d){return d&&d.v===1&&Array.isArray(d.batches)&&Array.isArray(d.reminders)&&d.batches.every(b=>b&&typeof b.id==='string'&&Array.isArray(b.logs)&&Array.isArray(b.money))}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));return valid(d)?d:blank()}catch(e){storageOk=false;return blank()}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db));storageOk=true}catch(e){storageOk=false;toast('সতর্কতা: এই ফোনে তথ্য সেভ হচ্ছে না');return false}return true}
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
 const w=[...b.logs].filter(l=>l.weight>0).sort((x,y)=>x.date.localeCompare(y.date)).pop();
 const age=Math.max(0,Math.round((Date.parse(today())-Date.parse(b.start))/864e5))+b.startAge;
 return {dead,sold,live:b.count-dead-sold,cost,income,due,age,feed:sum(b.logs,l=>l.feed),eggs:sum(b.logs,l=>l.eggs),weight:w?w.weight:0}
}
function num(id,{int=false,req=false}={}){const raw=en($('#'+id).value);if(raw===''){if(req)throw 'সব দরকারি ঘর পূরণ করুন';return 0}const n=Number(raw);if(!Number.isFinite(n)||n<0)throw 'সঠিক সংখ্যা লিখুন';if(int&&!Number.isInteger(n))throw 'পূর্ণ সংখ্যা লিখুন';return n}
function dateVal(id){const v=$('#'+id).value;if(!v)throw 'তারিখ দিন';return v}
let view='home', arg=null, confirmKey=null;
function go(v,a=null){stopSpeak();if(typeof paint==='function'){shot=null;gate=null;paint()}view=v;arg=a;confirmKey=null;render();scrollTo(0,0);if(v==='rates')loadRates()}
const img=(k,n)=>`<img src="${IMG[k]}" alt="" ${n?`width="${n}" height="${n}"`:''}>`;
const head=(t,ic,back='home')=>`<header class="head"><button class="back" data-go="${back}" aria-label="পেছনে যান">‹</button><h1>${t}</h1>${img(ic)}</header>`;
const row=(a,b,st='')=>`<div class="row"><span>${a}</span><b style="${st}">${b}</b></div>`;
const field=(id,label,type='text',val='',extra='')=>`<label for="${id}">${label}</label><input id="${id}" type="${type}" value="${esc(val)}" ${extra}>`;
const numf=(id,label)=>field(id,label,'text','','inputmode="decimal" placeholder="০"');
const del=(key,label='মুছুন')=>`<button class="small" data-act="del" data-key="${key}" style="color:#a61b1b">${confirmKey===key?'নিশ্চিত? আবার চাপুন':label}</button>`;
function dueTasks(){return db.reminders.filter(r=>!r.done&&r.date<=today())}
function needLog(){return db.batches.filter(b=>!b.closed&&!b.logs.some(l=>l.date===today()))}
// the website's own pages, opened inside the app (&from=app shows a "back to the app" button there)
const siteUrl=t=>`/?tab=${t}&from=app`;
const SITE=[['market','cart','কেনাবেচার বাজার','কেনাবেচার বিজ্ঞাপন দেখুন ও দিন'],['doc','chick','বাচ্চার রেট ও ফিডের দাম','রেটের ছবি, ফিডের দাম, ইউজারের দেওয়া দর'],['ready','tag','মুরগি ও ডিমের বাজার','রেটের ছবি, আপনার এলাকার দর, দর পাঠান'],['books','book','বই','পোল্ট্রির বই'],['home','rooster','পুরো ওয়েবসাইট','fosholnexa.com']];
const siteCard=x=>`<a class="card item tools" href="${siteUrl(x[0])}">${img(x[1])}<span><b>${x[2]}</b><br><small>${x[3]}</small></span><b>›</b></a>`;
const V={};
V.home=()=>{const b=batch(),n=dueTasks().length+needLog().length,s=b&&stats(b);
return `<header class="hero"><div><img src="${IMG.logo}" alt="FosholNexa BD লোগো"><div><div class="wm">Foshol<i>Nexa</i><b>BD</b></div><div class="swoosh"></div><strong>আসসালামু আলাইকুম, ${esc(db.name)||'খামারি ভাই'}</strong></div></div></header><main>
<div class="testbar"><b>টেস্ট ভার্সন:</b> তথ্য শুধু এই ফোনের ব্রাউজারে থাকে। <a href="#" data-go="backup">ব্যাকআপ রাখুন</a>${storageOk?'':'<br><b>এখানে সেভ করা যাচ্ছে না।</b>'}</div>
<button class="card task" data-go="remind">${img('alarm')}<span style="flex:1"><b>${n?`আজকের কাজ: ${bn(n)}টি`:'আজ কোনো কাজ বাকি নেই'}</b><br><span style="font-size:13px">${dueTasks().length?bn(dueTasks().length)+'টি রিমাইন্ডার ':''}${needLog().length?bn(needLog().length)+'টি ব্যাচের হিসাব বাকি':''}</span></span><b>›</b></button>
<div class="grid3">${[['batch','clip','ব্যাচের হিসাব'],['rates','tag','বাজার দর'],['sell','rooster','মুরগি বিক্রি'],['health','steth','রোগে সাহায্য'],['guide','book','পালন গাইড'],['remind','alarm','রিমাইন্ডার']].map(x=>`<button class="tile" data-go="${x[0]}">${img(x[1])}${x[2]}</button>`).join('')}</div>
<a class="card item tools" href="/app/tools.html">${img('graph')}<span><b>খামার টুলস</b><br><small>লাভ-ক্ষতি, এফসিআর, টিকা সূচি, ওজন যাচাই ও আরও</small></span><b>›</b></a>
<h2>ওয়েবসাইটের সব সেবা</h2>${SITE.map(siteCard).join('')}<p class="mut">এগুলো খুলতে ইন্টারনেট লাগবে।</p>
<button class="btn gold" data-go="${b?'batch':'new'}">${b?'+ আজকের হিসাব লিখুন':'+ প্রথম ব্যাচ যোগ করুন'}</button>
${b?`<button class="card item" data-go="report" style="background:#0f5223;color:#fff"><span><b>${esc(b.name)} · ${b.bird}</b><br>বয়স ${bn(s.age)} দিন · জীবিত ${bn(s.live)} · মৃত্যু ${bn(s.dead)}</span><b>›</b></button>`:''}
<div class="card"><label for="nm" style="margin:0">আপনার নাম (ইচ্ছা হলে)</label><input id="nm" value="${esc(db.name)}" maxlength="30"><button class="btn line" data-act="name" style="margin-top:8px">নাম সেভ করুন</button></div></main>`};
V.new=()=>head('নতুন ব্যাচ','chick')+`<main><div class="card">${field('bname','ব্যাচের নাম','text','ব্যাচ '+bn(db.batches.length+1),'maxlength="30"')}
<label for="bird">কোন পাখি?</label><select id="bird">${BIRDS.map(x=>`<option>${x}</option>`).join('')}</select>
${numf('count','কয়টা বাচ্চা বা পাখি?')}${field('start','খামারে আনার তারিখ','date',today(),`max="${today()}"`)}${numf('sage','আনার দিন বয়স কত দিন ছিল? (একদিনের বাচ্চা হলে ১)')}</div><button class="btn" data-act="newBatch">ব্যাচ সেভ করুন</button></main>`;
const picker=()=>`<div class="chips">${db.batches.map(b=>`<button class="small ${b.id===batch().id?'on':''}" data-act="pick" data-id="${b.id}">${esc(b.name)} · ${b.bird}</button>`).join('')}<button class="small" data-go="new">+ নতুন</button></div>`;
V.batch=()=>{const b=batch();if(!b)return V.new();const s=stats(b);
const st=(id,l)=>`<div class="step"><label for="${id}">${l}</label><button data-act="step" data-id="${id}" data-d="-1" aria-label="${l} কমান">−</button><input id="${id}" inputmode="decimal" placeholder="০"><button data-act="step" data-id="${id}" data-d="1" aria-label="${l} বাড়ান">+</button></div>`;
return head('ব্যাচের হিসাব','clip')+`<main>${picker()}
<div class="card">${row('বয়স',bn(s.age)+' দিন')}${row('জীবিত / শুরুতে',bn(s.live)+' / '+bn(b.count))}${row('মোট খাবার',fmt(s.feed)+' কেজি')}</div>
<div class="card"><h2>দৈনিক হিসাব লিখুন</h2>${field('ld','তারিখ','date',today(),`min="${b.start}" max="${today()}"`)}${st('feed','খাবার (কেজি)')}${st('dead','মৃত্যু (টি)')}${st('eggs','ডিম (টি)')}${st('weight','গড় ওজন (গ্রাম)')}${st('water','পানি (লিটার)')}${st('temp','তাপমাত্রা (°সে.)')}<p class="mut">যা জানেন শুধু সেটুকু লিখুন। একই দিনে একাধিকবার লিখলে খাবার, পানি, ডিম ও মৃত্যু যোগ হবে।</p></div>
<button class="btn" data-act="saveLog">সেভ করুন</button>
<div class="grid2"><button class="btn gold" data-go="money">টাকার হিসাব</button><button class="btn line" data-go="report">রিপোর্ট দেখুন</button></div></main>`};
V.money=()=>{const b=batch();if(!b)return V.new();const t=arg||'expense';
const form=t==='expense'?`<label for="cat">কীসের খরচ?</label><select id="cat">${['বাচ্চা কেনা','খাবার (ফিড)','ওষুধ ও টিকা','বিদ্যুৎ','লিটার','শ্রমিক','পরিবহন','অন্যান্য'].map(x=>`<option>${x}</option>`).join('')}</select>${numf('amt','মোট কত টাকা?')}${numf('due','এর মধ্যে বাকি কত? (নগদ হলে ফাঁকা রাখুন)')}`
:t==='sale'?`<label for="cat">কী বিক্রি করলেন?</label><select id="cat"><option>মুরগি/পাখি</option><option>ডিম</option><option>অন্যান্য</option></select>${numf('birds','কয়টা পাখি? (ডিম বা অন্য হলে ফাঁকা)')}${numf('amt','মোট বিক্রির টাকা')}`
:`<p>এখন মোট বাকি: <b>${tk(stats(b).due)}</b></p>${numf('amt','কত টাকা বাকি শোধ করলেন?')}`;
return head('টাকার হিসাব','graph','batch')+`<main><p style="margin:0"><b>${esc(b.name)} · ${b.bird}</b></p><div class="chips">${[['expense','খরচ'],['sale','বিক্রি'],['payment','বাকি শোধ']].map(x=>`<button class="small ${t===x[0]?'on':''}" data-go="money" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div><div class="card">${field('md','তারিখ','date',today(),`max="${today()}"`)}${form}</div><button class="btn" data-act="saveMoney" data-type="${t}">সেভ করুন</button><button class="btn line" data-go="report">রিপোর্ট দেখুন</button></main>`};
V.report=()=>{const b=batch();if(!b)return V.new();const s=stats(b),p=s.income-s.cost;
const items=[...b.logs.map(l=>({...l,k:'log',text:[['খাবার',l.feed,'কেজি'],['মৃত্যু',l.dead,'টি'],['ডিম',l.eggs,'টি'],['ওজন',l.weight,'গ্রাম'],['পানি',l.water,'লি.'],['তাপ',l.temp,'°']].filter(x=>x[1]>0).map(x=>`${x[0]} ${fmt(x[1])} ${x[2]}`).join(' · ')})),...b.money.map(m=>({...m,k:'money',text:m.type==='payment'?`বাকি শোধ ${tk(m.amount)}`:`${m.type==='sale'?'বিক্রি':'খরচ'}: ${esc(m.cat)} ${tk(m.amount)}${m.birds?' · '+bn(m.birds)+'টি':''}${m.due?' · বাকি '+tk(m.due):''}`}))].sort((x,y)=>y.date.localeCompare(x.date)||y.id.localeCompare(x.id));
return head('রিপোর্ট','graph','batch')+`<main>${picker()}<div class="card">${row('বয়স',bn(s.age)+' দিন')}${row('জীবিত',bn(s.live)+'টি')}${row('মৃত্যু',bn(s.dead)+'টি ('+fmt(b.count?s.dead*100/b.count:0)+'%)')}${row('বিক্রি হওয়া পাখি',bn(s.sold)+'টি')}${row('মোট খাবার',fmt(s.feed)+' কেজি')}${row('শেষ গড় ওজন',s.weight?fmt(s.weight)+' গ্রাম':'লেখা হয়নি')}${row('মোট ডিম',bn(s.eggs)+'টি')}</div>
<div class="card"><h2>টাকার হিসাব</h2>${row('মোট খরচ (বাকিসহ)',tk(s.cost))}${row('মোট বিক্রি',tk(s.income))}${row('বাকি আছে',tk(s.due),'color:#a61b1b')}${row(s.income?(p>=0?'এখন পর্যন্ত লাভ':'এখন পর্যন্ত ঘাটতি'):'লাভ-লোকসান',s.income?tk(Math.abs(p)):'বিক্রি লিখলে দেখাবে',`font-size:20px;color:${p>=0?'#0f5223':'#a61b1b'}`)}${s.live>0&&s.income?`<p class="mut">এখনো ${bn(s.live)}টি পাখি আছে, তাই এটা চূড়ান্ত হিসাব নয়।</p>`:''}<p class="mut">হিসাব = মোট বিক্রি − মোট খরচ। যে খরচ লেখেননি তা ধরা হয়নি।</p></div>
<h2>সব লেখা</h2>${items.length?items.map(i=>`<div class="card"><b>${dt(i.date)}</b><div>${i.text}</div>${del(i.k+':'+i.id)}</div>`).join(''):'<p class="mut">এখনো কিছু লেখা হয়নি।</p>'}
<div>${del('batch:'+b.id,'এই ব্যাচ পুরো মুছুন')}</div></main>`};
V.remind=()=>{const rs=[...db.reminders].sort((a,b)=>a.date.localeCompare(b.date));
const card=r=>`<div class="card"><b>${esc(r.title)}</b><div class="mut">${dt(r.date)}${r.batch?' · '+esc(r.batch):''}${!r.done&&r.date<today()?' · <b style="color:#a61b1b">সময় পার হয়েছে</b>':''}</div><div class="chips" style="margin-top:6px">${r.done?'<b>✓ হয়েছে</b>':`<button class="small" data-act="done" data-id="${r.id}">হয়েছে</button>`}${del('rem:'+r.id)}</div></div>`;
const sec=(t,l)=>l.length?`<h2>${t}</h2>`+l.map(card).join(''):'';
return head('রিমাইন্ডার','alarm')+`<main>${needLog().map(b=>`<button class="card task" data-act="pickGo" data-id="${b.id}">${img('clip')}<span style="flex:1"><b>${esc(b.name)}</b><br>আজকের হিসাব বাকি</span><b>›</b></button>`).join('')}
${sec('আজ ও বাকি কাজ',rs.filter(r=>!r.done&&r.date<=today()))}${sec('সামনে',rs.filter(r=>!r.done&&r.date>today()))}${sec('শেষ হয়েছে',rs.filter(r=>r.done).slice(-5))}
<div class="card"><h2>নতুন রিমাইন্ডার</h2>${field('rt','কী কাজ?','text','','maxlength="80" placeholder="যেমন: টিকা, ওজন মাপা"')}${field('rd','কোন তারিখে?','date',today())}<label for="rb">কোন ব্যাচ?</label><select id="rb"><option value="">সব / নির্দিষ্ট নয়</option>${db.batches.map(b=>`<option>${esc(b.name)}</option>`).join('')}</select></div><button class="btn gold" data-act="addRem">+ রিমাইন্ডার যোগ করুন</button><p class="mut">টেস্ট ভার্সনে ফোনে নোটিফিকেশন আসবে না। অ্যাপ খুললে কাজের তালিকা দেখা যাবে। টিকার নাম ও তারিখ ভেট বা বাচ্চা সরবরাহকারীর পরামর্শে দিন।</p></main>`};
const GUIDE=[
['chick','বাচ্চা আনার আগে ও পরে',['বাচ্চা আসার আগে ঘর পরিষ্কার করে জীবাণুমুক্ত করুন এবং শুকাতে দিন।','শুকনো পরিষ্কার লিটার বিছান।','বাচ্চা আসার আগেই ঘর গরম করুন এবং খাবার ও পানির পাত্র প্রস্তুত রাখুন।','বাচ্চা বুঝে নেওয়ার সময় সংখ্যা গুনুন। দুর্বল বা মরা বাচ্চা থাকলে লিখে রেখে সরবরাহকারীকে জানান।']],
['grain','খাবার ও পানি',['সব সময় পরিষ্কার পানি রাখুন এবং পানির পাত্র নিয়মিত ধুয়ে দিন।','পাখির ধরন ও বয়স অনুযায়ী খাবার দিন। কোম্পানির নির্দেশিকা দেখুন।','খাবার শুকনো জায়গায়, মেঝে থেকে উঁচুতে রাখুন। ছাতা ধরা খাবার দেবেন না।','খাবার বা পানি খাওয়া হঠাৎ কমলে খেয়াল করুন, দ্রুত কারণ খুঁজুন।']],
['alarm','আলো, তাপ ও বাতাস',['বাচ্চা এক জায়গায় গাদাগাদি করলে ঠান্ডা লাগছে কি না দেখুন।','হাঁ করে শ্বাস নিলে বা ডানা ঝুলিয়ে রাখলে গরম লাগছে কি না দেখুন।','ঘরে বাতাস চলাচল রাখুন, তবে বাচ্চার গায়ে সরাসরি ঠান্ডা বাতাস লাগতে দেবেন না।','লিটার ভিজে গেলে বদলান। ঝাঁঝালো গন্ধ হলে বাতাস চলাচল ও লিটার পরীক্ষা করুন।']],
['steth','টিকা ও জীবাণু থেকে সুরক্ষা',['বাইরের লোক ও গাড়ি খামারে ঢোকা সীমিত রাখুন।','খামারের জন্য আলাদা জুতা ব্যবহার করুন, কাজের আগে ও পরে হাত ধুয়ে নিন।','অসুস্থ পাখি আলাদা রাখুন। মরা পাখি বিক্রি করবেন না, নিরাপদে মাটিচাপা দিন এবং হাত ধুয়ে নিন।','হঠাৎ অনেক পাখি মরলে মরা পাখি খালি হাতে ধরবেন না। দ্রুত উপজেলা প্রাণিসম্পদ অফিসে জানান।','টিকার সময়সূচি ও ওষুধ ভেটের পরামর্শে ঠিক করুন।']],
['cart','বিক্রি ও হিসাব',['প্রতিদিন খাবার, মৃত্যু ও খরচ লিখে রাখুন।','বিক্রির আগে কয়েকটি জায়গার বাজার দর যাচাই করুন।','ওষুধ দেওয়া থাকলে ভেট বা ওষুধের লেবেলে বলা অপেক্ষার সময় শেষ হওয়ার আগে মাংস বা ডিম বিক্রি করবেন না।','টাকা ও বাকির হিসাব সাথে সাথে লিখুন।']]];
V.guide=()=>head('পালন গাইড','book')+`<main><div class="testbar"><b>খসড়া:</b> এগুলো সব পাখির সাধারণ পরামর্শ, ভেট এখনো যাচাই করেননি। পাখিভেদে মাত্রা ও সময়সূচি আলাদা।</div>${GUIDE.map((g,i)=>`<button class="card item" data-go="topic" data-arg="${i}">${img(g[0])}<span><b>${g[1]}</b></span><b>›</b></button>`).join('')}</main>`;
V.topic=()=>{const g=GUIDE[+arg]||GUIDE[0];return head(g[1],g[0],'guide')+`<main><div class="testbar"><b>খসড়া:</b> ভেট যাচাই বাকি।</div>${g[2].map((t,i)=>`<div class="card"><b>${bn(i+1)}।</b> ${t}</div>`).join('')}<button class="btn" data-act="speak">🔊 লেখা পড়ে শোনান</button><button class="btn line" data-act="stop">থামান</button></main>`};
function stopSpeak(){try{speechSynthesis.cancel()}catch(e){}}
function speak(){const g=GUIDE[+arg]||GUIDE[0];try{const v=speechSynthesis.getVoices().find(v=>/^bn/i.test(v.lang));if(!v)return toast('এই ফোন বা ব্রাউজারে বাংলা কণ্ঠ পাওয়া যায়নি');stopSpeak();g[2].forEach(t=>{const u=new SpeechSynthesisUtterance(t);u.voice=v;u.lang=v.lang;speechSynthesis.speak(u)})}catch(e){toast('এখানে পড়ে শোনানো যাচ্ছে না')}}
V.sell=()=>head('মুরগি বিক্রি','rooster')+`<main><a class="btn link" href="${siteUrl('market')}">কেনাবেচার বাজার খুলুন</a><div class="testbar">এটা ওয়েবসাইটের বাজার। বিজ্ঞাপন দিলে তা সবাই দেখতে পাবে, ফোন নম্বরসহ। টাকা বা মাল দেওয়ার আগে ক্রেতা-বিক্রেতা যাচাই করুন।</div></main>`;
V.health=()=>head('রোগে সাহায্য','steth')+`<main><div class="card warn"><b>হঠাৎ অনেক পাখি মরলে দেরি না করে উপজেলা প্রাণিসম্পদ অফিস বা ভেটকে জানান।</b></div><a class="btn link" href="/app/tools.html#disease">রোগ চেনার গাইড খুলুন</a><p class="mut">লক্ষণ বেছে সম্ভাব্য রোগ জানুন। এটা রোগ নির্ণয় নয়, ওষুধ দেওয়ার আগে ভেটের পরামর্শ নিন।</p></main>`;
V.backup=()=>head('ব্যাকআপ','clip')+`<main><div class="card"><h2>ব্যাকআপ রাখুন</h2><p class="mut">নিচের বোতামে কপি করে নিজের কাছে (যেমন WhatsApp-এ নিজেকে) পাঠিয়ে রাখুন।</p><textarea id="out" readonly aria-label="ব্যাকআপ লেখা">${esc(JSON.stringify(db))}</textarea><button class="btn" data-act="copy" style="margin-top:8px">ব্যাকআপ কপি করুন</button></div><div class="card"><h2>ব্যাকআপ ফিরিয়ে আনুন</h2><textarea id="in" aria-label="ব্যাকআপ লেখা পেস্ট করুন"></textarea><p class="mut">এতে এখনকার সব তথ্য বদলে যাবে।</p><button class="btn ${confirmKey==='restore'?'red':'line'}" data-act="restore">${confirmKey==='restore'?'নিশ্চিত? আবার চাপুন':'ফিরিয়ে আনুন'}</button></div></main>`;
const NAV=[['home','হোম','rooster'],['batch','হিসাব','clip'],['rates','বাজার দর','tag'],['sell','বিক্রি','cart'],['health','রোগ','steth']];
function render(){const on={new:'batch',money:'batch',report:'batch'}[view]||(NAV.some(n=>n[0]===view)?view:'home');
$('#app').innerHTML=(V[view]||V.home)()+`<nav aria-label="মূল মেনু">${NAV.map(n=>`<button class="${on===n[0]?'on':''}" data-go="${n[0]}">${img(n[2])}${n[1]}</button>`).join('')}</nav>`}
const A={
 name(){db.name=$('#nm').value.trim();if(save())toast('নাম সেভ হয়েছে');render()},
 newBatch(){const count=num('count',{int:true,req:true});if(!count)throw 'পাখির সংখ্যা লিখুন';const name=$('#bname').value.trim();if(!name)throw 'ব্যাচের নাম দিন';if(db.batches.some(b=>b.name===name))throw 'এই নামে ব্যাচ আছে, অন্য নাম দিন';const start=dateVal('start');if(start>today())throw 'সামনের তারিখ দেওয়া যাবে না';const b={id:uid(),name,bird:$('#bird').value,count,start,startAge:num('sage',{int:true}),logs:[],money:[]};db.batches.push(b);db.cur=b.id;save();go('batch');toast('ব্যাচ যোগ হয়েছে')},
 pick(e){db.cur=e.dataset.id;save();confirmKey=null;render()},
 pickGo(e){db.cur=e.dataset.id;save();go('batch')},
 step(e){const i=$('#'+e.dataset.id),n=Number(en(i.value))||0;i.value=Math.max(0,Math.round((n+Number(e.dataset.d))*100)/100)},
 saveLog(){const b=batch(),l={id:uid(),date:dateVal('ld'),feed:num('feed'),dead:num('dead',{int:true}),eggs:num('eggs',{int:true}),weight:num('weight'),water:num('water'),temp:num('temp')};if(l.date<b.start||l.date>today())throw 'ব্যাচ আনার দিন থেকে আজকের মধ্যে তারিখ দিন';if(!(l.feed||l.dead||l.eggs||l.weight||l.water||l.temp))throw 'অন্তত একটা তথ্য লিখুন';if(l.dead>stats(b).live)throw 'জীবিত পাখির চেয়ে বেশি মৃত্যু লেখা যাবে না';b.logs.push(l);if(save())toast('হিসাব সেভ হয়েছে');render()},
 saveMoney(e){const b=batch(),type=e.dataset.type,m={id:uid(),type,date:dateVal('md'),amount:num('amt',{req:true})};if(!m.amount)throw 'টাকার পরিমাণ লিখুন';if(type==='expense'){m.cat=$('#cat').value;m.due=num('due');if(m.due>m.amount)throw 'বাকি মোট টাকার চেয়ে বেশি হতে পারে না'}if(type==='sale'){m.cat=$('#cat').value;m.birds=num('birds',{int:true});if(m.cat==='মুরগি/পাখি'&&!m.birds)throw 'কয়টা পাখি বিক্রি করলেন লিখুন';if(m.cat!=='মুরগি/পাখি')m.birds=0;if(m.birds>stats(b).live)throw 'জীবিত পাখির চেয়ে বেশি বিক্রি লেখা যাবে না'}if(type==='payment'&&m.amount>stats(b).due+0.001)throw 'বাকির চেয়ে বেশি শোধ লেখা যাবে না';b.money.push(m);const ok=save();go('report');if(ok)toast('সেভ হয়েছে')},
 del(e){const key=e.dataset.key;if(confirmKey!==key){confirmKey=key;const y=scrollY;render();scrollTo(0,y);return}confirmKey=null;const [k,id]=key.split(':');const b=batch();
  if(k==='rem')db.reminders=db.reminders.filter(r=>r.id!==id);
  if(k==='log')b.logs=b.logs.filter(x=>x.id!==id);
  if(k==='money'){const rest=b.money.filter(x=>x.id!==id);if(stats({...b,money:rest}).due<-0.001){render();return toast('আগে এই খরচের "বাকি শোধ" লেখাটি মুছুন')}b.money=rest}
  if(k==='batch'){db.batches=db.batches.filter(x=>x.id!==id);db.cur=db.batches[0]?.id||null;save();return go('home')}
  save();render()},
 addRem(){const title=$('#rt').value.trim();if(!title)throw 'কী কাজ তা লিখুন';db.reminders.push({id:uid(),title,date:dateVal('rd'),batch:$('#rb').value,done:false});if(save())toast('রিমাইন্ডার যোগ হয়েছে');render()},
 done(e){const r=db.reminders.find(r=>r.id===e.dataset.id);r.done=true;save();render()},
 speak, stop:stopSpeak, refresh(){loadRates(true)},
 copy(){const t=$('#out');const fail=()=>{t.focus();t.select();toast('লেখাটা চেপে ধরে নিজে কপি করুন')};try{navigator.clipboard.writeText(t.value).then(()=>toast('কপি হয়েছে'),fail)}catch(e){fail()}},
 restore(){const raw=$('#in').value;let d;try{d=JSON.parse(raw)}catch(e){}if(!valid(d))throw 'ব্যাকআপ লেখাটা ঠিক নেই';if(confirmKey!=='restore'){confirmKey='restore';const b=document.querySelector('[data-act=restore]');b.textContent='নিশ্চিত? আবার চাপুন';b.className='btn red';return}confirmKey=null;db=d;save();go('home');toast('তথ্য ফিরে এসেছে')}
};
// ids and bird names come from restored backups too, so keep them to safe characters
const baseValid=valid;
valid=d=>baseValid(d)&&d.batches.every(b=>/^\w+$/.test(b.id)&&BIRDS.includes(b.bird)&&typeof b.name==='string'&&/^\d{4}-\d\d-\d\d$/.test(b.start)&&Number.isFinite(b.count)&&Number.isFinite(b.startAge)&&[...b.logs,...b.money].every(x=>/^\w+$/.test(x.id)&&/^\d{4}-\d\d-\d\d$/.test(x.date)&&['feed','dead','eggs','weight','water','temp','amount','due','birds'].every(k=>x[k]===undefined||Number.isFinite(x[k]))))&&d.reminders.every(r=>/^\w+$/.test(r.id)&&typeof r.title==='string'&&/^\d{4}-\d\d-\d\d$/.test(r.date));
//@MODULES
document.addEventListener('click',e=>{const el=e.target.closest('[data-go],[data-act]');if(!el)return;e.preventDefault();try{if(el.dataset.act)A[el.dataset.act](el);else go(el.dataset.go,el.dataset.arg??null)}catch(err){if(typeof err==='string')toast(err);else{console.error(err);toast('কিছু একটা সমস্যা হয়েছে')}}});
if(!valid(db))db=blank();
try{speechSynthesis.getVoices()}catch(e){}
render();
