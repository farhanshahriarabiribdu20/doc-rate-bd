// Batch analysis and charts, the dues ledger, vaccine reminders, report picture, backup file, large text.
// Standard weight and vaccine tables are the website's own (src/utils/farmCalc.js).
// no weight / FCR standard for the other birds on purpose: without a checked table a healthy batch would turn yellow or red
const STD_TYPE={'ব্রয়লার':'broiler','সোনালী':'sonali'};
const VAC_TYPE={'ব্রয়লার':'broiler','কালার বার্ড':'color','সোনালী':'sonali','কক':'sonali','লেয়ার':'layer','ফাওমি':'fayoumi','দেশি':'desi'};
const dayMs=864e5;
const isoAdd=(iso,n)=>new Date(Date.parse(iso)+n*dayMs).toISOString().slice(0,10);
const ageOn=(b,date)=>Math.max(0,Math.round((Date.parse(date)-Date.parse(b.start))/dayMs))+b.startAge;
const isBirdSale=m=>m.type==='sale'&&m.birds>0;

// ---------- analysis ----------
function analyse(b){
 const s=stats(b),weighed=b.logs.filter(l=>l.weight>0).sort((x,y)=>x.date.localeCompare(y.date)),last=weighed[weighed.length-1];
 const o={s,weighed,placed:b.count-s.dead};
 o.costPerBird=o.placed>0&&s.cost>0?s.cost/o.placed:0;
 o.eggCost=s.eggs>0&&s.cost>0?s.cost/s.eggs:0;
 if(last){
  const upto=x=>x.date<=last.date,sales=b.money.filter(m=>isBirdSale(m)&&upto(m));
  const dead=sum(b.logs.filter(upto),l=>l.dead),sold=sum(sales,m=>m.birds),live=b.count-dead-sold,kgKnown=sales.every(m=>m.kg>0);
  // live weight produced up to the weighing day: birds still there at that weight, plus birds already sold
  const kg=live*last.weight/1000+(kgKnown?sum(sales,m=>m.kg):sold*last.weight/1000);
  const feed=sum(b.logs.filter(upto),l=>l.feed);
  o.weighDate=last.date;o.weighAge=ageOn(b,last.date);o.fcr=feed>0&&kg>0?feed/kg:0;o.fcrRough=!kgKnown;
  o.feedDays=new Set(b.logs.filter(l=>upto(l)&&l.feed>0).map(l=>l.date)).size;o.ageDays=o.weighAge-b.startAge+1;
  const type=STD_TYPE[b.bird];
  if(type){const t=FARM.GROWTH_REF[type],end=t[t.length-1].day;
   if(o.weighAge>=7&&o.weighAge<=end){const i=FARM.idealAt(type,o.weighAge);o.stdWeight=i.w*1000;o.stdFcr=i.w>0?i.f/i.w:0}}
  const soldAll=b.money.filter(isBirdSale),allKnown=soldAll.every(m=>m.kg>0);
  const totalKg=s.live*last.weight/1000+(allKnown?sum(soldAll,m=>m.kg):sum(soldAll,m=>m.birds)*last.weight/1000);
  o.costPerKg=totalKg>0&&s.cost>0?s.cost/totalKg:0;
  o.liveKg=s.live*last.weight/1000;
  // price per kg the remaining birds must fetch so that all sales cover all written costs
  o.breakEven=o.liveKg>0&&s.cost>s.income?(s.cost-s.income)/o.liveKg:0;
 }
 return o
}
const dec=(n,d=2)=>bn(n.toFixed(d));
// one y axis per chart; the standard is a dashed grey reference line; every number is also in the table below
function chart(id,{points,std=[],unit,bars=false,label}){
 const W=340,H=170,L=44,R=10,T=10,B=26;
 const all=[...points,...std],xs=all.map(p=>p.x),x0=Math.min(...xs),x1=Math.max(...xs),top=Math.max(...all.map(p=>p.y),1);
 const step=(()=>{const raw=top/3,m=10**Math.floor(Math.log10(raw));return [1,2,5,10].map(k=>k*m).find(v=>v>=raw)})(),yMax=Math.ceil(top/step)*step;
 const bw=bars?Math.max(2,Math.min(16,(W-L-R)/(x1-x0+1)-2)):0,pad=bars?bw/2+2:5;
 const X=x=>x1===x0?(L+W-R)/2:L+pad+(x-x0)/(x1-x0)*(W-L-R-2*pad),Y=y=>T+(H-T-B)*(1-y/yMax);
 let g='';for(let v=0;v<=yMax+step/2;v+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" class="grid"/><text x="${L-5}" y="${Y(v)+4}" text-anchor="end">${fmt(v)}</text>`;
 g+=`<text x="${X(x0)}" y="${H-8}" text-anchor="start">${bn(x0)} দিন</text>${x1>x0?`<text x="${X(x1)}" y="${H-8}" text-anchor="end">${bn(x1)} দিন</text>`:''}`;
 const path=l=>l.map((p,i)=>(i?'L':'M')+X(p.x).toFixed(1)+' '+Y(p.y).toFixed(1)).join('');
 const tip=p=>`data-act="tip" data-tip="${id}" data-text="${bn(p.x)} দিন বয়সে: ${fmt(p.y)} ${unit}"`;
 const marks=bars?points.map(p=>`<rect class="mark" x="${X(p.x)-bw/2}" y="${Y(p.y)}" width="${bw}" height="${Math.max(0,Y(0)-Y(p.y))}" rx="2"/><rect class="hit" x="${X(p.x)-Math.max(bw,14)/2}" y="${T}" width="${Math.max(bw,14)}" height="${H-T-B}" ${tip(p)}/>`).join('')
  :`<path class="line" d="${path(points)}"/>`+points.map(p=>`<circle class="dot" cx="${X(p.x)}" cy="${Y(p.y)}" r="4.5"/><circle class="hit" cx="${X(p.x)}" cy="${Y(p.y)}" r="13" ${tip(p)}/>`).join('');
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${g}${std.length>1?`<path class="std" d="${path(std)}"/>`:''}${marks}</svg>${std.length>1?'<div class="legend"><span><i class="k1"></i>আপনার মুরগি</span><span><i class="k2"></i>প্রচলিত আদর্শ</span></div>':''}
<details><summary>সংখ্যায় দেখুন</summary>${points.map(p=>row(bn(p.x)+' দিন বয়স',fmt(p.y)+' '+unit)).join('')}</details>`
}
function byDate(b,key){const m=new Map();for(const l of b.logs)if(l[key]>0)m.set(l.date,(m.get(l.date)||0)+l[key]);return [...m].sort((a,c)=>a[0].localeCompare(c[0])).map(([d,y])=>({x:ageOn(b,d),y}))}
V.analysis=()=>{const b=batch();if(!b)return V.new();const a=analyse(b),s=a.s;
 const stat=(t,v,sub='')=>`<div class="card stat"><small>${t}</small><b>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
 const weights=new Map();for(const l of a.weighed)weights.set(ageOn(b,l.date),l.weight);
 const wp=[...weights].map(([x,y])=>({x,y})),type=STD_TYPE[b.bird];
 let std=[];if(type&&wp.length){const t=FARM.GROWTH_REF[type],end=t[t.length-1].day,from=Math.min(wp[0].x,end),to=Math.min(wp[wp.length-1].x,end);
  for(const d of [...new Set([from,...t.map(r=>r.day).filter(d=>d>from&&d<to),to])])std.push({x:d,y:Math.round(FARM.idealAt(type,d).w*1000)})}
 const deaths=byDate(b,'dead');let total=0;const cum=deaths.map(p=>({x:p.x,y:total+=p.y}));
 const feed=byDate(b,'feed'),laying=b.bird==='লেয়ার'||(['হাঁস','ফাওমি','দেশি'].includes(b.bird)&&s.eggs>0),eggs=byDate(b,'eggs');
 const diff=a.stdWeight?Math.round((a.weighed[a.weighed.length-1].weight-a.stdWeight)/a.stdWeight*100):null;
 return head('ব্যাচের বিশ্লেষণ','graph','batch',esc(b.name)+' · '+b.bird)+`<main>${picker()}
<div class="grid2">${stat('এফসিআর (FCR)',a.fcr?dec(a.fcr):'——',a.fcr?`${bn(a.weighAge)} দিন বয়সে${a.stdFcr?' · আদর্শ '+dec(a.stdFcr):''}`:'খাবার ও ওজন লিখলে দেখাবে')}
${stat('শেষ গড় ওজন',s.weight?fmt(s.weight)+' গ্রাম':'——',diff===null?'':`আদর্শ ${fmt(Math.round(a.stdWeight))} গ্রাম · ${diff>=0?bn(diff)+'% বেশি':bn(-diff)+'% কম'}`)}
${stat('মৃত্যুহার',fmt(b.count?s.dead*100/b.count:0)+'%',bn(s.dead)+'টি')}${stat('প্রতি পাখিতে খরচ',a.costPerBird?tk(a.costPerBird):'——',a.costPerBird?'মৃত বাদে '+bn(a.placed)+'টিতে ভাগ':'খরচ লিখলে দেখাবে')}
${laying?stat('প্রতি ডিমে খরচ',a.eggCost?tk(a.eggCost):'——','শুরু থেকে সব খরচ ধরে'):stat('প্রতি কেজি উৎপাদন খরচ',a.costPerKg?tk(a.costPerKg):'——',a.costPerKg?'':'খরচ ও ওজন লিখলে দেখাবে')}
${laying?stat('মোট ডিম',bn(s.eggs)+'টি'):stat('লোকসান এড়াতে দর',a.breakEven?tk(a.breakEven)+' /কেজি':a.liveKg&&s.cost?'খরচ উঠে গেছে':'——',a.breakEven?`বাকি ${bn(s.live)}টি (প্রায় ${fmt(Math.round(a.liveKg))} কেজি) বিক্রিতে · ওজন মাপা ${bn(a.weighAge)} দিন বয়সে`:'')}</div>
${a.fcr&&(a.feedDays<a.ageDays||a.fcrRough)?`<div class="testbar">${a.feedDays<a.ageDays?`ওজন মাপার দিন পর্যন্ত ${bn(a.ageDays)} দিনের মধ্যে ${bn(a.feedDays)} দিনের খাবার লেখা আছে। কোনো দিনের খাবার বাদ থাকলে এফসিআর আসলের চেয়ে ভালো দেখাবে। `:''}${a.fcrRough?'বিক্রির মোট কেজি লেখা না থাকায় এফসিআর আনুমানিক।':''}</div>`:''}
${wp.length?`<div class="card"><h2>ওজন (গ্রাম)</h2>${chart('w',{points:wp,std,unit:'গ্রাম',label:'বয়স অনুযায়ী গড় ওজন'})}</div>`:''}
${feed.length?`<div class="card"><h2>প্রতিদিনের খাবার (কেজি)</h2>${chart('f',{points:feed,unit:'কেজি',bars:true,label:'প্রতিদিনের খাবার'})}</div>`:''}
${cum.length?`<div class="card"><h2>মোট মৃত্যু (টি)</h2>${chart('d',{points:cum,unit:'টি',label:'বয়স অনুযায়ী মোট মৃত্যু'})}</div>`:''}
${eggs.length?`<div class="card"><h2>প্রতিদিনের ডিম (টি)</h2>${chart('e',{points:eggs,unit:'টি',bars:true,label:'প্রতিদিনের ডিম'})}</div>`:''}
${!wp.length&&!feed.length&&!cum.length&&!eggs.length?'<div class="card">প্রতিদিনের হিসাব লিখলে এখানে গ্রাফ দেখাবে।</div>':''}
<p class="mut">সব হিসাব আপনার লেখা তথ্য থেকে। যে খরচ বা খাবার লেখেননি তা ধরা হয়নি। আদর্শ ওজন ও এফসিআর প্রচলিত আনুমানিক মান, জাত ও খামারভেদে আলাদা হয়।</p>
<button class="btn gold" data-act="shareReport">রিপোর্ট ছবি করে পাঠান</button><button class="btn line" data-act="shareReportText">WhatsApp-এ লেখা পাঠান</button><button class="btn line" data-go="report">পুরো রিপোর্ট দেখুন</button></main>`};
A.tip=e=>{const t=$('#tip-'+e.dataset.tip);if(t){t.textContent=e.dataset.text;t.classList.add('on')}};

// ---------- বাকির খাতা ----------
const partyKey=n=>String(n||'').trim().replace(/\s+/g,' ').toLowerCase();
// side 'pay': what the farmer owes (expenses on credit minus payments). side 'get': what buyers owe him.
const SIDE={pay:{owe:'expense',settle:'payment',title:'দিতে হবে',verb:'বাকি শোধ'},get:{owe:'sale',settle:'receive',title:'পাব',verb:'টাকা আদায়'}};
function parties(b,side){const d=SIDE[side],map=new Map();
 for(const m of b.money){const amt=m.type===d.owe?(m.due||0):m.type===d.settle?-m.amount:0;if(!amt)continue;const k=partyKey(m.who),p=map.get(k)||{key:k,name:String(m.who||'').trim(),due:0};p.due=Math.round((p.due+amt)*100)/100;if(!p.name&&m.who)p.name=m.who;map.set(k,p)}
 return [...map.values()]}
const owed=(b,side)=>sum(parties(b,side),p=>p.due);
// a settlement must never be larger than what that person still has outstanding
const ledgerOk=b=>['pay','get'].every(side=>parties(b,side).every(p=>p.due>-0.001));
const knownNames=()=>[...new Map(db.batches.flatMap(b=>b.money).filter(m=>m.who).map(m=>[partyKey(m.who),m.who])).values()];
const whoField=label=>`${field('who',label,'text','','maxlength="40" list="names" autocomplete="off" placeholder="যেমন: দোকান বা ব্যক্তির নাম"')}<datalist id="names">${knownNames().map(n=>`<option value="${esc(n)}">`).join('')}</datalist>`;
let ledgerSide='pay';
V.ledger=()=>{if(arg==='get'||arg==='pay')ledgerSide=arg;const side=ledgerSide,d=SIDE[side];
 const groups=new Map();
 for(const b of db.batches)for(const p of parties(b,side)){if(p.due<=0)continue;const g=groups.get(p.key)||{name:p.name,total:0,items:[]};g.total+=p.due;g.items.push({b,p});groups.set(p.key,g)}
 const list=[...groups.values()].sort((x,y)=>y.total-x.total),total=sum(list,g=>g.total);
 const other=side=>sum(db.batches,b=>owed(b,side));
 return head('বাকির খাতা','money','batch','সব ব্যাচ মিলিয়ে')+`<main><div class="grid2">${['pay','get'].map(k=>`<button class="small two ${side===k?'on':''}" data-go="ledger" data-arg="${k}">${k==='pay'?'আমি দেব':'আমি পাব'}<b>${tk(other(k))}</b></button>`).join('')}</div>
${list.map(g=>`<div class="card"><div class="lrow">${img('money')}<span><b>${g.name?esc(g.name):'নাম লেখা হয়নি'}</b><small>${side==='pay'?'তাকে দিতে হবে':'তার কাছে পাবেন'}</small></span><b class="price">${tk(g.total)}</b></div>${g.items.map(i=>`<div class="row"><span>${esc(i.b.name)} · ${tk(i.p.due)}</span><button class="small done" data-act="settle" data-id="${i.b.id}" data-side="${side}" data-who="${esc(i.p.key)}">${d.verb}</button></div>`).join('')}</div>`).join('')||`<div class="card">${side==='pay'?'কাউকে কোনো বাকি নেই।':'কারো কাছে কোনো বাকি পাওনা নেই।'}</div>`}
${total?`<button class="btn line" data-act="shareLedger">তালিকা পাঠান</button>`:''}
<button class="btn gold" data-go="money" data-arg="${side==='pay'?'expense':'sale'}">${side==='pay'?'+ বাকিতে কেনা লিখুন':'+ বাকিতে বিক্রি লিখুন'}</button></main>`};
let settling=null;
A.settle=e=>{db.cur=e.dataset.id;save();settling={side:e.dataset.side,who:e.dataset.who};go('money',SIDE[e.dataset.side].settle)};
A.shareLedger=()=>{const side=ledgerSide,g=new Map();for(const b of db.batches)for(const p of parties(b,side))if(p.due>0){const x=g.get(p.key)||{name:p.name,total:0};x.total+=p.due;g.set(p.key,x)}
 shareText(`বাকির তালিকা (${side==='pay'?'আমি দেব':'আমি পাব'}), ${dt(today())}\n`+[...g.values()].map(x=>`${x.name||'নাম লেখা হয়নি'}: ${tk(x.total)}`).join('\n')+`\nমোট: ${tk(sum([...g.values()],x=>x.total))}`)};
function settleForm(b,type){const side=type==='payment'?'pay':'get',list=parties(b,side).filter(p=>p.due>0),pre=settling&&settling.side===side?settling.who:null;
 if(!list.length)return `<p>${side==='pay'?'এই ব্যাচে কোনো বাকি নেই।':'এই ব্যাচে কারো কাছে পাওনা নেই।'}</p>`;
 return `<label for="party">${side==='pay'?'কাকে দিলেন?':'কার কাছ থেকে পেলেন?'}</label><select id="party">${list.map(p=>`<option value="${esc(p.key)}" ${p.key===pre?'selected':''}>${p.name?esc(p.name):'নাম লেখা হয়নি'} · বাকি ${tk(p.due)}</option>`).join('')}</select>${numf('amt','কত টাকা?')}`}

// ---------- টিকার রিমাইন্ডার ----------
// day 1 is the hatch day; a batch brought in at startAge days old hatched startAge-1 days before it arrived
function vaccinePlan(b){const type=VAC_TYPE[b.bird];if(!type)return [];const hatch=isoAdd(b.start,-Math.max(0,b.startAge-1));
 return FARM.VACCINES[type].filter(v=>v.day>1).map(v=>({...v,date:isoAdd(hatch,v.day-1),src:`vac:${b.id}:${v.day}`}))}
const vacTodo=b=>vaccinePlan(b).filter(v=>v.date>=today()&&!db.reminders.some(r=>r.src===v.src));
V.vaccine=()=>{const b=batch();if(!b)return V.new();const plan=vaccinePlan(b),todo=vacTodo(b);
 return head('টিকার রিমাইন্ডার','alarm','batch',esc(b.name)+' · '+b.bird)+`<main>${picker()}
<div class="testbar warn"><b>আগে ভেটের সাথে মিলিয়ে নিন।</b> এটি প্রচলিত সাধারণ সূচি, আমাদের কোনো ভেট এখনো যাচাই করেননি। এলাকার রোগ ও বাচ্চার কোম্পানি অনুযায়ী টিকা ও তারিখ বদলাতে পারে।</div>
${plan.length?plan.map(v=>{const added=db.reminders.some(r=>r.src===v.src);return `<div class="card item">${img('alarm')}<span><b>${v.name}</b><small>${bn(v.day)} দিন বয়সে · ${dt(v.date)} · ${v.note}</small></span><b class="mark2">${added?'✓':v.date<today()?'তারিখ পার':''}</b></div>`}).join(''):`<div class="card">${b.bird} পাখির টিকা সূচি অ্যাপে নেই। ভেটের পরামর্শ নিয়ে রিমাইন্ডার থেকে নিজে তারিখ যোগ করুন।</div>`}
${todo.length?`<button class="btn gold" data-act="addVaccines">${bn(todo.length)}টি তারিখ রিমাইন্ডারে যোগ করুন</button>`:plan.length?'<p class="mut">সামনের যোগ করার মতো কোনো তারিখ বাকি নেই।</p>':''}
<button class="btn line" data-go="remind">রিমাইন্ডার দেখুন</button></main>`};
A.addVaccines=()=>{const b=batch(),todo=vacTodo(b);for(const v of todo)db.reminders.push({id:uid(),title:'টিকা: '+v.name,date:v.date,batch:b.name,done:false,src:v.src});if(save())toast(bn(todo.length)+'টি রিমাইন্ডার যোগ হয়েছে');render()};

// ---------- ফোনের নোটিফিকেশন (শুধু Android অ্যাপে) ----------
const nativeNotes=()=>!!(window.FNApp&&FNApp.setReminders);
// Daily habit nudge: for each running batch, the next 7 mornings (08:00, the time the phone app already uses) ask "did you write yesterday's feed and deaths?".
// Built from the batch itself (nothing stored, nothing sent to a server); a morning is skipped when that day is already written. Max 3 batches, 60 reminders for real tasks stay first.
function habitNudges(){try{const out=[],t=today(),add=(d,n)=>new Date(Date.parse(d)+n*dayMs).toISOString().slice(0,10);
 for(const b of db.batches.filter(b=>!b.closed&&stats(b).live>0).slice(0,3))for(let k=0;k<7;k++){const wrote=add(t,k);if(b.logs.some(l=>l.date===wrote))continue;out.push({date:add(t,k+1),title:(typeof tdNote==='function'&&tdNote(b,add(t,k+1)))||'ফিড ও মৃত্যুর হিসাব লিখেছেন? ('+b.name+')'})}
 return out}catch(e){return []}}
function syncReminders(){if(!nativeNotes())return;try{FNApp.setReminders(JSON.stringify(db.reminders.filter(r=>!r.done&&r.date>=today()).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,70).map(r=>({date:r.date,title:r.title+(r.batch?' ('+r.batch+')':'')})).concat(habitNudges())))}catch(e){console.error(e)}}
function notifCard(){if(!nativeNotes())return '';
 const on=FNApp.notifState()==='on';
 return `<div class="card"><h2>ফোনে নোটিফিকেশন</h2><p class="mut">${on?'চালু আছে। নতুন রেট, বিজ্ঞাপন, খামারি পোস্ট, ডিলার ও পাইকার পোস্ট, বই, ফিডের দাম, বার্তা ও ঘোষণা এলে অ্যাপ বন্ধ থাকলেও জানাবে, আর কাজের দিন সকাল ৮টার দিকে রিমাইন্ডার। ব্যাটারি সাশ্রয়ের কারণে কোনো ফোনে দেরি হতে পারে।':'চালু করলে নতুন রেট, নতুন বই, ফিডের দামের বদল ও ঘোষণা এলে ফোনে জানাবে, আর কাজের দিন সকাল ৮টার দিকে রিমাইন্ডার দেবে।'}</p><button class="btn ${on?'line':'gold'}" data-act="${on?'testNotif':'enableNotif'}">${on?'পরীক্ষার নোটিফিকেশন দেখুন':'নোটিফিকেশন চালু করুন'}</button></div>`}
