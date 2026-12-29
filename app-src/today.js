// ---------- Home card "আজ N তম দিন": today's figures, tasks and one video for the farmer's own batch (owner, 29 Dec 2026) ----------
// Nothing is typed here: tasks = gpTasks (birdplan.js), feed / weight / warmth = FARM, video = videos.js. Phone-side only: no requests, no writes to a server.
// কক uses the Sonali plan for vaccines and days, but gets no feed / weight figures (no table of its own); হাঁস has no plan = no card.
const TD={id:''};
const tdOrd=n=>bn(n)+(n===1||n===5||n>=7&&n<=10?'ম':n===2||n===3?'য়':n===4?'র্থ':n===6?'ষ্ঠ':'তম');
// same day count as the vaccine reminders (a chick bought at one day old is on day 1 that day)
const tdDay=(b,on=today())=>Math.round((Date.parse(on)-Date.parse(b.start))/dayMs)+Math.max(1,b.startAge);
const tdBatches=()=>db.batches.filter(b=>!b.closed&&VAC_TYPE[b.bird]&&b.start<=today()&&stats(b).live>0);
const tdCold=()=>{const m=Number(today().slice(5,7));return m>=11||m<=2}; // no summer tasks then
const tdOwn=b=>b.bird!=='কক'; // has figures of its own
function tdTasks(b,d){const k=VAC_TYPE[b.bird];if(d>GP[k].end)return [];let l=gpTasks(k,d);if(tdCold())l=l.filter(x=>!/^গরমের প্রস্তুতি|হাঁপালে/.test(x));return tdOwn(b)?l:l.filter(x=>!/সোনালী|গ্রাম/.test(x)||x.startsWith('টিকা')).concat(d%7===0?['কয়েকটা মেপে গড় ওজন লিখুন']:[])}
const tdStore=()=>{const o=store('fn_today_done',{});return o&&typeof o==='object'&&!Array.isArray(o)?o:{}};
const tdDone=(b,d)=>{const x=tdStore()[b.id];return x&&x.d===d&&Array.isArray(x.l)?x.l:[]};
// egg birds after the day plan: the guide's own later stages, by age
function tdAfter(k,d){const a=GP[k].after,w=Math.ceil(d/7);if(!a)return null;return k==='layer'?a[w<=30?0:w<=72?1:2]:a[w<=(k==='desi'?26:24)?0:1]}
function tdFacts(b,d,live){const k=VAC_TYPE[b.bird],o=[];
 if(tdOwn(b)&&d<=FARM.BIRD_TYPES[k].cycle){const kg=gpFeed(k,d)*live/1000;o.push(['feed','আজকের খাবার, প্রায়',bn(kg<20?+kg.toFixed(1):Math.round(kg))+' কেজি'],['scale','গড় ওজন হওয়ার কথা',gbKg(FARM.idealAt(k,d).w)])}
 if(d<=28){const t=gpRow(k,d).tempC;o.push(['thermo','ঘরের তাপ',`${bn(t[0])}–${bn(t[1])}°`])}
 return o}
// one video a day that fits the age; the same one all day
function tdVideo(b,d){const l=vdAll(),k=VAC_TYPE[b.bird],cold=tdCold(),sale=GB_EGG.includes(k)?1e9:FARM.BIRD_TYPES[k].saleDay-6;
 const c=d<=7?['chick','chick',...(cold?['winter']:[])]:d>=sale?['market','dis','market','grow']:['grow','dis',...(cold?['winter']:[]),'farm'];
 const s=l.filter(v=>v.c===c[d%c.length]);return s.length?s[Math.floor(d/c.length)%s.length]:null}
