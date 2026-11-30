// বাজার দর: the admin's rate pictures, the rates visitors send (by district, mokam or chick company), feed prices.
// Viewing and zoom are open to everyone; downloading asks for the YouTube + Facebook follow, like the website.
const FOLLOW_KEY='fn_follow_ok'; // same follow key as the website
const FIELD={broiler:'ব্রয়লার',broilerGrill:'ব্রয়লার (গ্রিল)',broilerMedium:'ব্রয়লার (মিডিয়াম)',broilerBig:'ব্রয়লার (বড়)',colorBird:'কালার বার্ড',sonali:'সোনালী',sonaliSuper:'সোনালী সুপার',eggBrown:'লাল ডিম',eggWhite:'সাদা ডিম',psCull:'পিএস কাল',rate:'বাচ্চার রেট'};
const FICON={broiler:'rooster',colorBird:'rooster',sonali:'chick',eggBrown:'egg',eggWhite:'egg'};
const DFIELDS=['broiler','sonali','colorBird','eggBrown','eggWhite'];
const MFIELDS=['broilerGrill','broilerMedium','broilerBig','colorBird','sonali','eggBrown','eggWhite','psCull'];
const isEgg=k=>/^egg/.test(k);
const per=k=>isEgg(k)?'প্রতি পিস':'প্রতি কেজি';
// the visitor's district and rate record are shared with the website on the same phone
const myDistrict=()=>{try{const d=localStorage.getItem('fn_my_district')||localStorage.getItem('fn_report_district')||'';return DISTRICTS.includes(d)?d:''}catch(e){return ''}};
const setDistrict=d=>{try{if(d){localStorage.setItem('fn_my_district',d);localStorage.setItem('fn_report_district',d)}else localStorage.removeItem('fn_my_district')}catch(e){}};
const districtOptions=(sel,first)=>`<option value="">${first}</option>`+DISTRICT_GROUPS.map(g=>`<optgroup label="${g.division}">${g.districts.map(d=>`<option ${d===sel?'selected':''}>${d}</option>`).join('')}</optgroup>`).join('');
const median=a=>{const s=[...a].sort((x,y)=>x-y),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2};
const todaysReports=()=>{const r=NET.reports.data;return r&&r.date===dhakaDay()?r.d:{}};
function summary(l){const o={};for(const k of DFIELDS){const v=(l||[]).map(r=>pos(r.f[k])).filter(Boolean);if(v.length)o[k]={v:median(v),n:v.length}}return o}
const price=v=>`<b class="price">৳ ${v?fmt(v):'——'}</b>`;
const rateRow=(k,v)=>`<div class="card item">${img(FICON[k])}<span><b>${FIELD[k]}</b><small>${per(k)}${v?' · '+bn(v.n)+' জনের দেওয়া':''}</small></span>${price(v&&v.v)}</div>`;
const pills=vals=>Object.entries(vals).filter(([,v])=>pos(v)).map(([k,v])=>`<span class="pill">${FIELD[k]||esc(k)} <b>৳${fmt(Number(v))}</b>${k==='rate'?'':`<small>/${isEgg(k)?'পিস':'কেজি'}</small>`}</span>`).join('');
const repNote='ভিজিটরদের পাঠানো রেট, সরকারি বা কোম্পানির রেট নয়। একজন দিলে তাঁর রেট, বেশি জন দিলে মধ্যমান।';

// ---------- the home screen's "আজকের বাজার দর" card, notice and channels ----------
function noticeText(){const n=NET.site.data?.notice||'';if(/শীর্ষ কোম্পানিগুলোর অফিসিয়াল বাজারদর/.test(n))return '';
 return n.split(/(?<=[।.!])\s*|\s*•\s*/).filter(x=>x.trim()&&!x.includes('বাচ্চার বুকিং')).join(' ').trim()}
function homeDyn(){const d=myDistrict(),sum=summary(todaysReports()[d]),notice=noticeText();
 return `<div class="card"><div class="lrow cardhead"><span><b>আজকের বাজার দর</b><small>${d?esc(d)+' · ইউজারদের দেওয়া':'আপনার জেলা বেছে নিলে এখানে দর দেখাবে'}</small></span><button class="see" data-go="rates">সব দেখুন ›</button></div>
${['broiler','sonali','eggBrown'].map(k=>`<button class="rrow" data-go="rates" ${isEgg(k)?'data-arg="egg"':''}>${img(FICON[k])}<span>${k==='eggBrown'?'ডিম (লাল)':FIELD[k]}</span><small>${per(k)}</small>${price(sum[k]&&sum[k].v)}</button>`).join('')}
${NET.reports.state==='fail'?'<p class="mut">নতুন দর আনা যায়নি।</p>':''}</div>
${notice?`<div class="testbar"><b>📢 নোটিশ:</b> ${esc(notice)}</div>`:''}
<a class="card item wag" href="${WA_GROUP}" target="_blank" rel="noopener"><span><b>হোয়াটসঅ্যাপ গ্রুপে যোগ দিন</b><small>রেট ও বাজারের খবর</small></span><b class="chev">›</b></a>
<a class="card item yt" href="${esc(follows().yt)}" target="_blank" rel="noopener"><span><b>▶ ইউটিউব চ্যানেল সাবস্ক্রাইব করুন</b><small>খামারের ভিডিও ও বাজার বিশ্লেষণ</small></span><b class="chev">›</b></a>`}
LOAD.home=()=>{need('reports');need('site')};
PART.home=()=>fill('#homeDyn',homeDyn());