A.enableNotif=()=>{if(noteOff()){try{localStorage.setItem('fn_notif_pref','on')}catch(e){}FNApp.setChat&&FNApp.setChat(chatDev(),true);noteMute()}FNApp.enableNotif()}; // the bell was off for everything: this turns it on again
A.testNotif=()=>{FNApp.testNotif()};
// a tapped notification asks for a screen (the phone app keeps the wish until the page asks)
// screens opened by a notification about something new (api/_activity.js); also as /app#comm, #wanted, #inbox, #dir
function openNew(k){if(k==='paidbooks'){go('books');return true}if(k==='admbook'){if(!admOn())return false;go('profile');A.admOpen(null,'pbook');return true}if(k==='inbox')DM.auto=Date.now();if(k==='admorder'||k==='admmed'){if(!admOn())return false;go('profile');A.admOpen(null,k==='admmed'?'med':'orders');return true}if(k==='wanted'){sell.tab='buy';go('sell')}else if(['comm','tpost','inbox','dir','netw','board','chicks','myads','sell','ints','order','medo'].includes(k)){if(k==='sell')sell.tab='sell';go(k==='order'||k==='medo'?'myord':k)}else return false;return true}
addEventListener('hashchange',()=>{const k=location.hash.slice(1);if(/^rates-(doc|ready)$/.test(k)){history.replaceState(null,'',location.pathname);go('rates',k.slice(6))}else if(['comm','tpost','wanted','inbox','dir','netw','board','chicks','myads','sell','ints','order','medo','paidbooks','admbook'].includes(k)){history.replaceState(null,'',location.pathname);openNew(k)}});
function openFromNote(){try{if(!window.FNApp||!FNApp.takeOpen)return;const k=FNApp.takeOpen();if(k==='doc'||k==='ready')go('rates',k);else if(k==='book')go('books');else if(k==='rchat')go('rchat');else if(k==='sell')go('sell');else if(k==='feed')go('feed');else openNew(k)}catch(e){console.error(e)}}
setTimeout(openFromNote,500);
window.fnNotifChanged=()=>{dmBellPaint();window.fnChatPaint&&fnChatPaint();openFromNote();syncReminders();if(view==='remind'&&!remForm)render()}; // never wipe a form being typed