function tdCard(){const bs=tdBatches();
 if(!bs.length){if(db.batches.length||(typeof drType==='function'&&!['','farmer'].includes(drType())))return '';
  return `<div class="card tdcard tdask"><div class="lrow">${img('chick')}<span><b>আপনার মুরগির আজ কত দিন?</b><small>বয়স দিন, রোজ দেখুন কত খাবার, কত ওজন আর আজকের কাজ</small></span></div><button class="btn gold" data-go="new">মুরগির বয়স দিন</button></div>`}
 const b=bs.find(x=>x.id===TD.id)||bs.find(x=>x.id===db.cur)||bs[0],k=VAC_TYPE[b.bird],d=tdDay(b),live=stats(b).live,l=tdTasks(b,d),done=tdDone(b,d),f=tdFacts(b,d,live),v=tdVideo(b,d),meat=!GP[k].after;
 let body='';
 if(d>GP[k].end){const a=tdAfter(k,d);body=a?`<h3>${esc(a[0])}</h3><ul class="tdl">${a[1].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p class="tdn">সাধারণত এ বয়সের আগেই বিক্রি হয়। আজ বিক্রি করলে লাভ কত, দেখে নিন।</p>'}
 else if(l.length)body=`<h3>আজকের কাজ${done.length?` <small>${bn(Math.min(done.length,l.length))}/${bn(l.length)} হয়েছে</small>`:''}</h3><div class="tdt">${l.map((x,i)=>`<button data-act="tdTick" data-id="${b.id}" data-i="${i}" role="checkbox" aria-checked="${done.includes(i)}"><i>${done.includes(i)?'✓':''}</i><span>${esc(x)}</span></button>`).join('')}</div>`;
 else{let n=d+1;while(n<=GP[k].end&&!tdTasks(b,n).length)n++;body=n<=GP[k].end?`<p class="tdn"><b>পরের কাজ, ${tdOrd(n)} দিনে:</b> ${esc(tdTasks(b,n)[0])}</p>`:''}
 const tm=d<GP[k].end&&l.length?tdTasks(b,d+1).find(x=>x.startsWith('টিকা')):'';
 if(tm)body+=`<p class="tdn"><b>কাল</b> ${esc(tm.split('। ')[0])}</p>`;
 return `<div class="card tdcard">${bs.length>1?`<div class="chips tdb">${bs.map(x=>`<button class="small ${x.id===b.id?'on':''}" data-act="tdPick" data-id="${x.id}">${esc(x.name)}</button>`).join('')}</div>`:''}
<div class="tdh">${img({color:'colorbird',desi:'rooster',fayoumi:'layer'}[k]||k)}<span><b>আজ ${tdOrd(d)} দিন</b><small>${esc(b.name)} · ${b.bird} · ${bn(live)}টি</small></span></div>
${f.length?`<div class="tdf n${f.length}">${f.map(x=>`<div>${img(x[0])}<b>${x[2]}</b><small>${x[1]}</small></div>`).join('')}</div>`:''}
${body}${/টিকা|ওষুধ/.test(body)?'<p class="tdv">টিকা ও ওষুধ ভেটের পরামর্শে দিন।</p>':''}
${v?`<button class="vdrow tdvid" data-act="vdOpen" data-id="${v.i}">${vdImg(v)}<span class="vdtx"><small>আজকের ভিডিও</small><b>${esc(v.t)}</b></span></button>`:''}
<div class="${meat&&d>=FARM.BIRD_TYPES[k].saleDay-4?'grid2':''} tda"><button class="btn line" data-act="tdPlan" data-id="${k}">পুরো দিনের তালিকা</button>${meat&&d>=FARM.BIRD_TYPES[k].saleDay-4?`<button class="btn line" data-act="tdSell" data-id="${b.id}">আজ বেচলে লাভ</button>`:''}</div></div>`}
function tdPaint(){const e=document.getElementById('homeToday');if(!e)return;const h=tdCard();if(e._h!==h){e._h=h;e.innerHTML=h}}
{const p=PART.home;PART.home=()=>{p&&p();tdPaint()}}
Object.assign(A,{
 tdPick(e){TD.id=e.dataset.id;tdPaint()},
 tdTick(e){const b=db.batches.find(x=>x.id===e.dataset.id),i=Number(e.dataset.i);if(!b)return;const d=tdDay(b),l=tdDone(b,d),on=!l.includes(i),n=on?[...l,i]:l.filter(x=>x!==i),o=tdStore();
  for(const k in o)if(!db.batches.some(x=>x.id===k))delete o[k];o[b.id]={d,l:n};keep('fn_today_done',o);
  // the vaccine of today may also be a reminder: one tick is enough
  const r=(tdTasks(b,d)[i]||'').startsWith('টিকা')&&db.reminders.find(x=>x.src===`vac:${b.id}:${d}`);
  if(r&&r.done!==on){r.done=on;save();const y=scrollY;render();scrollTo(0,y)}else tdPaint();
  if(on&&n.length===tdTasks(b,d).length)toast('আজকের সব কাজ হয়েছে ✅')},
 tdPlan(e){gbK=e.dataset.id;try{localStorage.setItem('fn_guide_bird',gbK)}catch(x){}go('topic','line')},
 tdSell(e){db.cur=e.dataset.id;save();go('sellnow')}
});
// the morning note says what the day brings (same number of notes as before)
function tdNote(b,on){if(!VAC_TYPE[b.bird])return '';const d=tdDay(b,on),t=tdTasks(b,d)[0];if(!t)return '';const s=t.length>90?t.slice(0,t.lastIndexOf(' ',88))+'…':t;return `${b.name}: আজ ${tdOrd(d)} দিন। ${s}`}