// ---------- বাজার দর ----------
const tabOf=()=>['doc','egg'].includes(arg)?arg:'ready';
const sendKind=()=>tabOf()==='doc'?'chick':'district';
V.rates=()=>{const t=tabOf(),old=t==='doc'?docDay:'';return head(old?'বাচ্চার দর':'আজকের বাজার দর','tag','home','তারিখ: '+dt(old||dhakaDay()))+`<main>
<div class="grid3 seg">${[['ready','রেডি মুরগি'],['doc','বাচ্চা (DOC)'],['egg','ডিম']].map(x=>`<button class="small ${t===x[0]?'on':''}" data-go="rates" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div>
${t==='doc'?dayCard():`<div class="card"><label for="dist" style="margin:0">আপনার জেলা</label><select id="dist" data-change="district">${districtOptions(myDistrict(),'জেলা বেছে নিন')}</select></div>`}
<div id="dyn" class="stack"></div></main>`};
const dayWarn=ms=>{if(!ms)return '';const age=Math.round((Date.parse(dhakaDay())-Date.parse(dhakaDay(ms)))/864e5);return `<div class="mut">আপলোড: ${dt(dhakaDay(ms))}</div>${age>=2?`<div class="testbar warn"><b>${bn(age)} দিন আগে আপলোড করা।</b> ছবিতে লেখা তারিখ দেখে নিন।</div>`:''}`};
const title=i=>esc(i.caption||'রেট চার্ট');
const shotCard=(i,t,old)=>`<div class="card shot"><button data-act="openShot" data-id="${i.id}" aria-label="${title(i)} বড় করে দেখুন"><img class="rimg" crossorigin="anonymous" src="${esc(i.url)}" alt="${title(i)}" loading="lazy"><span>🔍 বড় করে দেখুন</span></button><b>${title(i)}${nb(i.createdAt)}</b>${old?`<div class="mut">আপলোড: ${dt(dhakaDay(i.createdAt))}</div>`:dayWarn(i.createdAt)}<div class="grid2"><button class="btn" data-act="download" data-id="${i.id}">⬇ ডাউনলোড</button><button class="btn line" data-act="shareRates" data-kind="${t}">লিংক পাঠান</button></div></div>`;
function pictures(t){const all=NET.gallery.data,l=(all||[]).filter(i=>i.target==='all'||i.target===t),v=NET.views.data;
 return status('gallery','রেটের ছবি')+(l.map(i=>shotCard(i,t)).join('')
 ||(all&&NET.gallery.state!=='loading'?'<div class="card">আজকের রেটের ছবি এখনো দেওয়া হয়নি।</div>':''))
 +(l.length&&pos(v?.today?.[t])?`<p class="mut">আজ ${bn(pos(v.today[t]))} জন দেখেছেন · মোট ${bn(pos(v.total?.[t]))}</p>`:'')}
// ---------- বাচ্চার দর by date: today's list is the live one, an earlier day comes from the website's day archive ----------
let docDay='', docZone=''; // docDay '' = today
try{docZone=localStorage.getItem('fn_app_doc_zone')||''}catch(e){}
const docArch={};
const dayBefore=d=>new Date(Date.parse(d)-864e5).toISOString().slice(0,10);
const dayCard=()=>{const now=dhakaDay(),d=docDay||now;return `<div class="card"><label for="docday" style="margin:0">কোন তারিখের বাচ্চার দর দেখবেন?</label><input id="docday" type="date" value="${d}" max="${now}" data-change="docday"><div class="grid3" style="margin-top:10px">${[[now,'আজ'],[dayBefore(now),'গতকাল'],[dayBefore(dayBefore(now)),'পরশু']].map(x=>`<button class="small ${d===x[0]?'on':''}" data-act="setDocDay" data-id="${x[0]}">${x[1]}</button>`).join('')}</div></div>`};
async function loadDocDay(d){docArch[d]={state:'loading'};
 try{const j=await getJSON('/api/rate-days?date='+d);if(!Array.isArray(j.rates))throw 0;docArch[d]={state:'ok',date:/^\d{4}-\d\d-\d\d$/.test(j.date)?j.date:'',rates:docClean(j.rates)}}catch(e){docArch[d]={state:'fail'}}
 redraw()}
const zoneRate=r=>{const z=ZONES.find(z=>z.id===docZone);return z?pos(r.zones[z.id])||pos(r.divs[z.div])||r.today:r.today};
// at least three days side by side: the chosen day and the two saved days before it, newest first
const docData=(q,live)=>{if(live&&q>=live)return {state:'ok',date:live,rates:NET.site.data.docRates};if(!docArch[q])loadDocDay(q);return docArch[q]};
function docDays(asked,live){const cols=[];let q=asked;
 while(cols.length<3){const a=docData(q,live);if(a.state!=='ok')return {cols,state:a.state};if(!a.date||!a.rates.length)break;cols.push(a);q=dayBefore(a.date)}
 return {cols,state:'ok'}}
const shortDay=d=>dt(d).slice(0,5);
function docTable(cols){const rows=new Map();
 cols.forEach((c,i)=>c.rates.forEach(r=>{const v=zoneRate(r);if(!v)return;const k=r.company+'|'+r.breed;if(!rows.has(k))rows.set(k,{company:r.company,breed:r.breed,c:[]});rows.get(k).c[i]={v,note:r.day&&r.day!==c.date?r.day:''}}));
 const l=[...rows.values()].sort((a,b)=>a.company.localeCompare(b.company,'bn')||a.breed.localeCompare(b.breed,'bn'));
 if(!l.length)return '<div class="card">এই তালিকায় কোনো বাচ্চার দর নেই।</div>';
 const cell=(r,i)=>{const x=r.c[i];if(!x)return '<td>—</td>';const prev=r.c[i+1],d=prev?x.v-prev.v:0;
  return `<td><b>৳${fmt(x.v)}</b>${d?`<small class="${d>0?'late':'down'}">${d>0?'▲':'▼'}${fmt(Math.abs(d))}</small>`:''}${x.note?`<small>${shortDay(x.note)}-এর</small>`:''}</td>`};
 return `<div class="card"><label for="dzone" style="margin:0">কোন জোনের দর?</label><select id="dzone" data-change="docZone"><option value="">সারা দেশ</option>${ZONES.map(z=>`<option value="${z.id}" ${z.id===docZone?'selected':''}>${z.bn}</option>`).join('')}</select></div>
<div class="card dtable"><table><thead><tr><th scope="col">কোম্পানি</th>${cols.map(c=>`<th scope="col">${shortDay(c.date)}</th>`).join('')}</tr></thead><tbody>${l.map(r=>`<tr><th scope="row">${esc(r.company)}<small>${esc(r.breed)}</small></th>${cols.map((c,i)=>cell(r,i)).join('')}</tr>`).join('')}</tbody></table><p class="mut">প্রতি পিস বাচ্চার দর। ▲▼ = তার আগের তালিকার চেয়ে কম-বেশি।</p></div>`}
const docFail='<div class="testbar"><b>সব তারিখের দর আনা যায়নি।</b> ইন্টারনেট দেখে আবার চেষ্টা করুন। <button class="small" data-act="docRetry">আবার আনুন</button></div>';
function docRatesFor(asked){const site=NET.site.data,live=site?.reportDate||'';
 // wait for today's list first: it decides which days come from the archive
 if(!site?.docRates&&NET.site.state!=='fail')return status('site','কোম্পানির দর');
 if(!docDay&&!live)return status('site','কোম্পানির দর');
 const {cols,state}=docDays(docDay?asked:live,live);
 const wait=state==='loading'?'<p class="mut">আগের দিনের দর আনা হচ্ছে…</p>':state==='fail'?docFail:'';
 if(!cols.length)return wait||'<div class="card">এই তারিখে বা এর আগে সাইটে কোনো বাচ্চার দর জমা নেই।</div>';
 const first=cols[0].date;
 const gap=docDay&&first!==asked?`<div class="testbar warn"><b>${dt(asked)} তারিখের দর জমা নেই।</b> তার আগের সর্বশেষ, ${dt(first)} তারিখ থেকে দেখানো হচ্ছে।</div>`
  :!docDay&&first!==asked?`<div class="testbar">সাইটের সর্বশেষ তালিকা <b>${dt(first)}</b> তারিখের।</div>`:'';
 return '<h2>কোম্পানিভিত্তিক বাচ্চার দর</h2>'+status('site','কোম্পানির দর')+gap+docTable(cols)+wait+(state==='ok'&&cols.length<3?`<p class="mut">সাইটে এখন ${bn(cols.length)} দিনের দর জমা পাওয়া গেছে।</p>`:'')}
function oldDayView(){const from=dayBefore(dayBefore(docDay));
 const l=(NET.gallery.data||[]).filter(i=>{if(!(i.target==='all'||i.target==='doc')||!i.createdAt)return false;const d=dhakaDay(i.createdAt);return d>=from&&d<=docDay}).sort((a,b)=>b.createdAt-a.createdAt);
 return docRatesFor(docDay)+(l.length?'<h2>ওই ৩ দিনে আপলোড করা ছবি</h2>'+l.map(i=>shotCard(i,'doc',true)).join(''):'')+'<button class="btn line" data-act="setDocDay" data-id="">আজকের দরে ফিরুন</button>'}
function pickDocDay(v){const now=dhakaDay();docDay=/^\d{4}-\d\d-\d\d$/.test(v)&&v<now?v:'';for(const k in docArch)if(docArch[k].state==='fail')delete docArch[k];const y=scrollY;render();scrollTo(0,y)}
PART.rates=()=>{const t=tabOf(),d=myDistrict();if(t==='doc'&&docDay)return fill('#dyn',oldDayView());const sum=summary(todaysReports()[d]);
 const mine=keys=>`<h2>${d?esc(d)+' জেলায় আজকের দর':'আপনার জেলার দর'}</h2>${status('reports','জেলার দর')}${d?keys.map(k=>rateRow(k,sum[k])).join(''):'<p class="mut">উপরে জেলা বেছে নিন।</p>'}<p class="mut">${repNote}</p>`;
 fill('#dyn',(t==='egg'?mine(['eggBrown','eggWhite'])+listrow('rates','tag','ডিমের রেটের ছবি','রেডি মুরগি ও ডিমের ছবিতে',undefined,'ready')
  :t==='ready'?pictures('ready')+mine(['broiler','sonali','colorBird'])
  :docRatesFor(dhakaDay())+pictures('doc'))
 +listrow('urates','clip','ইউজারদের দেওয়া সব দর',t==='doc'?'আজকের বাচ্চার রেট':'আজকের রেডি মুরগি ও ডিম, সব জেলা',undefined,t==='doc'?'doc':'ready')
 +(t==='doc'?listrow('feed','grain','ফিডের দাম','বস্তা প্রতি পাইকারি দাম'):'')
 +`<button class="btn gold" data-go="send" data-arg="${sendKind()}">${t==='doc'?'বাচ্চার রেট দিন':'আমার এলাকার রেট দিন'}</button>`
 +(t==='doc'?'':listrow('feed','grain','ফিডের দাম','বস্তা প্রতি পাইকারি দাম'))
 +listrow('givers','chick','সেরা রেটদাতা','আমার অবস্থান ও ব্যাজ')
 +'<button class="btn line" data-act="ratesAgain">দর আবার আনুন</button>')};
function countView(t){if(t==='egg')return;const key='fn_viewed_'+t;try{if(localStorage.getItem(key)===dhakaDay())return;localStorage.setItem(key,dhakaDay())}catch(e){return}postJSON('/api/live-visitors',{action:'view',kind:t})}
LOAD.rates=()=>{need('site');need('gallery');need('reports');need('views');countView(tabOf())};

// ---------- ইউজারদের দেওয়া দর ----------
V.urates=()=>{const t=arg==='doc'?'doc':'ready';return head('ইউজারদের দেওয়া দর','clip','rates:'+t,'আজকের, সবচেয়ে নতুন আগে')+`<main><div class="grid2">${[['ready','রেডি ও ডিম'],['doc','বাচ্চা']].map(x=>`<button class="small ${t===x[0]?'on':''}" data-go="urates" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div><div id="dyn" class="stack"></div></main>`};
PART.urates=()=>{const t=arg==='doc'?'doc':'ready',d=myDistrict();
 const sent=(NET.ufeed.data||[]).filter(e=>e.kind===t&&dhakaDay(e.t)===dhakaDay()).map(e=>{const z=ZONES.find(z=>z.id===e.zoneId);return {t:e.t,title:(e.label||(t==='doc'?'বাচ্চার রেট':'রেডি রেট'))+(z?' · '+z.bn:''),name:e.name,vals:e.values}});
 const card=(title,sub,vals)=>`<div class="card"><b>${esc(title)}</b><div class="mut">${sub}</div><div class="pills">${pills(vals)}</div></div>`;
 const areas=t==='doc'?[]:Object.entries(todaysReports()).filter(([,l])=>l.length).map(([name,l])=>({name,n:l.length,last:Math.max(...l.map(r=>r.t)),sum:summary(l)})).sort((a,b)=>(b.name===d)-(a.name===d)||b.last-a.last);
 const failed=status('ufeed','দর')+(t==='doc'?'':status('reports','জেলার দর'));
 fill('#dyn',failed+(areas.length?'<h2>জেলা অনুযায়ী</h2>'+areas.map(a=>card(a.name+' জেলা',bn(a.n)+' জন দিয়েছেন · '+ago(a.last),Object.fromEntries(Object.entries(a.sum).map(([k,s])=>[k,s.v])))).join(''):'')
 +(sent.length?`<h2>${t==='doc'?'বাচ্চার রেট':'মোকামের রেট'}</h2>`+sent.sort((a,b)=>b.t-a.t).map(r=>card(r.title,(r.name?esc(r.name):'একজন ভিজিটর')+' · '+ago(r.t),r.vals)).join(''):'')
 +(!failed&&!areas.length&&!sent.length&&NET.ufeed.data?'<div class="card">আজ এখনো কেউ রেট দেননি। প্রথম রেটটি আপনি দিন।</div>':'')
 +`<p class="mut">${repNote}</p><button class="btn gold" data-go="send" data-arg="${t==='doc'?'chick':'district'}">রেট দিন</button>`)};
LOAD.urates=()=>{need('ufeed');need('reports')};

// ---------- রেট পাঠান ----------
const kindOf=()=>['mokam','chick'].includes(arg)?arg:'district';
const rnum=(id,label)=>`<div><label for="r-${id}">${label}</label><input id="r-${id}" data-rate="${id}" inputmode="decimal" placeholder="৳"></div>`;
const hp='<input id="hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">';
V.send=()=>{const k=kindOf();let p={};try{p=JSON.parse(localStorage.getItem('fn_rate_pref'))||{}}catch(e){}
 return head('রেট পাঠান','tag','rates:'+(k==='chick'?'doc':'ready'),'পাঠালেই সবাই দেখতে পাবে')+`<main>
<div class="grid3 seg">${[['district','জেলার দর'],['mokam','মোকাম'],['chick','বাচ্চা']].map(x=>`<button class="small ${k===x[0]?'on':''}" data-go="send" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div>
<div class="card">${k==='district'?`<label for="sd" style="margin:0">জেলা</label><select id="sd">${districtOptions(myDistrict(),'জেলা বেছে নিন')}</select><div class="grid2">${DFIELDS.map(f=>rnum(f,FIELD[f]+(isEgg(f)?' (পিস)':' (কেজি)'))).join('')}</div>`
 :`<label for="tg" style="margin:0">${k==='mokam'?'মোকাম':'কোম্পানি ও ব্রিড'}</label><select id="tg"><option value="">বেছে নিন</option></select><div id="tgNote"></div>${k==='mokam'?`<div class="grid2">${MFIELDS.map(f=>rnum(f,FIELD[f]+(isEgg(f)?' (পিস)':' (কেজি)'))).join('')}</div>`:`${rnum('rate','আপনি যে রেটে বাচ্চা পাচ্ছেন (৳)')}<label for="zone">কোন জোনের রেট?</label><select id="zone"><option value="">সারা দেশ</option>${ZONES.map(z=>`<option value="${z.id}">${z.bn}</option>`).join('')}</select>`}`}
<p class="mut">যে রেট জানেন শুধু সেটুকু লিখুন।</p>
${field('sname','আপনার নাম (ইচ্ছা হলে)','text',p.name||'','maxlength="40"')}${k==='district'?'':field('sphone','ফোন (ইচ্ছা হলে, সাইটে দেখানো হয় না)','tel','','maxlength="20"')+field('snote','মন্তব্য (ইচ্ছা হলে)','text','','maxlength="300"')}${hp}</div>
<div id="err" class="card warn" hidden role="alert"></div><button class="btn gold" data-act="sendRate" id="go">রেট পাঠান</button><p class="mut">সঠিক রেট দিন। ভুল রেট অ্যাডমিন মুছে দিতে পারেন।</p></main>`};
PART.send=()=>{const k=kindOf(),sel=$('#tg');if(k==='district'||!sel)return;const l=NET.site.data?.[k==='mokam'?'mokams':'chicks']||[],cur=sel.value;
 if(sel.options.length!==l.length+1){sel.innerHTML='<option value="">বেছে নিন</option>'+l.map(x=>`<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('');sel.value=cur}
 fill('#tgNote',status('site','তালিকা')+(!l.length&&NET.site.state==='ok'?'<p class="mut">সাইটে এখন তালিকা নেই। "জেলার দর" দিয়ে পাঠান।</p>':''))};
LOAD.send=()=>need('site');
const showError=m=>{const e=$('#err');if(e){e.textContent=m;e.hidden=false}toast(m)};
const NETFAIL='পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।';
const BADGES=[[1,'🌱','নতুন রেটদাতা'],[5,'🥉','ব্রোঞ্জ রেটদাতা'],[15,'🥈','সিলভার রেটদাতা'],[30,'🥇','গোল্ড রেটদাতা'],[60,'💎','ডায়মন্ড রেটদাতা']];
const contrib=()=>{try{return JSON.parse(localStorage.getItem('fn_contrib'))||{}}catch(e){return {}}};
function recordRate(who){const s=contrib(),day=dhakaDay(),days=(Array.isArray(s.days)?s.days:[]).filter(d=>d!==day);
 try{localStorage.setItem('fn_contrib',JSON.stringify({total:(Number(s.total)||0)+1,days:[...days,day].slice(-60),todayCount:s.lastDay===day?(Number(s.todayCount)||0)+1:1,lastDay:day,who:who||s.who||''}))}catch(e){}}
let sending=false;
async function sendRate(){
 if(sending)return;
 const k=kindOf(),values={};
 document.querySelectorAll('[data-rate]').forEach(i=>{const v=en(i.value);if(v!=='')values[i.dataset.rate]=v});
 const target=k==='district'?$('#sd').value:$('#tg').value;
 if(!target)throw k==='district'?'জেলা বেছে নিন':k==='mokam'?'মোকাম বেছে নিন':'কোম্পানি ও ব্রিড বেছে নিন';
 if(!Object.keys(values).length)throw 'অন্তত একটি রেট লিখুন';
 if(Object.values(values).some(v=>!(Number(v)>0)))throw 'সঠিক সংখ্যা লিখুন';
 const name=$('#sname').value.trim(),website=$('#hp').value;
 const body=k==='district'?{district:target,values,name,website}:{kind:k==='mokam'?'ready':'doc',targetId:target,targetLabel:$('#tg').selectedOptions[0].textContent,...(k==='mokam'?{values}:{rate:values.rate,zoneId:$('#zone').value}),name,phone:$('#sphone').value.trim(),note:$('#snote').value.trim(),website};
 sending=true;const btn=$('#go');btn.disabled=true;btn.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
 const r=await postJSON(k==='district'?'/api/feedback?reports=1':'/api/rate-submissions',body);
 sending=false;
 // district reports answer {success:true} with status 201
 if(r.ok){if(k==='district')setDistrict(target);try{const p=JSON.parse(localStorage.getItem('fn_rate_pref'))||{};localStorage.setItem('fn_rate_pref',JSON.stringify({...p,name}))}catch(e){}
  recordRate(r.who);NET.reports.at=NET.ufeed.at=0;need(k==='district'?'reports':'ufeed',{fresh:true});
  if(view==='send'){fill('main',`<div class="card thanks"><h2>✓ ধন্যবাদ! আপনার রেট প্রকাশ হয়েছে।</h2><p class="mut">তালিকায় আসতে একটু সময় লাগতে পারে।</p></div><button class="btn gold" data-go="urates" data-arg="${k==='chick'?'doc':'ready'}">ইউজারদের দেওয়া দর দেখুন</button><button class="btn line" data-go="send" data-arg="${k}">আরেকটি রেট দিন</button>`);scrollTo(0,0)}else toast('রেট পাঠানো হয়েছে');return}
 if(view==='send'&&btn.isConnected){btn.disabled=false;btn.textContent='রেট পাঠান';showError(r.error||NETFAIL)}else toast(r.error||NETFAIL);
}

// ---------- সেরা রেটদাতা ----------
function streak(days){const set=new Set(days),prev=d=>new Date(Date.parse(d)-864e5).toISOString().slice(0,10);let c=dhakaDay(),n=0;if(!set.has(c))c=prev(c);while(set.has(c)){n++;c=prev(c)}return n}
V.givers=()=>head('সেরা রেটদাতা','chick','rates','আমার অবস্থান')+`<main><div id="dyn" class="stack"></div></main>`;
PART.givers=()=>{const s=contrib(),total=Number(s.total)||0,badge=[...BADGES].reverse().find(b=>total>=b[0]),next=BADGES.find(b=>total<b[0]),run=streak(Array.isArray(s.days)?s.days:[]),t=NET.top.data;
 fill('#dyn',`<div class="card"><h2>আমার অবস্থান</h2><p><b>${badge?badge[1]+' '+badge[2]:'এখনো রেট দেননি'}</b><br>এই ফোন থেকে মোট ${bn(total)}টি রেট${run>1?' · 🔥 টানা '+bn(run)+' দিন':''}</p>${next?`<p class="mut">আর ${bn(next[0]-total)}টি রেট দিলেই ${next[1]} ${next[2]} ব্যাজ।</p>`:''}</div>
${status('top','তালিকা')}${t?`<h2>গত ${bn(t.days)} দিনের সেরা রেটদাতা</h2>${t.top.map((g,i)=>`<div class="card item ${g.who&&g.who===s.who?'me':''}"><b class="rank">${bn(i+1)}</b><span><b>${g.name?esc(g.name):'একজন ভিজিটর'}${g.who&&g.who===s.who?' (আপনি)':''}</b><small>আজ ${bn(g.today)}টি</small></span><b class="price">${bn(g.count)}টি</b></div>`).join('')||'<div class="card">এখনো কেউ নেই।</div>'}`:''}
<button class="btn gold" data-go="send">রেট দিন</button>`)};
LOAD.givers=()=>need('top');

// ---------- ফিডের দাম ----------
const feedFilter={q:'',company:'',type:''};
V.feed=()=>head('পোল্ট্রি ফিডের দাম','grain','rates','বস্তা প্রতি পাইকারি দাম')+`<main><div class="card"><input id="fq" data-input="feedq" value="${esc(feedFilter.q)}" placeholder="কোম্পানি বা পণ্য খুঁজুন" aria-label="খুঁজুন" style="margin:0"><div class="grid2"><select id="fc" data-change="feedc" aria-label="কোম্পানি"></select><select id="ft" data-change="feedt" aria-label="ধরন"></select></div></div><div id="dyn" class="stack"></div><p class="mut">এলাকাভেদে দাম সামান্য ভিন্ন হতে পারে।</p></main>`;
function feedList(){const f=NET.feed.data,l=f?.list||[],q=feedFilter.q.trim().toLowerCase();
 const shown=l.filter(x=>(!feedFilter.company||x.company===feedFilter.company)&&(!feedFilter.type||x.type===feedFilter.type)&&(!q||(x.company+' '+x.product).toLowerCase().includes(q))).sort((a,b)=>a.company.localeCompare(b.company,'bn')||a.price-b.price);
 const last=l.reduce((m,x)=>x.changed>m?x.changed:m,'');
 fill('#dyn',status('feed','ফিডের দাম')+(last?`<p class="mut">সর্বশেষ বদল: ${dt(last)}${nb(f.at)}</p>`:'')+(shown.map(x=>{const d=x.prev?x.price-x.prev:0;return `<div class="card item">${img('grain')}<span><b>${esc(x.product)}</b><small>${esc(x.company)} · ${esc(x.type)}${x.weight?' · '+esc(x.weight):''}</small>${d?`<small class="${d>0?'late':'down'}">${d>0?'▲ বেড়েছে':'▼ কমেছে'} ৳${fmt(Math.abs(d))} (আগে ৳${fmt(x.prev)})</small>`:''}</span>${price(x.price)}</div>`}).join('')||(f&&NET.feed.state!=='loading'?`<div class="card">${l.length?'কিছু পাওয়া যায়নি':'ফিডের দাম এখনো দেওয়া হয়নি।'}</div>`:'')))}
PART.feed=()=>{const l=NET.feed.data?.list||[];for(const [id,key,all] of [['#fc','company','সব কোম্পানি'],['#ft','type','সব ধরন']]){const sel=$(id),opts=[...new Set(l.map(x=>x[key]).filter(Boolean))];if(sel&&sel.options.length!==opts.length+1){sel.innerHTML=`<option value="">${all}</option>`+opts.map(o=>`<option ${o===feedFilter[key]?'selected':''}>${esc(o)}</option>`).join('')}}feedList()};
LOAD.feed=()=>need('feed');

// ---------- full-screen viewer and follow step (outside #app, so a redraw does not close them) ----------
let shot=null, big=false, gate=null;
const layer=document.createElement('div');document.body.appendChild(layer);
const findShot=id=>(NET.gallery.data||[]).find(i=>i.id===id);
function paint(){
 let h='';
 if(shot)h+=`<div class="viewer" role="dialog" aria-modal="true" aria-label="${title(shot)}"><div class="vbar"><button class="small" data-act="closeShot">✕ বন্ধ</button><button class="small" data-act="zoom">${big?'ছোট করুন':'🔍 বড় করুন'}</button><button class="small" data-act="download" data-id="${shot.id}">⬇ ডাউনলোড</button></div><div class="vbody"><img class="rimg ${big?'big':''}" crossorigin="anonymous" src="${esc(shot.url)}" alt="${title(shot)}" data-act="zoom"></div></div>`;
 if(gate){const done=gate.yt&&gate.fb,links=follows();
  h+=`<div class="sheet" role="dialog" aria-modal="true" aria-label="ডাউনলোডের আগে ফলো"><div class="card"><h2>${gate.what} ডাউনলোড করুন</h2><p>আগে YouTube চ্যানেল সাবস্ক্রাইব, তারপর Facebook পেজ ফলো করুন।</p>
<a class="btn red link" href="${esc(links.yt)}" target="_blank" rel="noopener" data-follow="yt">${gate.yt?'✔':'১.'} YouTube সাবস্ক্রাইব করুন</a>
${gate.yt?`<a class="btn link" style="background:#1457b8" href="${esc(links.fb)}" target="_blank" rel="noopener" data-follow="fb">${gate.fb?'✔':'২.'} Facebook পেজ ফলো করুন</a>`:'<button class="btn line" disabled>🔒 ২. আগে YouTube সাবস্ক্রাইব করুন</button>'}
<label class="tick"><input type="checkbox" id="agree" ${done?'':'disabled'} ${gate.ok?'checked':''}> আমি সাবস্ক্রাইব ও ফলো করেছি।</label>
${done&&gate.ok?'<button class="btn gold" data-act="gateDone">⬇ ডাউনলোড করুন</button>':''}<button class="btn line" data-act="gateClose">বাতিল</button></div></div>`}
 layer.innerHTML=h;document.body.style.overflow=h?'hidden':'';
}
async function saveFile(url,name,pdf){
 try{const r=await fetch(url);if(!r.ok)throw 0;const blob=await r.blob();
  if(pdf&&await blob.slice(0,5).text()!=='%PDF-')throw 0; // an error page must never be saved as a .pdf
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('ডাউনলোড শুরু হয়েছে')
 }catch(e){openExt(url)}
}
function savePicture(i){const x=(/\.(png|webp|jpe?g)(?:\?|$)/i.exec(i.url)||[,'jpg'])[1].toLowerCase();return saveFile(i.url,`fosholnexa-${i.id}.${x}`)}
const followed=()=>{try{return localStorage.getItem(FOLLOW_KEY)==='1'}catch(e){return false}};
function gated(what,run){if(followed())run();else{need('site');gate={what,run};paint()}}
Object.assign(A,{
 setDocDay(e){pickDocDay(e.dataset.id)},
 docRetry(){for(const k in docArch)if(docArch[k].state==='fail')delete docArch[k];redraw()},
 sendRate,
 ratesAgain(){['gallery','reports','views','site'].forEach(k=>need(k,{force:true}))},
 shareRates(e){const doc=e.dataset.kind==='doc';shareText(`ফসলনেক্সায় ${doc?'বাচ্চার':'রেডি মুরগি ও ডিমের'} আজকের রেটের ছবি দেখুন:\nhttps://fosholnexa.com/?tab=${doc?'doc':'ready'}`)},
 openShot(e){shot=findShot(e.dataset.id)||null;big=false;paint()},
 closeShot(){shot=null;paint()},
 zoom(){big=!big;paint()},
 download(e){const i=findShot(e.dataset.id);if(i)gated('ছবিটি',()=>savePicture(i))},
 gateClose(){gate=null;paint()},
 gateDone(){if(!(gate&&gate.yt&&gate.fb&&gate.ok))return;const run=gate.run;try{localStorage.setItem(FOLLOW_KEY,'1')}catch(e){}gate=null;paint();run()}
});
// follow links open normally; we only note the tap and unlock the next step
document.addEventListener('click',e=>{const a=e.target.closest('[data-follow]');if(a&&gate){gate[a.dataset.follow]=true;setTimeout(paint,100)}});
document.addEventListener('change',e=>{if(e.target.id==='agree'&&gate){gate.ok=e.target.checked;paint()}});
const CHANGE={docday(el){pickDocDay(el.value)},docZone(el){docZone=el.value;try{localStorage.setItem('fn_app_doc_zone',docZone)}catch(e){}redraw()},district(el){setDistrict(el.value);redraw()},feedc(el){feedFilter.company=el.value;feedList()},feedt(el){feedFilter.type=el.value;feedList()}};
const INPUT={feedq(el){feedFilter.q=el.value;feedList()}};
document.addEventListener('change',e=>{const k=e.target.dataset?.change;if(k&&CHANGE[k])CHANGE[k](e.target)});
document.addEventListener('input',e=>{const k=e.target.dataset?.input;if(k&&INPUT[k])INPUT[k](e.target)});
// if a picture host refuses the cross-origin (cacheable) request, show it the plain way
document.addEventListener('error',e=>{const m=e.target;if(m.classList?.contains('rimg')&&m.hasAttribute('crossorigin')){const s=m.src;m.removeAttribute('crossorigin');m.src='';m.src=s}},true);