// ---------- রিপোর্ট ছবি ----------
function reportCanvas(b){const a=analyse(b),s=a.s,p=s.income-s.cost;
 const rows=[['বয়স',bn(s.age)+' দিন'],['বাচ্চা / জীবিত',bn(b.count)+' / '+bn(s.live)],['মৃত্যু',bn(s.dead)+'টি ('+fmt(b.count?s.dead*100/b.count:0)+'%)'],['মোট খাবার',fmt(s.feed)+' কেজি'],
  ...(s.weight?[['শেষ গড় ওজন',fmt(s.weight)+' গ্রাম']]:[]),...(a.fcr?[['এফসিআর'+(a.fcrRough||a.feedDays<a.ageDays?' (আনুমানিক)':''),dec(a.fcr)]]:[]),...(s.eggs?[['মোট ডিম',bn(s.eggs)+'টি']]:[]),
  null,['মোট খরচ (বাকিসহ)',tk(s.cost)],['মোট বিক্রি',tk(s.income)],...(owed(b,'pay')>0?[['দিতে হবে',tk(owed(b,'pay'))]]:[]),...(owed(b,'get')>0?[['পাওনা আছে',tk(owed(b,'get'))]]:[]),
  ...(a.costPerKg&&b.bird!=='লেয়ার'?[['প্রতি কেজি খরচ',tk(a.costPerKg)]]:[]),...(s.income?[[p>=0?(s.live>0?'এখন পর্যন্ত লাভ':'লাভ'):(s.live>0?'এখন পর্যন্ত ঘাটতি':'লোকসান'),tk(Math.abs(p))]]:[])];
 const c=document.createElement('canvas'),W=1080,RH=82;c.width=W;c.height=330+rows.length*RH+170;
 const x=c.getContext('2d'),font=(w,n)=>x.font=`${w} ${n}px 'Noto Sans Bengali',sans-serif`;
 x.fillStyle='#f2f6ef';x.fillRect(0,0,W,c.height);const g=x.createLinearGradient(0,0,W,250);g.addColorStop(0,'#0a3d19');g.addColorStop(1,'#1b7a2f');x.fillStyle=g;x.fillRect(0,0,W,250);
 x.fillStyle='#fff';x.textBaseline='alphabetic';font(700,58);x.fillText('FosholNexa BD',60,90);font(700,46);x.fillText(`${b.name} · ${b.bird}`,60,165,W-120);font(500,34);x.fillText('ব্যাচ রিপোর্ট · '+dt(today()),60,218);
 x.fillStyle='#fff';x.fillRect(36,282,W-72,rows.length*RH+40);
 let y=355;for(const r of rows){if(r){font(500,38);x.fillStyle='#4b5d52';x.textAlign='left';x.fillText(r[0],72,y);font(700,42);x.fillStyle='#14231a';x.textAlign='right';x.fillText(r[1],W-72,y);x.textAlign='left'}else{x.fillStyle='#cfe3d4';x.fillRect(72,y-22,W-144,3)}y+=RH}
 font(500,28);x.fillStyle='#4b5d52';x.fillText('খামারির নিজের লেখা তথ্য থেকে হিসাব। না লেখা খরচ ধরা হয়নি।',60,c.height-92);x.fillText('fosholnexa.com',60,c.height-44);
 return c}
let sharing=false;
A.shareReportText=()=>{const t=typeof cmBatchText==='function'?cmBatchText():'';if(!t){toast('চলমান ব্যাচ নেই');return}fnShareText(t+'\n\nফসল নেক্সা অ্যাপ: '+APPLINK)};
A.shareReport=async()=>{const b=batch();if(!b||sharing)return;sharing=true;
 try{try{await document.fonts.load("700 40px 'Noto Sans Bengali'",'ব্যাচ');await document.fonts.load("500 40px 'Noto Sans Bengali'",'ব্যাচ')}catch(e){}
  const c=reportCanvas(b),name=`fosholnexa-report-${today()}.png`;
  if(window.FNApp&&FNApp.shareImage){FNApp.shareImage(name,c.toDataURL('image/png').split(',')[1]);return}
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));const file=new File([blob],name,{type:'image/png'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file]});return}catch(e){if(e.name==='AbortError')return}}
  download(blob,name);toast('ছবিটি ডাউনলোড হয়েছে, WhatsApp-এ যুক্ত করে পাঠান')
 }finally{sharing=false}};
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}

// ---------- ব্যাকআপ ফাইল ও বড় অক্ষর ----------
const b64=t=>{const u=new TextEncoder().encode(t);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
A.saveBackup=()=>{const name=`fosholnexa-backup-${today()}.json`,text=JSON.stringify(db);
 if(window.FNApp&&FNApp.shareImage){FNApp.save(name,'application/json',b64(text));return}
 download(new Blob([text],{type:'application/json'}),name);toast('ব্যাকআপ ফাইল ডাউনলোড হয়েছে')};
document.addEventListener('change',async e=>{if(e.target.id!=='backupFile')return;const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
 try{if(f.size>5e6)throw 0;const raw=await f.text(),d=JSON.parse(raw);if(!valid(d))throw 0;const box=$('#in');if(box){box.value=raw;confirmKey=null;A.restore()}}catch(err){toast('এটি এই অ্যাপের ব্যাকআপ ফাইল নয়')}});
const bigOn=()=>{try{return localStorage.getItem('fn_app_big')==='1'}catch(e){return false}};
const applyBig=()=>document.documentElement.classList.toggle('big',bigOn());
A.bigText=()=>{try{localStorage.setItem('fn_app_big',bigOn()?'0':'1')}catch(e){}applyBig();render()};

// ---------- ব্যাচের অবস্থা: সবুজ / হলুদ / লাল ----------
// One quick look at a running batch from what the farmer wrote: missing days, deaths, weight and feed conversion against the
// usual standard. Only words and colours, no drug names: a red batch always says "call a vet".
const pc=x=>bn(Math.round(x*10)/10);
const HLV=[['g',img('check'),'সব ঠিক আছে'],['y',img('alert'),'নজর দিন'],['r',img('danger'),'বিপদ, এখনই দেখুন']];
function batchHealth(b){
 if(b.closed)return null;const s=stats(b);if(s.live<=0)return null;
 const r=[];let lv=0;const add=(l,t)=>{r.push({l,t});if(l>lv)lv=l};
 const logs=[...b.logs].sort((x,y)=>x.date.localeCompare(y.date)),last=logs.length?logs[logs.length-1].date:'';
 const gap=Math.round((Date.parse(today())-Date.parse(last||b.start))/dayMs);
 if(last!==today())add(1,last?(gap>=2?`${bn(gap)} দিন হিসাব লেখা হয়নি`:'আজকের হিসাব এখনো লেখা হয়নি'):'এখনো কোনো হিসাব লেখা হয়নি');
 const cum=b.count>0?s.dead/b.count*100:0;
 if(cum>=8)add(2,`এ পর্যন্ত ${pc(cum)}% মুরগি মরেছে, অনেক বেশি`);else if(cum>=5)add(1,`এ পর্যন্ত ${pc(cum)}% মুরগি মরেছে`);
 if(last&&Math.round((Date.parse(today())-Date.parse(last))/dayMs)<=1){const d=sum(logs.filter(l=>l.date===last),l=>l.dead),base=s.live+d,p=base>0?d/base*100:0;
  if(d>0&&p>=1)add(2,`${last===today()?'আজ':'সর্বশেষ দিনে'} ${bn(d)}টি মরেছে (${pc(p)}%)`);else if(d>0&&p>=0.5)add(1,`${last===today()?'আজ':'সর্বশেষ দিনে'} ${bn(d)}টি মরেছে`)}
 const a=analyse(b);
 if(a.stdWeight&&a.weighed.length&&s.age-a.weighAge<=3){const w=a.weighed[a.weighed.length-1].weight,p=w/a.stdWeight*100;
  if(p<80)add(2,`ওজন আদর্শের ${pc(p)}%, অনেক কম`);else if(p<90)add(1,`ওজন আদর্শের ${pc(p)}%, একটু কম`)}
 if(a.fcr&&a.stdFcr&&!a.fcrRough&&a.feedDays>=5){const p=a.fcr/a.stdFcr;
  if(p>1.15)add(2,`খাবারে বেশি খরচ হচ্ছে (এফসিআর ${dec(a.fcr)}, আদর্শ ${dec(a.stdFcr)})`);else if(p>1.07)add(1,`খাবারের খরচ একটু বেশি (এফসিআর ${dec(a.fcr)})`)}
 return {lv,r,b}
}
function healthCard(b,full){const h=batchHealth(b);if(!h)return '';const [k,ic,tx]=HLV[h.lv];
 const lines=h.r.length?h.r.map(x=>`<li>${HLV[x.l][1]} ${esc(x.t)}</li>`).join(''):'<li>আজ পর্যন্ত লেখা হিসাবে সমস্যা দেখা যাচ্ছে না</li>';
 const dd=h.lv===2&&h.r.some(x=>x.l===2&&/মরেছে/.test(x.t)),ww=h.lv===2&&h.r.some(x=>x.l===2&&/ওজন|এফসিআর/.test(x.t));
 const tip=dd?'<p class="hvet"><b>পশু চিকিৎসককে দেখান।</b> মৃত মুরগি ফেলে না দিয়ে ডাক্তারকে দেখালে কারণ বোঝা সহজ হয়।</p>':ww?'<p class="hvet">খাবার, পানি, তাপমাত্রা আর ঘনত্ব ঠিক আছে কিনা দেখুন। ঠিক থাকলেও না বাড়লে পশু চিকিৎসকের পরামর্শ নিন।</p>':'';
 const inner=`<div class="hh"><span>${ic}</span><span><b>${esc(b.name)}</b><br><small>${tx}</small></span>${full?'':'<b>›</b>'}</div><ul>${lines}</ul>${tip}`;
 return full?`<div class="card hcard h${k}">${inner}</div>`:`<div class="hcwrap"><button class="card hcard h${k}" data-act="openBatch" data-id="${esc(b.id)}">${inner}</button><button class="hcdel" data-act="del" data-key="batch:${esc(b.id)}" aria-label="${esc(b.name)} মুছুন">${IC_BIN}</button></div>`}
function healthCards(){const l=db.batches.filter(b=>batchHealth(b)).slice(0,3);return l.length?`<div class="hlist">${l.map(b=>healthCard(b,false)).join('')}</div>`:''}
function prevLog(b){const l=[...b.logs].filter(x=>x.date<today()&&(x.feed>0||x.water>0||x.temp>0)).sort((x,y)=>y.date.localeCompare(x.date));return l[0]||null}
Object.assign(A,{
 openBatch(e){db.cur=e.dataset.id;if(!batch())return;save();go('batch')},
 fillPrev(){const b=batch(),p=b&&prevLog(b);if(!p)return;
  [['feed',p.feed],['water',p.water],['temp',p.temp]].forEach(([id,v])=>{if(v>0){const r=$('#row-'+id);if(r)r.hidden=false;const i=$('#'+id);if(i&&!i.value)i.value=v}});toast('গতকালের মতো ভরা হয়েছে, আজকের মৃত্যু আর বাকিটা নিজে লিখুন')}
});

// ---------- আজ বিক্রি করলে লাভ কত ----------
// Three boxes (birds, average weight, price per kg), prefilled from the batch; the answer is one big line: profit or loss in taka.
// Uses only what the farmer wrote: all costs so far, income from earlier sales, and today's expected sale.
const MKT_KEY={'ব্রয়লার':'broilerGrill','কালার বার্ড':'colorBird','সোনালী':'sonali','কক':'colorBird'};
const lastKgPrice=b=>{const l=b.money.filter(m=>isBirdSale(m)&&m.kg>0&&m.amount>0).sort((x,y)=>y.date.localeCompare(x.date))[0];return l?Math.round(l.amount/l.kg):0};
const mktPrice=b=>{const k=MKT_KEY[b.bird];if(!k||typeof liveReady!=='function')return 0;try{return mean(liveReady(),k)||0}catch(e){return 0}};
function sellCalc(){const b=batch(),box=$('#sellRes');if(!b||!box)return;const s=stats(b),a=analyse(b);
 const n=Number(en($('#sn').value)),w=Number(en($('#sw').value)),p=Number(en($('#sp').value));
 if(!(n>0&&w>0&&p>0)){box.innerHTML='';return}
 if(n>s.live){box.innerHTML=`<div class="cbnote">জীবিত আছে মাত্র ${bn(s.live)}টি। এর বেশি লেখা যাবে না।</div>`;return}
 if(w>9000||p>5000){box.innerHTML='<div class="cbnote">সংখ্যাটা অনেক বড় মনে হচ্ছে, গ্রাম আর কেজির দর আবার দেখুন।</div>';return}
 const kg=n*w/1000,get=kg*p,profit=s.income+get-s.cost,per=n>0?profit/(s.live>0?s.live:n):0,rest=s.live-n;
 const need=kg>0&&s.cost>s.income?(s.cost-s.income)/kg:0,k=profit>=0?'g':rest>0?'y':'r';
 box.innerHTML=`<div class="card sellbig h${k}"><small>${rest>0?'এই '+bn(n)+'টি আজ বিক্রি করলে':'সব মুরগি আজ বিক্রি করলে'}${rest>0?'':''}</small><b>${profit>=0?'✅ খরচ বাদে লাভ '+tk(profit):rest>0?'⏳ খরচ উঠতে বাকি '+tk(-profit):'🔴 মোট লোকসান '+tk(-profit)}</b>${rest<=0?`<small>প্রতি মুরগিতে ${profit>=0?'লাভ':'লোকসান'} ${tk(Math.abs(Math.round(per)))}</small>`:profit>=0?'<small>বাকি মুরগি আলাদা লাভ</small>':'<small>বাকি '+bn(rest)+'টি বেচলে এটা উঠতে পারে</small>'}</div>
 <div class="card">${row('আজ বিক্রি থেকে আসবে',tk(Math.round(get)))}${row('আগের বিক্রি থেকে পেয়েছেন',tk(s.income))}${row('এ পর্যন্ত মোট খরচ',tk(s.cost),'color:#a61b1b')}${row(`মোট ওজন`,fmt(Math.round(kg*10)/10)+' কেজি')}${need>0?row('লোকসান এড়াতে দাম লাগবে',tk(Math.round(need))+' /কেজি','font-weight:700'):''}</div>
 ${s.cost<=0?'<div class="testbar warn">খরচের হিসাব লেখা নেই, তাই লাভ ভুল দেখাচ্ছে। বাচ্চা, খাবার, ওষুধের খরচ লিখুন।</div>':'<p class="mut">যে খরচ লেখা আছে শুধু সেটুকু ধরা হয়েছে। লেখা বাকি থাকলে লাভ কম হবে।</p>'}`}
document.addEventListener('input',e=>{if(e.target.dataset?.input==='sellin')sellCalc()});
V.sellnow=()=>{const b=batch();if(!b)return V.new();const s=stats(b),a=analyse(b);
 const recent=a.weighed.length&&s.age-a.weighAge<=3,w=recent?a.weighed[a.weighed.length-1].weight:0,p=lastKgPrice(b),m=mktPrice(b);
 const f=(id,l,u,v)=>`<div class="step" style="grid-template-columns:1fr 112px"><label for="${id}">${l}<small>${u}</small></label><input id="${id}" data-input="sellin" inputmode="decimal" placeholder="০" value="${v?bn(Math.round(v*100)/100):''}"></div>`;
 return head('আজ বিক্রি করলে লাভ কত','graph','batch',esc(b.name)+' · '+b.bird)+`<main>${picker()}
<div class="card"><h2>তিনটি ঘর দেখুন</h2>${f('sn','কয়টি মুরগি বিক্রি করবেন?','জীবিত আছে '+bn(s.live)+'টি',s.live)}${f('sw','একটির গড় ওজন','গ্রামে'+(w?' · '+bn(a.weighAge)+' দিন বয়সের মাপ':' · আজকের ওজন মেপে লিখুন'),w)}${f('sp','কেজিতে কত টাকা দর?','খামারে ব্যাপারী যে দাম বলছে'+(p?' · শেষ বিক্রির দর '+tk(p):''),p)}
${m?`<button class="btn line" data-act="sellMkt" data-v="${m}" style="margin-top:6px">আজকের মোকামের গড় দর বসান (${tk(m)})</button>`:''}</div>
<div id="sellRes"></div></main>`};
Object.assign(A,{sellMkt(e){const i=$('#sp');if(i){i.value=bn(e.dataset.v);sellCalc()}}});
