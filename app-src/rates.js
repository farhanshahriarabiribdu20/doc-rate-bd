// বাজার দর: the admin's rate pictures, the rates visitors send (by district, mokam or chick company), feed prices.
// Viewing and zoom are open to everyone; downloading asks for the YouTube + Facebook follow, like the website.
// owner, 25 Dec 2026: the ready tab = who gave a rate today, the admin's picture, the live-chat card. Everything that comes from the mokam SHEET
// (zone / mokam boxes, averages, 7-day trend, date picker) is hidden in the app. The data is not deleted: `true` brings it all back.
const SHOW_READY_SHEET=false;
const SHOW_RATE_PICTURES=false; // as on the website (owner, 30 Nov 2026). true shows the admin's rate pictures again.
const FOLLOW_KEY='fn_follow_ok'; // same follow key as the website
const FIELD={broiler:'ব্রয়লার',broilerGrill:'ব্রয়লার (গ্রিল)',broilerMedium:'ব্রয়লার (মিডিয়াম)',broilerBig:'ব্রয়লার (বড়)',colorBird:'কালার বার্ড',sonali:'সোনালী',sonaliSuper:'সোনালী সুপার',eggBrown:'লাল ডিম',eggWhite:'সাদা ডিম',psCull:'পিএস কাল',rate:'বাচ্চার রেট'};
const FICON={broiler:'broiler',colorBird:'colorbird',sonali:'sonali',eggBrown:'egg',eggWhite:'egg'};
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
const repNote='ভিজিটরদের পাঠানো রেট, সরকারি বা কোম্পানির রেট নয়। একজন দিলে তাঁর রেট, বেশি জন দিলে সবার গড় দর।';

// ---------- the home screen's "আজকের বাজার দর" card, notice board and channels ----------
// The moving notice board on top of Home: the text the admin types (one notice per line), hidden when empty. The text is there twice so the
// loop has no gap. noteRun() is called on every repaint but touches the page only when the text changed: otherwise the line would start again.
const noteList=()=>String(NET.chick&&NET.chick.data?.note||'').split('\n').map(x=>x.trim()).filter(Boolean);
function noteRun(){const b=$('#noteBar');if(!b)return;const l=noteList(),k=l.join('\n');if(b.dataset.k===k)return;b.dataset.k=k;
 if(!l.length){b.innerHTML='';return}
 const run=l.map(x=>`<span>${esc(x)}</span>`).join('');
 b.innerHTML=`<div class="nbbar" role="region" aria-label="নোটিশ"><span class="nbico">${img('horn')}</span><div class="nbwin"><div class="nbtrk"><div class="nbrun">${run}</div><div class="nbrun nbtwo" aria-hidden="true">${run}</div></div></div></div>`;
 nbGo()}
// The line moves a WHOLE number of screen dots on every frame (also when the phone switches between 60 and 120 pictures a second), so the letters never shiver.
// A 90 Hz screen gets its own speed once it is recognised. Only `transform` moves, the graphics chip does it alone.
let NBA=null;
function nbGo(){const t=$('.nbtrk');if(!t||!t.animate||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const old=NBA,at=old&&old.effect&&old.effect.target===t?(old.currentTime||0)/old.effect.getTiming().duration%1:0;if(old)old.cancel();
 const d=devicePixelRatio||1,run=[...t.children],spd=hz=>Math.max(1,Math.round(45*d/hz))*hz/d,v=spd(d<1.6?60:120);run.forEach(r=>r.style.width='');
 const w=Math.ceil(Math.max(run[0].getBoundingClientRect().width,t.parentElement.clientWidth)*d)/d;run.forEach(r=>r.style.width=w+'px');
 const a=NBA=t.animate([{transform:'translate3d(0,0,0)'},{transform:`translate3d(${-w}px,0,0)`}],{duration:w/v*1000,iterations:Infinity});a.currentTime=at*w/v*1000;
 const g=[];let p=0;const f=n=>{if(NBA!==a||!t.isConnected)return;if(p)g.push(n-p);p=n;if(g.length<50)return requestAnimationFrame(f);
  const hz=1000/g.sort((x,y)=>x-y)[25];if(hz>80&&hz<100)a.updatePlaybackRate(spd(90)/v)};setTimeout(()=>requestAnimationFrame(f),2500)}
// the width is only right once the Bengali font is there
if(document.fonts&&document.fonts.addEventListener)document.fonts.addEventListener('loadingdone',()=>nbGo());addEventListener('resize',()=>nbGo());
// "আজকের বাচ্চার (DOC) দর" on the home screen: the average chick rate per kind (all zones) with the lowest-highest range, from today's list
// (the admin's report-date rows with visitor rates laid over them, the same list the DOC screen draws from). Nothing is shown until the list is here.
function homeDoc(){const s=NET.site.data;if(!s)return '';
 const rows=liveDoc().map(r=>({r,v:pos(SITE.rateForRegion(r,'all'))})).filter(x=>x.v);if(!rows.length)return '';
 const kinds=[['ব্রয়লার বাচ্চা',r=>r.category==='broiler'],['সোনালী ও কালার',r=>r.category==='sonali'],['লেয়ার বাচ্চা',r=>String(r.category).startsWith('layer')]];
 const date=s.reportDate||'',sub=date&&date!==dhakaDay()?'তালিকার তারিখ '+dt(date):'আজকের তালিকা';
 const line=([label,is])=>{const v=rows.filter(x=>is(x.r)).map(x=>x.v);if(!v.length)return '';
  return `<button class="rrow" data-go="rates" data-arg="doc">${img('chick')}<span>${label}</span><small>${Math.min(...v)===Math.max(...v)?'':money(Math.min(...v))+' – '+money(Math.max(...v))+' · '}${bn(v.length)}টি কোম্পানি</small>${price(Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10)}</button>`};
 return `<div class="card"><div class="lrow cardhead"><span><b>আজকের বাচ্চার (DOC) দর</b><small>${sub} · কোম্পানিগুলোর গড় দাম, প্রতি পিস</small></span><button class="see" data-go="rates" data-arg="doc">সব দেখুন ›</button></div>${kinds.map(line).join('')}</div>`}
// Home: one compact strip with today's average chick rate per kind and the change since the previous list day (reads only; yesterday = the day archive, CDN cached)
const KIND3=[['ব্রয়লার',r=>r.category==='broiler'],['সোনালি',r=>r.category==='sonali'],['লেয়ার',r=>String(r.category).startsWith('layer')]];
const kindAvg=(rates,is)=>{const v=rates.filter(is).map(r=>pos(SITE.rateForRegion(r,'all'))).filter(Boolean);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10:0};
const CK=[['broiler','ব্রয়লার','chick_broiler'],['color','কালার','chick_color'],['sonali','সোনালী','chick_sonali'],['layer','লেয়ার','chick_layer'],['cock','কক','chick_cock']];
// Home: today's chick (DOC) price per breed, typed by the admin. Hidden until a price exists and when the newest save is older than 3 days.
// "no chicks are sold today" (admin's button, owner, 1 Jan 2027): no chick price anywhere in the app until midnight
const docOff=()=>!!(NET.chick.data&&NET.chick.data.off===dhakaDay());
const DOCOFF=()=>empty('chick','আজ বাচ্চার দর নেই');
function homeStrip(){const c=NET.chick&&NET.chick.data;if(!c||!c.t||docOff()||Date.now()-c.t>3*864e5)return '';
 const rows=CK.filter(k=>c.r[k[0]]).map(k=>`<div class="ckrow">${img(k[2])}<b>${k[1]}</b><span class="ckp">৳${fmt(c.r[k[0]])}</span></div>`).join('');
 if(!rows)return '';
 const tm=new Date(c.t).toLocaleDateString('bn-BD',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Dhaka'});
 return `<div class="card ckcard"><div class="lrow cardhead"><span><b>আজকের বাচ্চার (DOC) দর</b><small>${tm}</small></span></div>${rows}</div>`}
function homeDyn(){const d=myDistrict(),sum=summary(todaysReports()[d]);
 const hubs=liveReady(),useAvg=!Object.keys(sum).length&&hubs.length>0,avgDate=useAvg?NET.site.data?.readyDate||'':'';
 const homeKey={broiler:'broilerMedium',sonali:'sonali',eggBrown:'eggBrown'};
 const homeVal=k=>useAvg?mean(hubs,homeKey[k],k==='eggBrown'):sum[k]&&sum[k].v;
 return `<a class="card item wag" href="${WA_GROUP}" target="_blank" rel="noopener">${cico("wa")}<span><b>হোয়াটসঅ্যাপ গ্রুপে যোগ দিন</b><small>রেট ও বাজারের খবর</small></span><b class="chev">›</b></a>
<a class="card item" href="${esc(follows().fb)}" target="_blank" rel="noopener">${cico("fb")}<span><b>ফেসবুক পেজ ফলো করুন</b><small>FosholNexa BD</small></span><b class="chev">›</b></a>
<a class="card item yt" href="${esc(follows().yt)}" target="_blank" rel="noopener">${cico("yt")}<span><b>ইউটিউব চ্যানেল সাবস্ক্রাইব করুন</b><small>খামারের ভিডিও ও বাজার বিশ্লেষণ</small></span><b class="chev">›</b></a>`}
// "এখন N জন অ্যাপ ব্যবহার করছেন": the number of phones that pinged in the last 5 minutes (this phone included, so never below 1).
// Hidden when it cannot be read or is older than 10 minutes: a failed read must not look like "nobody".
function onlineBar(){const o=NET.online.data;if(!o||Date.now()-(NET.online.got||0)>600000)return '';
 return `<div class="online" role="status"><i aria-hidden="true"></i><span><b>এখন ${bn(Math.max(1,o.n))} জন</b> অ্যাপ ব্যবহার করছেন</span></div>`}
LOAD.home=()=>{need('chick');need('reports');need('site');need('live');need('online');need('chatmeta')};
PART.home=()=>{noteRun();fill('#homeStrip',homeStrip());rdStatPaint();fill('#homeDyn',homeDyn());fill('#onlineBar',onlineBar())};

// ---------- বাজার দর ----------
// the egg tab is switched off (owner, 26 Dec 2026); true brings it back
const SHOW_EGG_TAB=false;
const tabOf=()=>arg==='doc'||(arg==='egg'&&SHOW_EGG_TAB)?arg:'ready';
const CHATTOP=(short)=>`<button class="chatTop" data-go="rchat">${img('chat')}<span><b>ফসল নেক্সা লাইভ চ্যাট <em class="unr" hidden></em></b>${short?'':'<small>রেট, রোগ, ফিড, কেনাবেচা: জিজ্ঞাসা করুন, অন্য খামারিরা উত্তর দেবে</small>'}</span><span class="go">খুলুন ›</span></button>`;
// unread chat messages: the newest ids come from one shared copy (chatmeta); the phone remembers the last id it showed (fn_chat_seen).
// Own messages are not counted; a phone that never opened the chat counts only the last 24 hours. Nothing is shown when it cannot be read.
function unreadCount(){const n=NET.chatmeta,d=n.data;if(!d||Date.now()-(n.got||0)>900000)return 0;
 let seen='',me='';try{seen=localStorage.getItem('fn_chat_seen')||'';me=localStorage.getItem('fn_chat_who')||''}catch(e){}
 const from=seen||'m-'+String(Date.now()-864e5).padStart(13,'0');return d.list.filter(e=>e.id>from&&(!me||e.w!==me)).length}
function paintUnread(){const c=unreadCount(),t=c>=50?'৫০+':bn(c);
 document.querySelectorAll('.chatTop').forEach(b=>{const u=b.querySelector('.unr');if(u){u.hidden=!c;u.textContent=c?t+'টি নতুন মেসেজ':''}});
 document.querySelectorAll('nav [data-go="rchat"]').forEach(b=>{let d=b.querySelector('.ndot');if(!c||view==='rchat'){if(d)d.remove();return}if(!d){d=document.createElement('i');d.className='ndot';b.appendChild(d)}d.textContent=c>=50?'৫০+':bn(c);})}
const sendKind=()=>tabOf()==='doc'?'chick':'district';
V.rates=()=>{const t=tabOf(),old=t==='doc'?docDay:t==='ready'?readyDay:'';return head(old?(t==='doc'?'বাচ্চার দর':'রেডি মুরগি ও ডিমের দর'):'আজকের বাজার দর','tag','home',old?'বাছাই করা তারিখ: '+longDay(old):'ফসলনেক্সার দর')+`<main>${SHOW_READY_SHEET?CHATTOP():''}
<div class="${SHOW_EGG_TAB?'grid3':'grid2'} seg">${[['ready','রেডি মুরগি'],['doc','বাচ্চা (DOC)'],...(SHOW_EGG_TAB?[['egg','ডিম']]:[])].map(x=>`<button class="small ${t===x[0]?'on':''}" data-go="rates" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div>
${t==='egg'||(t==='ready'&&!SHOW_READY_SHEET)||(t==='doc'&&!SHOW_DOC_FULL)?'':dayCard(t)}
${t==='doc'||(t==='ready'&&!SHOW_READY_SHEET)?'':`<div class="card"><label for="dist" style="margin:0">আপনার জেলা (খামারিদের দেওয়া দর দেখতে)</label><select id="dist" data-change="district">${districtOptions(myDistrict(),'জেলা বেছে নিন')}</select></div>`}
${t==='ready'&&!SHOW_READY_SHEET?RGGIVE+rgBox():t==='doc'&&!SHOW_DOC_FULL?'<div id="dsTop" class="stack">'+dsTop()+'</div>':''}<div id="dyn" class="stack"></div>${t==='ready'&&!SHOW_READY_SHEET?'<div id="rgGraph"></div>'+CHATTOP():''}</main>`};
// first thing on the ready tab (owner, 26 Dec 2026)
const RGGIVE=`<div class="rggive"><button class="btn gold" data-go="send" data-arg="district">রেডি মুরগির রেট দিন</button><p>আপনার রেটে পাশের খামারিরা উপকৃত হবেন</p></div>`;
// a fresh visit starts with an empty box
function rgBox(){if((document.activeElement||{}).id!=='rgq')rgq='';return srchBox('rgq',rgq,'জেলা বা মুরগির নাম খুঁজুন')}
function srchBox(id,v,ph){return `<div class="rgsr"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.8-3.8"/></svg><input id="${id}" data-input="${id}" type="text" enterkeyhint="search" autocomplete="off" maxlength="40" value="${esc(v)}" placeholder="${ph}" aria-label="${ph}"><button id="${id}x" data-act="srchClear" data-id="${id}" aria-label="মুছুন" ${v?'':'hidden'}>${IC_X}</button></div>`}
const dayWarn=ms=>{if(!ms)return '';const age=Math.round((Date.parse(dhakaDay())-Date.parse(dhakaDay(ms)))/864e5);return `<div class="mut">আপলোড: ${dt(dhakaDay(ms))}</div>${age>=2?`<div class="testbar warn"><b>${bn(age)} দিন আগে আপলোড করা।</b> ছবিতে লেখা তারিখ দেখে নিন।</div>`:''}`};
const title=i=>esc(i.caption||'রেট চার্ট');
const shotCard=(i,t,old)=>`<div class="card shot"><button data-act="openShot" data-id="${i.id}" aria-label="${title(i)} বড় করে দেখুন"><img class="rimg" crossorigin="anonymous" src="${esc(i.url)}" alt="${title(i)}" loading="lazy"><span>🔍 বড় করে দেখুন</span></button><b>${title(i)}${nb(i.createdAt)}</b>${old?`<div class="mut">আপলোড: ${dt(dhakaDay(i.createdAt))}</div>`:dayWarn(i.createdAt)}<div class="grid2"><button class="btn" data-act="download" data-id="${i.id}">⬇ ডাউনলোড</button><button class="btn line" data-act="shareRates" data-kind="${t}">লিংক পাঠান</button></div></div>`;
function pictures(t){if(!SHOW_RATE_PICTURES)return '';const all=NET.gallery.data,l=(all||[]).filter(i=>i.target==='all'||i.target===t),v=NET.views.data;
 return status('gallery','রেটের ছবি')+(l.map(i=>shotCard(i,t)).join('')
 ||(all&&NET.gallery.state!=='loading'?'<div class="card">আজকের রেটের ছবি এখনো দেওয়া হয়নি।</div>':''))
 +(l.length&&pos(v?.today?.[t])?`<p class="mut">আজ ${bn(pos(v.today[t]))} জন দেখেছেন · মোট ${bn(pos(v.total?.[t]))}</p>`:'')}

// ---------- রেডি মুরগির পাতা ----------
// ---- search on the ready tab: a district (Bengali or English letters) and / or a bird; the box sits outside #dyn, so a refresh never wipes the typing ----
let rgq='';
const DIST_LAT={'ঢাকা':'dhaka','গাজীপুর':'gazipur gajipur','নারায়ণগঞ্জ':'narayanganj narayangonj','নরসিংদী':'narsingdi norsingdi','টাঙ্গাইল':'tangail','কিশোরগঞ্জ':'kishoreganj kishorganj kishorgonj','মানিকগঞ্জ':'manikganj manikgonj','মুন্সিগঞ্জ':'munshiganj munshigonj','মুন্সীগঞ্জ':'munshiganj munshigonj','ফরিদপুর':'faridpur foridpur','গোপালগঞ্জ':'gopalganj gopalgonj','মাদারীপুর':'madaripur','রাজবাড়ী':'rajbari','রাজবাড়ি':'rajbari','শরীয়তপুর':'shariatpur soriotpur','শরিয়তপুর':'shariatpur soriotpur','চট্টগ্রাম':'chittagong chattogram ctg','কুমিল্লা':'comilla cumilla kumilla','নোয়াখালী':'noakhali','ফেনী':'feni','চাঁদপুর':'chandpur','ব্রাহ্মণবাড়িয়া':'brahmanbaria bbaria','লক্ষ্মীপুর':'lakshmipur laxmipur','কক্সবাজার':'coxsbazar cox','রাঙ্গামাটি':'rangamati','রাঙামাটি':'rangamati','বান্দরবান':'bandarban','খাগড়াছড়ি':'khagrachari khagrachhari','রাজশাহী':'rajshahi','বগুড়া':'bogura bogra','পাবনা':'pabna','নাটোর':'natore nator','নওগাঁ':'naogaon noagaon','সিরাজগঞ্জ':'sirajganj sirajgonj','জয়পুরহাট':'joypurhat jaipurhat','চাঁপাইনবাবগঞ্জ':'chapainawabganj chapai nawabganj','রংপুর':'rangpur rongpur','দিনাজপুর':'dinajpur','গাইবান্ধা':'gaibandha','কুড়িগ্রাম':'kurigram','নীলফামারী':'nilphamari','ঠাকুরগাঁও':'thakurgaon','লালমনিরহাট':'lalmonirhat','পঞ্চগড়':'panchagarh ponchogor','খুলনা':'khulna','যশোর':'jessore jashore','ঝিনাইদহ':'jhenaidah jhinaidah','কুষ্টিয়া':'kushtia','সাতক্ষীরা':'satkhira','বাগেরহাট':'bagerhat','মাগুরা':'magura','নড়াইল':'narail','চুয়াডাঙ্গা':'chuadanga','মেহেরপুর':'meherpur','সিলেট':'sylhet','মৌলভীবাজার':'moulvibazar maulvibazar','হবিগঞ্জ':'habiganj hobigonj','সুনামগঞ্জ':'sunamganj sunamgonj','ময়মনসিংহ':'mymensingh','জামালপুর':'jamalpur','নেত্রকোনা':'netrokona netrakona','নেত্রকোণা':'netrokona netrakona','শেরপুর':'sherpur','বরিশাল':'barisal barishal','পটুয়াখালী':'patuakhali','ভোলা':'bhola','পিরোজপুর':'pirojpur','ঝালকাঠি':'jhalokati jhalakathi','বরগুনা':'barguna'};
const BIRD_KW={broiler:'ব্রয়লার বয়লার broiler boiler',sonali:'সোনালী শোনালি sonali',color:'কালার বার্ড color colour colorbird bird',layer:'লেয়ার layer',cock:'কক cock kok',doc:'বাচ্চা ডিওসি doc chick'};
// the same word however it is spelled: য় in one or two parts, ি/ী, ু/ূ, ন/ণ, স/শ/ষ, no chandrabindu
const rgn=v=>String(v||'').normalize('NFD').toLowerCase().replace(/[\u09bc\u0981\u200b-\u200d'’.]/g,'').replace(/ী/g,'ি').replace(/ূ/g,'ু').replace(/[ণঞ]/g,'ন').replace(/[শষ]/g,'স');
const rgWords=v=>rgn(v).split(/[^a-z0-9\u0980-\u09ff]+/).filter(Boolean);
const RG_SKIP=new Set(rgWords('জেলা জেলার জেলায় দর দাম রেট মুরগি মুরগির রেডি আজকের আজ এর er rate rates dor dam price murgi ready today'));
// a typed word fits a name word when it is its beginning, or the name with a short ending ("ঢাকার", "dhakar")
// or, for long words, when one letter is wrong, missing or extra ("ব্রহ্মণবাড়িয়া")
const rgNear=(a,b)=>{if(Math.min(a.length,b.length)<6||Math.abs(a.length-b.length)>1)return false;let i=0,j=0;while(i<a.length&&a[i]===b[i])i++;while(j<a.length-i&&j<b.length-i&&a[a.length-1-j]===b[b.length-1-j])j++;return Math.max(a.length,b.length)-i-j<=1};
const rgHit=(q,w)=>w.startsWith(q)||(w.length>=4&&q.startsWith(w)&&q.length-w.length<=2)||rgNear(q,w);
const rgDist=d=>rgWords(d+' '+(DIST_LAT[d]||DIST_LAT[Object.keys(DIST_LAT).find(k=>String(d).includes(k))]||''));
const rgBird=k=>rgWords(BIRD_KW[/^broiler/.test(k)?'broiler':/^sonali/.test(k)?'sonali':k==='colorBird'?'color':'']||FIELD[k]);
const rgQuery=()=>rgWords(rgq).filter(w=>!RG_SKIP.has(w));
function rgNone(q){const has=k=>q.some(w=>rgWords(BIRD_KW[k]).some(x=>rgHit(w,x))),isBird=q.length===1&&Object.values(BIRD_KW).some(v=>rgWords(v).includes(q[0])),d=!isBird&&DISTRICTS.filter(x=>{const h=rgDist(x);return q.some(w=>w.length>1&&h.some(y=>rgHit(w,y)))})[0];
 const chick=has('layer')?'layer':has('cock')||has('doc')?'all':'',bird=['broiler','sonali','color'].find(has),nm=bird?{broiler:'ব্রয়লারের',sonali:'সোনালীর',color:'কালার বার্ডের'}[bird]+' ':'';
 if(chick&&!d)return `<div class="card rgnone"><p>${chick==='layer'?'লেয়ার':'বাচ্চার'} দর আছে বাচ্চা (DOC) ট্যাবে।</p><button class="btn gold" data-act="rgDoc" data-id="${chick}">${chick==='layer'?'লেয়ার বাচ্চার':'বাচ্চার'} দর দেখুন</button></div>`;
 return `<div class="card rgnone"><p>${d?`${esc(d)} জেলায় আজ এখনো কেউ ${nm}দর দেননি।`:bird?`আজ এখনো কেউ ${nm}দর দেননি।`:'এই নামে কোনো জেলা বা মুরগি পাওয়া যায়নি।'}</p></div>`}
const rgList=()=>rgQuery().length?readyGivers():todayCard(false)+readyGivers();
// everybody who sent a ready-bird rate today (district rates + mokam rates), newest first
function readyGivers(){const q=rgQuery();const keep=o=>Object.fromEntries(Object.entries(o||{}).filter(([k,v])=>FIELD[k]&&!isEgg(k)&&pos(v)));
 const l=[...Object.entries(todaysReports()).flatMap(([d,a])=>a.map(r=>({n:r.n,where:d,t:r.t,v:keep(r.f),a:r.a,i:r.i}))),
  ...(NET.ufeed.data||[]).filter(e=>e.kind==='ready'&&dhakaDay(e.t)===dhakaDay()).map(e=>({n:e.name,where:e.label,t:e.t,v:keep(e.values),ok:e.ok,a:e.a,i:e.i}))].filter(x=>Object.keys(x.v).length).sort((a,b)=>b.t-a.t);
 if(!l.length)return q.length&&NET.reports.state==='ok'?rgNone(q):'';
 const keys=['broiler','sonali','colorBird',...new Set(l.flatMap(x=>Object.keys(x.v)))].filter((k,i,a)=>a.indexOf(k)===i),MAX=q.length?60:6;let cut=false;
 const fits=(x,k)=>{if(!q.length)return true;const h=[...rgDist(x.where),...rgBird(k)];return q.every(w=>h.some(y=>rgHit(w,y)))},seen=new Set();
 const box=k=>{const r=l.filter(x=>x.v[k]&&fits(x,k));r.forEach(x=>seen.add(x));if(!r.length)return '';const p=r.map(x=>Number(x.v[k])),lo=Math.min(...p),hi=Math.max(...p);if(r.length>MAX)cut=true;
  return `<div class="card rgvbox"><div class="rgvhd"><b>${FIELD[k]}</b><span>৳${fmt(lo)}${hi>lo?'–'+fmt(hi):''} · ${bn(r.length)} জন</span></div>${r.slice(0,MAX).map(x=>`<div class="rgvrow">${av(x.n||'ভিজিটর','cmav sm',avKey({pid:x.i}))}<div><b>${x.where?esc(x.where):(x.n?esc(x.n):'একজন ভিজিটর')}</b><small>${x.where?(x.n?esc(x.n):'একজন ভিজিটর'):''}${x.a?ADMB:''}${x.ok?' <em class="dgok">✔ বিশ্বস্ত</em>':''}${x.where?' · ':''}${ago(x.t)}</small><small>${dayClock(x.t)}</small></div><strong>৳${fmt(x.v[k])}<em>${per(k).replace('প্রতি ','/')}</em></strong></div>`).join('')}</div>`};
 const html=keys.map(box).join('');if(!html)return rgNone(q);
 return `<h2 class="rgvt">আজ যাঁরা রেট দিয়েছেন<span>${bn(seen.size)} জন</span></h2>${html}${cut?listrow('urates','clip','সব দেখুন','মোট '+bn(l.length)+'টি',undefined,'ready'):''}`}
// the admin's picture(s) for the ready market: only those of the newest upload day, with that day in the title
function readyPicture(){const l=(NET.gallery.data||[]).filter(i=>i.target==='ready'||i.target==='all').sort((a,b)=>b.createdAt-a.createdAt);
 if(!l.length)return status('gallery','রেটের ছবি');
 const d=dhakaDay(l[0].createdAt),old=Math.round((Date.parse(dhakaDay())-Date.parse(d))/864e5);
 return `<h2>${old?'রেডি মুরগির দর':'আজকের রেডি মুরগির দর'} · ${longDay(d)}</h2>${old>=2?`<div class="testbar warn"><b>ছবিটি ${bn(old)} দিন আগের</b></div>`:''}`
  +l.filter(i=>dhakaDay(i.createdAt)===d).map(i=>`<div class="card shot"><button data-act="openShot" data-id="${i.id}" aria-label="${title(i)} বড় করে দেখুন"><img class="rimg" crossorigin="anonymous" src="${esc(i.url)}" alt="${title(i)}"></button>${i.caption?`<b>${esc(i.caption)}</b>`:''}${pcBar(i.id)}</div>`).join('')}

// graph under the picture (owner, 1 Jan 2027): the last three days of one bird, from the numbers the admin types (HIST_KEYS in api/_readyHist.js)
const RGB=[['broilerL','ব্রয়লার বড়'],['broilerS','ব্রয়লার ছোট'],['color','কালার বার্ড'],['brown','ব্রাউন কক'],['layerR','লাল লেয়ার'],['layerW','সাদা লেয়ার'],['hybrid','হাইব্রিড সোনালী'],['classic','ক্লাসিক সোনালী'],['original','অরিজিনাল সোনালী'],['parent','ব্রয়লার প্যারেন্ট']];
let rgxBird='broilerL',rgLast='';
// [[day, price]], oldest first; nothing when there are fewer than two days or the newest is older than yesterday
const rgxDays=k=>{const h=(NET.quick.data||{}).h||{},now=dhakaDay(),l=Object.keys(h).filter(d=>h[d][k]&&d<=now&&d>=dayBefore(dayBefore(dayBefore(now)))).sort().slice(-3);return l.length>1&&l[l.length-1]>=dayBefore(now)?l.map(d=>[d,h[d][k]]):[]};
const rgxName=d=>{const n=Math.round((Date.parse(dhakaDay())-Date.parse(d))/864e5);return ['আজ','গতকাল','পরশু'][n]||bn(n)+' দিন আগে'};
function rgGraph(){const bs=RGB.filter(b=>rgxDays(b[0]).length);if(!bs.length)return '';
 if(!bs.some(b=>b[0]===rgxBird))rgxBird=bs[0][0];
 const l=rgxDays(rgxBird),v=l.map(x=>x[1]),lo=Math.min(...v),hi=Math.max(...v),span=Math.max(hi-lo,8),mid=(hi+lo)/2;
 const X=i=>52+i*216/(l.length-1),Y=n=>84-(n-mid)/span*62,col=d=>d>0?'#15803d':d<0?'#c0271d':'#5b6b60',n=l.length-1;
 const word=(a,b)=>{const d=Math.round((v[b]-v[a])*100)/100,to=rgxName(l[b][0]);return `<p style="color:${col(d)}">${d?`${rgxName(l[a][0])==='পরশু'?'পরশুর':rgxName(l[a][0])==='গতকাল'?'গতকালের':rgxName(l[a][0])+'র'} চেয়ে ${to} <b>${fmt(Math.abs(d))} টাকা ${d>0?'বেশি':'কম'}</b>`:`${rgxName(l[a][0])} আর ${to} <b>একই দর</b>`}</p>`};
 return `<h2>বাজার কেমন যাচ্ছে</h2><div class="card rgcard"><div class="chips scroll" role="group" aria-label="কোন মুরগি">${bs.map(b=>`<button class="small ${b[0]===rgxBird?'on':''}" data-act="rgPick" data-id="${b[0]}" aria-pressed="${b[0]===rgxBird}">${b[1]}</button>`).join('')}</div>
<svg viewBox="0 0 320 172" role="img" aria-label="${l.map(x=>`${rgxName(x[0])} ${fmt(x[1])} টাকা`).join(', ')}">${l.map((x,i)=>`<path d="M${X(i)} 34V126" stroke="#e6ece7" stroke-dasharray="3 4"/>`).join('')}${l.slice(1).map((x,i)=>`<path d="M${X(i)} ${Y(v[i])}L${X(i+1)} ${Y(v[i+1])}" stroke="${col(v[i+1]-v[i])}" stroke-width="3.5" stroke-linecap="round"/>`).join('')}${l.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x[1])}" r="${i===n?7:5.5}" fill="${i?col(v[i]-v[i-1]):'#5b6b60'}" stroke="#fff" stroke-width="2"/><text x="${X(i)}" y="${Y(x[1])-13}" text-anchor="middle" font-size="${i===n?19:16}" font-weight="700" fill="#14231a" stroke="#fff" stroke-width="5" stroke-linejoin="round" paint-order="stroke">৳${fmt(x[1])}</text><text x="${X(i)}" y="146" text-anchor="middle" font-size="14" font-weight="700" fill="#14231a">${rgxName(x[0])}</text><text x="${X(i)}" y="164" text-anchor="middle" font-size="12" fill="#5b6b60">${shortDay(x[0])}</text>`).join('')}</svg>
<div class="rgsum">${word(n-1,n)}${n>1?word(0,n):''}</div></div>`}
// repainted only when something changed, so the row of birds keeps its scroll position
function rgPaint(){const el=$('#rgGraph'),h=rgGraph();if(!el||(el.firstChild&&h===rgLast))return;const x=(el.querySelector('.chips')||{}).scrollLeft||0;el.innerHTML=rgLast=h;if(x)el.querySelector('.chips').scrollLeft=x}
A.rgPick=e=>{rgxBird=e.dataset.id;rgPaint()};

// ---------- তারিখ: today's list is the live one, an earlier day comes from the website's day archive ----------
let docDay='', readyDay=''; // '' = today
const docArch={}, readyArch={};
const dayBefore=d=>new Date(Date.parse(d)-864e5).toISOString().slice(0,10);
const dayCard=t=>{const doc=t==='doc',now=dhakaDay(),d=(doc?docDay:readyDay)||now;return `<div class="card"><label for="${doc?'docday':'readyday'}" style="margin:0">কোন তারিখের ${doc?'বাচ্চার':'রেডি মুরগি ও ডিমের'} দর দেখবেন?</label><input id="${doc?'docday':'readyday'}" type="date" value="${d}" max="${now}" data-change="${doc?'docday':'readyday'}"><div class="grid3" style="margin-top:10px">${[[now,'আজ'],[dayBefore(now),'গতকাল'],[dayBefore(dayBefore(now)),'পরশু']].map(x=>`<button class="small ${d===x[0]?'on':''}" data-act="${doc?'setDocDay':'setReadyDay'}" data-id="${x[0]}">${x[1]}</button>`).join('')}</div></div>`};
async function loadDay(store,d,query,clean){store[d]={state:'loading'};
 try{const j=await getJSON('/api/rate-days?date='+d+query);if(!Array.isArray(j.rates))throw 0;store[d]={state:'ok',date:day(j.date),rates:clean(j.rates)}}catch(e){store[d]={state:'fail'}}
 redraw()}
const dropFailed=()=>{for(const s of [docArch,readyArch])for(const k in s)if(s[k].state==='fail')delete s[k]};
function pickDay(kind,v){const now=dhakaDay(),d=isDate(v)&&v<now?v:'';if(kind==='doc')docDay=d;else readyDay=d;dropFailed();shown=PAGE;const y=scrollY;render();scrollTo(0,y)}
// dates with the month's name: easier to read than 28/11
const MONTHS=['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'];
const SHORT_MONTHS=['জানু','ফেব্রু','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টে','অক্টো','নভে','ডিসে'];
const shortDay=d=>`${bn(Number(d.slice(8,10)))} ${SHORT_MONTHS[Number(d.slice(5,7))-1]}`;
const longDay=d=>`${bn(Number(d.slice(8,10)))} ${MONTHS[Number(d.slice(5,7))-1]} ${bn(d.slice(0,4))}`;
// which day's list the screen shows, when the phone last got it from the server, and a way to ask again
const fetchedText=()=>{const t=NET.site.got;if(!t)return '';const d=dhakaDay(t),h=new Date(t+6*36e5),m=h.getUTCHours()*60+h.getUTCMinutes();
 return `শেষবার সার্ভার থেকে আনা: ${d===dhakaDay()?'':shortDay(d)+', '}${bn((Math.floor(m/60)%12)||12)}:${bn(String(m%60).padStart(2,'0'))} ${m<720?'AM':'PM'}`};
// owner, 5 Dec 2026: no list-date / auto-update / "এখনই আনুন" card on the rate screens (the list refreshes by itself; the section title keeps the date)
const SHOW_LIST_CARD=false;
function listCard(date){if(!date||!SHOW_LIST_CARD)return '';const now=date===dhakaDay();
 return `<div class="card listinfo ${now?'':'old'}"><div><b>📅 তালিকার তারিখ: ${longDay(date)}${now?' (আজকের)':''}</b>${now?'':`<span>আজকের (${shortDay(dhakaDay())}) তালিকা অ্যাপে এখনো আসেনি।</span>`}<small>🔄 অটো আপডেট চালু: নিজে নিজে নতুন দর আনে</small><small class="fetched">${fetchedText()}</small></div>${now?'':'<button class="small" data-act="ratesAgain">🔄 এখনই আনুন</button>'}</div>`}
const isOld=d=>!!d&&Math.round((Date.parse(dhakaDay())-Date.parse(d))/864e5)>=2;
const statBox=(label,value,sub='')=>`<div class="card stat"><small>${label}</small><b>${value}</b>${sub?`<small>${sub}</small>`:''}</div>`;
const money=v=>pos(v)?'৳'+fmt(Number(v)):'—';
const mean=(l,k,two)=>{const v=l.map(r=>pos(r[k])).filter(Boolean);if(!v.length)return 0;const m=v.reduce((a,b)=>a+b,0)/v.length;return two?Math.round(m*100)/100:Math.round(m)};
const userTag='<em class="utag">👤 ইউজারের দেওয়া</em>';
const viewBar=(list,cur,act)=>`<div class="laybar" role="group" aria-label="দেখার ধরন"><span>দেখার ধরন</span>${list.map(l=>`<button class="small ${cur===l[0]?'on':''}" data-act="${act}" data-id="${l[0]}" aria-pressed="${cur===l[0]}">${l[1]}</button>`).join('')}</div>`;
const pref=(k,list)=>{try{const v=localStorage.getItem(k);if(list.some(l=>l[0]===v))return v}catch(e){}return list[0][0]};
const setPref=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const PAGE=20;let shown=PAGE,askedDirect=0;

// ---------- বাচ্চার দর ----------
const DOC_VIEWS=[['box','রেট বক্স'],['table','৩ দিনের তালিকা']];
const CATS=[['all','সব বাচ্চা'],['broiler','ব্রয়লার'],['sonali','সোনালী ও কালার'],['layer_brown','লেয়ার বাদামী'],['layer_white','লেয়ার সাদা'],['cockerel','ককরেল / ফাউমি'],['fav','⭐ পছন্দের']];
const CATNAME={broiler:'ব্রয়লার',sonali:'সোনালী',layer_brown:'লেয়ার বাদামী',layer_white:'লেয়ার সাদা',cockerel:'ককরেল'};
let docView=pref('fn_app_doc_view',DOC_VIEWS), docZone='';
const docF={cat:'all',q:'',sort:''};
try{const z=localStorage.getItem('fn_app_doc_zone')||'';if(ZONES.some(x=>x.id===z))docZone=z}catch(e){}
const zoneRate=r=>pos(SITE.rateForRegion(r,docZone||'all'));
// favourites are kept under the same key as the website
const favs=()=>{try{const v=JSON.parse(localStorage.getItem('fn_favs'));return Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,100):[]}catch(e){return []}};
const favKey=r=>r.company+'|'+(r.breed||'');
// today's list: the admin's sheet of the report date, with newer visitor rates laid over it (the website's own rule)
const liveNow=()=>NET.live.data?.date===dhakaDay()?NET.live.data:null; // yesterday's saved copy is never used
function liveNote(){if(NET.live.state!=='fail')return '';
 return `<div class="testbar warn"><b>ইউজারদের দেওয়া নতুন রেট আনা যায়নি।</b> ${liveNow()?'আজ আগে আনা ইউজার রেট দেখানো হচ্ছে, তাই কিছু দাম সাইটের সাথে আলাদা হতে পারে।':'এখন অ্যাডমিনের তালিকার দাম দেখানো হচ্ছে, তাই কিছু দাম সাইটের সাথে আলাদা হতে পারে।'} <button class="small" data-act="retry" data-key="live">আবার আনুন</button></div>`}
function liveDoc(){const s=NET.site.data;return s?SITE.applyUserDocRates(s.docRates,liveNow()?.doc,s.updatedAt).map(SITE.bnRate):[]}
function liveReady(){const s=NET.site.data;
 // the sheet is hidden: only what people sent today counts (also for the "today's average" hints in ads and in the sell-today sum)
 if(s&&!SHOW_READY_SHEET){const l=SITE.applyUserReadyRates(s.ready,liveNow()?.ready,s.updatedAt,true).filter(r=>r.userFields).map(r=>({id:r.id,regionBn:r.regionBn,regionEn:r.regionEn,by:r.by,userFields:r.userFields,...Object.fromEntries(Object.keys(r.userFields).map(k=>[k,r[k]]))}));return l.length>=3?l:[]} // fewer than 3 mokams is not an average
 return s?SITE.applyUserReadyRates(s.ready,liveNow()?.ready,s.updatedAt,!!s.readyDate&&s.readyDate<dhakaDay()):[]}
const docData=(q,live)=>{if(live&&q>=live)return {state:'ok',date:live,rates:liveDoc()};if(!docArch[q])loadDay(docArch,q,'',a=>docClean(a).map(SITE.bnRate));return docArch[q]};
// the chosen day and the two saved days before it, newest first
function docDays(asked,live){const cols=[];let q=asked;
 while(cols.length<3){const a=docData(q,live);if(a.state!=='ok')return {cols,state:a.state};if(!a.date||!a.rates.length||cols.some(c=>c.date===a.date))break;cols.push(a);q=dayBefore(a.date)}
 return {cols,state:'ok'}}
// every company in the chosen day's list, with its rate on the two days before
function docRows(cols){const key=favKey,older=cols.slice(1).map(c=>new Map(c.rates.map(r=>[key(r),r])));
 return (cols[0]?.rates||[]).map(r=>({r,v:zoneRate(r),past:older.map((m,i)=>{const x=m.get(key(r));return {date:cols[i+1].date,v:x?zoneRate(x):0}})})).filter(x=>x.v)}
function docFiltered(rows){const q=docF.q.trim().toLowerCase(),f=favs();
 const l=rows.filter(({r})=>(docF.cat==='all'||(docF.cat==='fav'?f.includes(favKey(r)):r.category===docF.cat))&&(!q||`${r.company} ${r.companyEn} ${r.breed} ${CATNAME[r.category]||''}`.toLowerCase().includes(q)));
 if(docF.sort==='low')l.sort((a,b)=>a.v-b.v);if(docF.sort==='high')l.sort((a,b)=>b.v-a.v);if(docF.sort==='name')l.sort((a,b)=>a.r.company.localeCompare(b.r.company,'bn'));return l}
function lowest(rows){const g={},out=new Set();for(const x of rows){const k=String(x.r.category).startsWith('layer')?'layer':x.r.category;(g[k]=g[k]||[]).push(x)}
 for(const l of Object.values(g)){const v=l.map(x=>x.v),min=Math.min(...v);if(l.length>=3&&min!==Math.max(...v))l.filter(x=>x.v===min).forEach(x=>out.add(x.r))}return out}
function docBox(x,low,date,isLive,fav){const r=x.r,grade=SITE.normalizeGrade(r.grade),byUser=docZone?!!r.userZones?.[docZone]:!!r.userAll,z=ZONES.find(z=>z.id===docZone);
 const diff=!docZone&&pos(r.yesterdayRate)?x.v-r.yesterdayRate:null;
 const grades=SITE.hasGradeRates(r)?SITE.MASTER_GRADES.map(g=>{const v=SITE.gradeRateFor(r,g,docZone||'all');return `<span>${g} <b>${money(v)}</b></span>`}).join(''):'';
 const on=fav.includes(favKey(r));
 return `<article class="card rbox"><div class="rtop"><em class="cat ${esc(r.category)}">${CATNAME[r.category]||'অন্যান্য'}</em><button class="star ${on?'on':''}" data-act="fav" data-key="${esc(favKey(r))}" aria-pressed="${on}" aria-label="পছন্দের তালিকা">${on?'★':'☆'}</button></div>
<b class="rname">${esc(r.company)}</b><small>${esc(r.breed)}</small>
<div class="rprice">${money(x.v)}<small>/পিস</small></div>
<small class="bdate">📅 ${shortDay(date)}${date===dhakaDay()?' (আজকের)':' তারিখের দর'}</small>
${byUser?userTag:isLive&&isOld(date)?'<em class="otag">পুরনো রেট</em>':''}
${diff===null?'':diff===0?'<small>গতকালের মতোই</small>':`<small class="${diff>0?'late':'down'}">গতকালের চেয়ে ৳${fmt(Math.abs(diff))} ${diff>0?'বেশি':'কম'}</small>`}
${low.has(r)?'<em class="lowtag">সবচেয়ে কম দাম</em>':''}
${grades?`<div class="grades">${grades}</div>`:grade!=='none'?`<em class="gbadge g${grade}">★ গ্রেড-${{A:'এ',B:'বি',C:'সি'}[grade]}</em>`:''}
${x.past.some(p=>p.v)?`<small class="pasthead">আগের দর</small><div class="past">${x.past.map(p=>`<span><small>${shortDay(p.date)}</small><b>${money(p.v)}</b></span>`).join('')}</div>`:''}
${r.notes?`<small class="rnote">${esc(r.notes)}</small>`:''}${z?`<small>📍 ${z.bn}</small>`:''}</article>`}
function docTable(cols,list){const keys=new Set(list.map(x=>favKey(x.r))),order=list.map(x=>x.r),rows=order.map(r=>({r,c:cols.map(c=>{const m=c.rates.find(y=>favKey(y)===favKey(r));return m?zoneRate(m):0})}));
 if(!keys.size)return '';
 const cell=(row,i)=>{const v=row.c[i];if(!v)return '<td>—</td>';const prev=row.c[i+1],d=prev?v-prev:0;return `<td><b>৳${fmt(v)}</b>${d?`<small class="${d>0?'late':'down'}">${d>0?'▲':'▼'}${fmt(Math.abs(d))}</small>`:''}</td>`};
 return `<div class="card dtable"><table><thead><tr><th scope="col">কোম্পানি</th>${cols.map(c=>`<th scope="col">${shortDay(c.date)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${esc(row.r.company)}<small>${esc(row.r.breed)}</small></th>${cols.map((c,i)=>cell(row,i)).join('')}</tr>`).join('')}</tbody></table></div>`}
const dayFail='<button class="rtdot" data-act="dayRetry" aria-label="আবার আনুন">↻ আবার আনুন</button>';
let docCur=null; // what the list under the filters is drawn from
function docListHtml(){if(!docCur)return '';const {cols,rows,isLive}=docCur,l=docFiltered(rows);
 if(!l.length)return `<div class="card">${docF.cat==='fav'&&!favs().length?'বক্সের ☆ চাপলে কোম্পানিটি পছন্দের তালিকায় আসবে।':'কোনো বাচ্চার দর পাওয়া যায়নি।'}</div>`;
 const part=l.slice(0,shown),more=l.length-part.length,low=lowest(rows),fav=favs();
 return (docView==='table'?docTable(cols,part):`<div class="rboxes">${part.map(x=>docBox(x,low,cols[0].date,isLive,fav)).join('')}</div>`)+(more>0?`<button class="btn line" data-act="moreRates">আরও দেখুন (${bn(more)}টি বাকি)</button>`:'')}
// ---- the simple chick tab (owner, 26 Dec 2026: "too hard for farmers"): one search box, four big buttons, one card per kind; false = the old full screen ----
const SHOW_DOC_FULL=false;
const DS_GROUPS=[['broiler','ব্রয়লার','ব্রয়লার বয়লার broiler boiler'],['sonali','সোনালী ও কালার','সোনালী শোনালি sonali কালার color colour'],['layer','লেয়ার','লেয়ার layer'],['cockerel','কক ও ফাউমি','কক ককরেল ফাউমি cock kok cockerel fayoumi']];
const dsGroup=r=>String(r.category).startsWith('layer')?'layer':r.category==='cockerel'?'cockerel':r.category==='sonali'?'sonali':'broiler';
const DS={q:'',cat:'all',next:''}; // next: the kind another screen asked for (search on the ready tab)
const dsChips=()=>[['all','সব'],['broiler','ব্রয়লার'],['sonali','সোনালী'],['layer','লেয়ার']].map(c=>`<button class="small ${DS.cat===c[0]?'on':''}" data-act="dsCat" data-id="${c[0]}" aria-pressed="${DS.cat===c[0]}">${c[1]}</button>`).join('');
function dsTop(){if((document.activeElement||{}).id!=='dsq')DS.q='';DS.cat=DS.next||'all';DS.next='';return srchBox('dsq',DS.q,'কোম্পানি বা জাত খুঁজুন')+`<select id="dsZone" class="dszone" data-change="docZone" aria-label="জেলা"><option value="">📍 সারা দেশ</option>${ZONES.map(z=>`<option value="${z.id}" ${z.id===docZone?'selected':''}>📍 ${z.bn}</option>`).join('')}</select><div class="dscats" id="dsCats">${dsChips()}</div>`}
function dsList(){const s=NET.site.data,date=s?.reportDate||'';if(!s)return status('site','কোম্পানির দর');
 const raw=SITE.applyUserDocRates(s.docRates,liveNow()?.doc,s.updatedAt),skip=new Set([...RG_SKIP,...rgWords(BIRD_KW.doc+' বাচ্চার কোম্পানি chicks')]),q=rgWords(DS.q).filter(w=>!skip.has(w));
 const all=raw.map(x=>{const b=SITE.bnRate(x),g=dsGroup(x);return {r:b,g,v:pos(SITE.rateForRegion(x,docZone||'all')),h:rgWords([x.company,x.companyEn,x.breed,b.company,b.breed,DS_GROUPS.find(y=>y[0]===g)[2]].join(' '))}}).filter(x=>x.v);
 if(!all.length)return status('site','কোম্পানির দর')+empty('chick','এখন কোনো বাচ্চার দর নেই');
 const l=all.filter(x=>(DS.cat==='all'||x.g===DS.cat)&&q.every(w=>x.h.some(y=>rgHit(w,y)))).sort((a,b)=>a.v-b.v),old=Math.round((Date.parse(dhakaDay())-Date.parse(date))/864e5),MAX=DS.cat==='all'&&!q.length?5:200;
 const today=date<dhakaDay()&&NET.chick.data?.d===dhakaDay()&&!q.length&&DS.cat==='all'?homeStrip():'';
 const z=ZONES.find(y=>y.id===docZone);
 // the price of the chosen district and the grades: A / M / B+ prices when the list has them, else the grade badge. Yesterday's price exists for the whole country only.
 const row=x=>{const by=z?!!x.r.userZones?.[z.id]:!!x.r.userAll,own=!z||by||pos(x.r.zoneRates?.[z.id])||pos(x.r.divisionRates?.[z.division]),gr=SITE.normalizeGrade(x.r.grade),gs=SITE.hasGradeRates(x.r)?SITE.MASTER_GRADES.map(g=>[g,pos(SITE.gradeRateFor(x.r,g,docZone||'all'))]).filter(y=>y[1]):[];
  const d=!z&&pos(x.r.yesterdayRate)&&!x.r.userAll?Math.round((x.v-x.r.yesterdayRate)*100)/100:0;return `<div class="rgvrow"><div><b>${esc(x.r.company)}</b><small>${esc(x.r.breed)}</small>${by?'<small>👤 ইউজারের দেওয়া, আজকের</small>':own?'':'<small>সারা দেশের দর</small>'}${gs.length?`<span class="dsgs">${gs.map(y=>`<span>গ্রেড ${y[0]} <b>৳${fmt(y[1])}</b></span>`).join('')}</span>`:gr!=='none'?`<span class="dsgs"><span class="g${gr}">গ্রেড ${gr}</span></span>`:''}</div><strong>৳${fmt(x.v)}<em>/পিস</em>${d?`<small class="dsd ${d>0?'late':'down'}">${d>0?'▲':'▼'} ${fmt(Math.abs(d))}</small>`:''}</strong></div>`};
 const box=([k,name])=>{const g=l.filter(x=>x.g===k);if(!g.length)return '';const lo=g[0].v,hi=g[g.length-1].v;
  return `<div class="card rgvbox"><div class="rgvhd"><b>${name}</b><span>৳${fmt(lo)}${hi>lo?'–'+fmt(hi):''} · ${bn(g.length)}টি</span></div>${g.slice(0,MAX).map(row).join('')}${g.length>MAX?`<button class="dsmore" data-act="dsCat" data-id="${k}">আরও ${bn(g.length-MAX)}টি দেখুন ›</button>`:''}</div>`};
 return today+`<h2 class="rgvt">${z?z.bn:'কোম্পানির দর'} · ${longDay(date).replace(/ \S+$/,'')}${old>0?`<span class="dsold">${old===1?'গতকালের':bn(old)+' দিন আগের'}</span>`:'<span>আজকের</span>'}</h2>`+(l.length?DS_GROUPS.map(box).join(''):'<div class="card rgnone"><p>এই নামে কোনো বাচ্চার দর পাওয়া যায়নি।</p></div>')}
function docView_(){const site=NET.site.data;docCur=null;
 // wait for today's list first: it decides which days come from the archive
 if(!site&&NET.site.state!=='fail')return status('site','কোম্পানির দর');
 const live=site?.reportDate||'',asked=docDay||live||dhakaDay(),{cols,state}=docDays(asked,live);
 const wait=state==='loading'?'':state==='fail'?dayFail:'';
 if(!cols.length)return status('site','কোম্পানির দর')+(wait||empty('chick','এই তারিখে বা এর আগে সাইটে কোনো বাচ্চার দর জমা নেই'));
 const first=cols[0].date,isLive=first===live,rows=docRows(cols);docCur={cols,rows,isLive};
 const gap=docDay?(first!==docDay?`<div class="testbar warn"><b>${dt(docDay)} তারিখের দর জমা নেই।</b> তার আগের সর্বশেষ, ${dt(first)} তারিখ থেকে দেখানো হচ্ছে।</div>`:''):listCard(first);
 const stats=[['ব্রয়লার বাচ্চা',r=>r.category==='broiler'],['সোনালী ও কালার',r=>r.category==='sonali'],['লেয়ার বাচ্চা',r=>String(r.category).startsWith('layer')]].map(([label,is])=>{const v=rows.filter(x=>is(x.r)).map(x=>x.v);return statBox(label,v.length?money(Math.round(v.reduce((a,b)=>a+b,0)/v.length)):'—',v.length?`${money(Math.min(...v))} – ${money(Math.max(...v))}`:'')}).join('')+statBox('কোম্পানি ও জাত',bn(rows.length)+'টি',shortDay(first)+' তারিখ');
 return status('site','কোম্পানির দর')+(isLive?liveNote():'')+gap+`<div class="grid2 statgrid">${stats}</div>${viewBar(DOC_VIEWS,docView,'docViewSet')}
<div class="chips scroll">${CATS.map(c=>`<button class="small ${docF.cat===c[0]?'on':''}" data-act="docCat" data-id="${c[0]}" aria-pressed="${docF.cat===c[0]}">${c[1]}</button>`).join('')}</div>
<div class="card"><input id="dq" data-input="dq" value="${esc(docF.q)}" placeholder="কোম্পানি বা জাত খুঁজুন" aria-label="কোম্পানি খুঁজুন" style="margin:0"><div class="grid2"><select id="dzone" data-change="docZone" aria-label="জোন"><option value="">সারা দেশ</option>${ZONES.map(z=>`<option value="${z.id}" ${z.id===docZone?'selected':''}>${z.bn}</option>`).join('')}</select><select data-change="dsort" aria-label="সাজানো">${[['','সাধারণ ক্রম'],['low','দাম: কম থেকে বেশি'],['high','দাম: বেশি থেকে কম'],['name','কোম্পানির নাম']].map(o=>`<option value="${o[0]}" ${o[0]===docF.sort?'selected':''}>${o[1]}</option>`).join('')}</select></div></div>
<div id="rlist" class="stack">${docListHtml()}</div>`+wait}

// ---------- রেডি মুরগি ও ডিম: zone boxes, hub boxes and one-item list, as on the website ----------
const READY_VIEWS=[['zones','জোন বক্স'],['hubs','মোকাম বক্স'],['list','তালিকা']];
let readyView=pref('fn_app_ready_view',READY_VIEWS), readyQ='', readyItem='broilerGrill';
const RITEMS=[['broilerGrill','ব্রয়লার (গ্রিল)'],['broilerMedium','ব্রয়লার (মিডিয়াম)'],['broilerBig','ব্রয়লার (বড়)'],['sonali','সোনালী'],['sonaliSuper','সোনালী সুপার'],['colorBird','কালার বার্ড'],['eggBrown','লাল ডিম'],['eggWhite','সাদা ডিম'],['psCull','পিএস কাল']];
const ZCOLS=[['broilerGrill','গ্রিল'],['sonali','সোনালী'],['colorBird','কালার'],['eggBrown','লাল ডিম']];
const groupOf=r=>{const name=r.regionEn.replace(/\(.*\)/,'').trim(),id=SITE.zoneIdFromName(name);return id?SITE.ZONE_BY_ID[id].group:/natore/i.test(name)?'north':'other'};
const hubName=r=>esc(SITE.bnText(r.regionBn)||r.regionEn);
// under a mokam's name: the approved giver who sent today's rate
const hubBy=r=>r.userFields&&r.by?`<small class="hubby">✔ ${esc(txt(r.by,40).split(' ').slice(0,2).join(' '))}</small>`:'';
// a list of an earlier day: only the CELLS that got a rate today are green (a giver may send one item, the rest of the row is still old)
const rv=(r,k)=>{const u=r.userFields?.[k],v=`${money(r[k])}${u&&!r.by?'<i class="ustar" title="ইউজারের দেওয়া">👤</i>':''}`;return u&&(NET.site.data?.readyDate||'')<dhakaDay()?`<span class="tdv">${v}</span>`:v};
// the chosen day's mokam rates: {state, date, rates}
function readyData(){const site=NET.site.data,live=site?.readyDate||'';
 if(!site)return NET.site.state==='fail'&&!readyDay?{state:'nosite'}:readyDay?archived(readyDay):{state:'nosite'};
 if(!readyDay||(live&&readyDay>=live))return {state:'ok',date:live,rates:liveReady(),live:true};
 return archived(readyDay)}
const archived=d=>{if(!readyArch[d])loadDay(readyArch,d,'&kind=ready',readyClean);return readyArch[d]};
const readyFiltered=l=>{const q=readyQ.trim().toLowerCase();return q?l.filter(r=>`${r.regionBn} ${r.regionEn}`.toLowerCase().includes(q)):l};
function zoneBoxes(l){return [...SITE.ZONE_GROUPS,{id:'other',bn:'অন্যান্য'}].map(g=>{const items=l.filter(r=>groupOf(r)===g.id);if(!items.length)return '';
 return `<section class="card zbox"><div class="zhead z-${g.id}"><div><h2>${g.bn}</h2><em>${bn(items.length)}টি মোকাম</em></div><div class="zavg">${ZCOLS.map(c=>`<span><small>${c[1]}</small><b>${money(mean(items,c[0],c[0]==='eggBrown'))}</b></span>`).join('')}</div><p>জোনের গড় রেট</p></div>
<table class="ztable"><thead><tr><th scope="col">মোকাম</th>${ZCOLS.map(c=>`<th scope="col">${c[1]}</th>`).join('')}</tr></thead><tbody>${items.map(r=>`<tr><th scope="row">${hubName(r)}${hubBy(r)}</th>${ZCOLS.map(c=>`<td>${rv(r,c[0])}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`}).join('')}
function hubBoxes(l){const cell=(t,main,sub)=>`<div><small>${t}</small><b>${main}</b><small>${sub}</small></div>`;
 return l.map(r=>`<article class="card hub"><b>📍 ${hubName(r)}</b>${hubBy(r)}${r.userFields&&!r.by?userTag:''}<div class="grid2">${cell('ব্রয়লার (কেজি)',rv(r,'broilerGrill')+' <small>গ্রিল</small>',`মিডিয়াম ${rv(r,'broilerMedium')} · বড় ${rv(r,'broilerBig')}`)}${cell('সোনালী (কেজি)',rv(r,'sonali'),'সুপার '+rv(r,'sonaliSuper'))}${cell('ডিম (পিস)','লাল '+rv(r,'eggBrown'),'সাদা '+rv(r,'eggWhite'))}${cell('কালার (কেজি)',rv(r,'colorBird'),'পিএস কাল '+rv(r,'psCull'))}</div></article>`).join('')}
let readyCur=null;
function readyListHtml(){if(!readyCur)return '';const l=readyFiltered(readyCur);
 if(!l.length)return '<div class="card">এই নামে কোনো মোকাম পাওয়া যায়নি।</div>';
 if(readyView==='zones')return zoneBoxes(l);
 if(readyView==='hubs'){const part=l.slice(0,shown),more=l.length-part.length;return hubBoxes(part)+(more>0?`<button class="btn line" data-act="moreRates">আরও দেখুন (${bn(more)}টি বাকি)</button>`:'')}
 return `<div class="card"><label for="ritem" style="margin:0">কোনটির দর?</label><select id="ritem" data-change="ritem">${RITEMS.map(i=>`<option value="${i[0]}" ${i[0]===readyItem?'selected':''}>${i[1]}</option>`).join('')}</select>${l.map(r=>`<div class="row"><span>${hubName(r)}${hubBy(r)}</span><b>${rv(r,readyItem)}</b></div>`).join('')}<p class="mut">${isEgg(readyItem)?'প্রতি পিস':'প্রতি কেজি'}</p></div>`}
function readySummary(l){return `<div class="grid2 statgrid">${statBox('ব্রয়লার (গ্রিল) /কেজি',money(mean(l,'broilerGrill')),`বড় ${money(mean(l,'broilerBig'))}`)}${statBox('সোনালী /কেজি',money(mean(l,'sonali')),'সুপার '+money(mean(l,'sonaliSuper')))}${statBox('কালার বার্ড /কেজি',money(mean(l,'colorBird')))}${statBox('লাল ডিম /পিস',money(mean(l,'eggBrown',true)),'১০০টি '+money(Math.round(mean(l,'eggBrown',true)*100)))}${statBox('সাদা ডিম /পিস',money(mean(l,'eggWhite',true)),'১০০টি '+money(Math.round(mean(l,'eggWhite',true)*100)))}${statBox('পিএস কাল /কেজি',money(mean(l,'psCull')))}</div>`}
function readyView_(){readyCur=null;const d=readyData();
 if(d.state==='nosite')return status('site','মোকামের দর');
 if(d.state==='loading')return '<p class="mut">ওই দিনের দর আনা হচ্ছে…</p>';
 if(d.state==='fail')return dayFail;
 const first=d.live?'':d.date;
 if(!d.rates.length||(!d.live&&!first))return (d.live?status('site','মোকামের দর'):'')+'<div class="card">এই তারিখে বা এর আগে সাইটে কোনো রেডি রেট জমা নেই।</div>';
 readyCur=d.rates;
 const gap=!d.live&&d.date!==readyDay?`<div class="testbar warn"><b>${dt(readyDay)} তারিখের দর জমা নেই।</b> তার আগের সর্বশেষ, ${dt(d.date)} তারিখ দেখানো হচ্ছে।</div>`:d.live&&!readyDay?oldList(d.date):'';
 return (d.live?status('site','মোকামের দর')+liveNote():'')+gap+`<h2>মোকামের পাইকারি দর${d.date?' · '+longDay(d.date):''}</h2><p class="mut" style="margin:0">${bn(d.rates.length)}টি মোকাম · সারা দেশের গড়</p>${readySummary(d.rates)}${viewBar(READY_VIEWS,readyView,'readyViewSet')}<input id="rq" data-input="rq" value="${esc(readyQ)}" placeholder="মোকাম বা জেলা খুঁজুন" aria-label="মোকাম খুঁজুন" style="margin:0"><div id="rlist" class="stack">${readyListHtml()}</div>${d.rates.some(r=>r.userFields&&!r.by)?'<p class="mut">👤 = খামারি বা ভিজিটরের দেওয়া রেট।</p>':''}`}

// ---------- আজকের গড় দর (owner, 25 Dec 2026: the mokam list does not come every day) ----------
// First choice: the admin's five-box price of today. Without it, and only while the mokam list is not today's: the middle value of what farmers sent
// today in the whole country (3 or more per item, so one person cannot set it). Neither = nothing is shown.
function todayCard(egg){if(!egg&&readyDay)return '';const keys=DFIELDS.filter(k=>isEgg(k)===egg),q=NET.quick.data,now=dhakaDay();
 const box=(sub,rows)=>`<div class="card ckcard"><div class="lrow cardhead"><span><b>${egg?'আজকের ডিমের গড় দর':'আজকের রেডি মুরগির গড় দর'}</b><small>${sub}</small></span></div>${rows}</div>`;
 const row=(k,v,right)=>`<div class="ckrow">${img(FICON[k])}<b>${FIELD[k]}</b><span class="ckp">৳${fmt(v)}</span>${right}</div>`;
 if(q&&q.d===now){const l=keys.filter(k=>q.r[k]);if(l.length)return box(`সারা দেশ · ${longDay(now)} · ${egg?'প্রতি পিস':'প্রতি কেজি'}`,l.map(k=>{const o=q.p[k],d=o?Math.round((q.r[k]-o)*100)/100:0;return row(k,q.r[k],d?`<small class="${d>0?'up':'dn'}">${d>0?'▲':'▼'} ${fmt(Math.abs(d))}</small>`:'<small></small>')}).join(''))}
 if(SHOW_READY_SHEET&&(NET.site.data?.readyDate||'')>=now)return '';
 if(!SHOW_READY_SHEET&&!egg)return ''; // the ready tab lists the people themselves
 const s=summary(Object.values(todaysReports()).flat()),l=keys.filter(k=>s[k]&&s[k].n>=3);
 return l.length?box(`খামারিদের দেওয়া · ${longDay(now)} · ${egg?'প্রতি পিস':'প্রতি কেজি'}`,l.map(k=>row(k,Math.round(s[k].v*100)/100,`<small>${bn(s[k].n)}টি দর</small>`)).join('')):''}
// the mokam list of an earlier day must not be read as today's
function oldList(date){if(!date||date>=dhakaDay())return '';const n=Math.round((Date.parse(dhakaDay())-Date.parse(date))/864e5);
 return `<div class="testbar warn"><b>নিচের মোকামের দর ${n===1?'গতকালের':bn(n)+' দিন আগের'}${liveReady().some(r=>r.userFields)?', শুধু সবুজ ঘরগুলো আজকের':''}</b> (${longDay(date)})</div>`}

// ---------- ৭ দিনের ট্রেন্ড (ready market daily averages) ----------
let trendItem='broilerMedium', trendOpen=false;
function trendDays(){const t=NET.trend.data;if(!t)return null;const out={...t},site=NET.site.data;
 // today is archived only once it is over, so today's point comes from the live rates
 if(site?.readyDate&&!out[site.readyDate]){const o={},l=liveReady();for(const [k] of RITEMS){const v=l.map(r=>pos(r[k])).filter(Boolean);if(v.length)o[k]=v.reduce((a,b)=>a+b,0)/v.length}if(Object.keys(o).length)out[site.readyDate]=o}
 return out}
function lineSvg(points){const W=320,H=130,L=40,R=8,T=10,B=22,v=points.map(p=>p.v),lo=Math.min(...v),hi=Math.max(...v),pad=Math.max((hi-lo)*.2,hi>50?1:.1),y0=lo-pad,y1=hi+pad;
 const X=i=>L+i*(W-L-R-8)/Math.max(1,points.length-1)+4,Y=n=>T+(H-T-B)*(1-(n-y0)/(y1-y0)),f=n=>fmt(hi>50?Math.round(n):Math.round(n*10)/10);
 return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="দামের গ্রাফ">${[hi,lo].filter((n,i,a)=>a.indexOf(n)===i).map(n=>`<line class="grid" x1="${L}" x2="${W-R}" y1="${Y(n)}" y2="${Y(n)}"/><text x="${L-4}" y="${Y(n)+4}" text-anchor="end">${f(n)}</text>`).join('')}<path class="line" d="${points.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p.v).toFixed(1)).join('')}"/>${points.map((p,i)=>`<circle class="dot" cx="${X(i)}" cy="${Y(p.v)}" r="3.5"/>`).join('')}<text x="${L}" y="${H-6}">${shortDay(points[0].d)}</text><text x="${W-R}" y="${H-6}" text-anchor="end">${shortDay(points[points.length-1].d)}</text></svg>`}
function trendView(){if(readyDay)return '';const days=trendDays();
 if(!days)return status('trend','দামের ট্রেন্ড');
 const dates=Object.keys(days).sort().slice(-7);if(dates.length<2)return '';
 const rows=RITEMS.map(([k,label])=>{const a=pos(days[dates[0]][k]),b=pos(days[dates[dates.length-1]][k]);if(!a||!b)return '';const diff=b-a,same=Math.abs(diff)/a<.01,two=isEgg(k),r=n=>two?Math.round(n*100)/100:Math.round(n);
  return `<tr><th scope="row">${label}</th><td>৳${fmt(r(a))}</td><td><b>৳${fmt(r(b))}</b></td><td class="${same?'':diff>0?'down':'late'}">${same?'প্রায় একই':(diff>0?'▲':'▼')+fmt(r(Math.abs(diff)))}</td></tr>`}).join('');
 const points=dates.map(d=>({d,v:pos(days[d][trendItem])})).filter(p=>p.v);
 return `<details class="card trend" ${trendOpen?'open':''}><summary data-act="trendToggle">📈 ${bn(dates.length)} দিনের দামের ট্রেন্ড</summary><table class="ztable"><thead><tr><th scope="col">পণ্য</th><th scope="col">${shortDay(dates[0])}</th><th scope="col">${shortDay(dates[dates.length-1])}</th><th scope="col">বদল</th></tr></thead><tbody>${rows}</tbody></table><label for="titem">গ্রাফে কোনটি দেখবেন?</label><select id="titem" data-change="titem">${RITEMS.map(i=>`<option value="${i[0]}" ${i[0]===trendItem?'selected':''}>${i[1]}</option>`).join('')}</select>${points.length>1?lineSvg(points):'<p class="mut">গ্রাফের মতো যথেষ্ট তথ্য নেই।</p>'}<p class="mut">সব মোকামের গড় দর। এটা ভবিষ্যতের দামের পূর্বাভাস নয়।</p></details>`}

// ---------- ডিম ----------
function eggView(){const l=liveReady(),date=NET.site.data?.readyDate||'';
 if(!l.length)return status('site','মোকামের ডিমের দর');
 return status('site','মোকামের ডিমের দর')+liveNote()+oldList(date)+`<h2>মোকামের ডিমের দর${date?' · '+longDay(date):''}</h2><div class="grid2 statgrid">${statBox('লাল ডিম (গড়)',money(mean(l,'eggBrown',true)),'প্রতি পিস')}${statBox('সাদা ডিম (গড়)',money(mean(l,'eggWhite',true)),'প্রতি পিস')}</div><div class="card dtable"><table><thead><tr><th scope="col">মোকাম</th><th scope="col">লাল</th><th scope="col">সাদা</th></tr></thead><tbody>${l.map(r=>`<tr><th scope="row">${hubName(r)}${hubBy(r)}</th><td><b>${rv(r,'eggBrown')}</b></td><td><b>${rv(r,'eggWhite')}</b></td></tr>`).join('')}</tbody></table></div>`}

PART.rates=()=>{const t=tabOf(),d=myDistrict(),sum=summary(todaysReports()[d]);
 // a redraw while the farmer is typing in a search box only redraws the list under it
 const typing=document.activeElement;if(typing&&(typing.id==='dq'||typing.id==='rq')&&$('#rlist')){const html=t==='doc'?(docView_(),docListHtml()):(readyView_(),readyListHtml());return fill('#rlist',html)}
 const mine=keys=>`<h2>${d?esc(d)+' জেলায় খামারিদের দেওয়া দর':'আপনার জেলার দর'}</h2>${status('reports','জেলার দর')}${d?keys.map(k=>rateRow(k,sum[k])).join(''):''}<p class="mut">${repNote}</p>`;
 const distBlock=()=>{if(t==='doc')return '';const egg=t==='egg',keys=DFIELDS.filter(k=>isEgg(k)===egg);
  if(!d)return `<div class="card">উপরে আপনার জেলা বেছে নিন, ওই জেলায় আজ কে কত রেট দিয়েছেন দেখা যাবে।</div>`;
  const rows=[...(todaysReports()[d]||[])].sort((a,b)=>b.t-a.t).map(r=>({r,v:Object.fromEntries(keys.filter(k=>pos(r.f[k])).map(k=>[k,r.f[k]]))})).filter(x=>Object.keys(x.v).length);
  return `<h2>${esc(d)} জেলায় আজকের দর</h2>${rows.length?`<div class="card dgbox">${keys.filter(k=>sum[k]).map(k=>`<div class="dgs">${img(FICON[k])}<span><b>${FIELD[k]}</b><small>${per(k)} · ${bn(sum[k].n)} জনের গড় দর</small></span>${price(sum[k].v)}</div>`).join('')}<div class="dgh">কে কত দর দিয়েছেন</div>${rows.map(x=>`<div class="dgr">${av(x.r.n||'ভিজিটর','dgav',avKey({pid:x.r.i}))}<span class="dgb"><span class="dgn"><b>${x.r.n?esc(x.r.n):'একজন ভিজিটর'}${x.r.a?ADMB:''}</b><small>${whenAt(x.r.t)}</small></span><span class="pills">${pills(x.v)}</span></span></div>`).join('')}</div>`:(NET.reports.state==='ok'?'<div class="card">এই জেলায় আজ এখনো কেউ দর দেননি। প্রথম দরটি আপনি দিন।</div>':'')}`};

 if(t==='ready'&&!SHOW_READY_SHEET)return fill('#dyn','<div id="rgList" class="stack">'+rgList()+'</div>'+readyPicture()),rgPaint(),pcLoad();
 if(t==='doc'){const off=docOff(),w=$('#dsTop');if(w)w.style.display=off?'none':'';if(off)return fill('#dyn',DOCOFF()+listrow('chicks','chick','বাচ্চা বিক্রি','ডিলারদের পোস্ট দেখুন')+listrow('feed','feed','ফিডের দাম'));if(!NET.chick.data&&NET.chick.state==='loading')return fill('#dyn',status('site','কোম্পানির দর')||status('chick','বাচ্চার দর'))}
 if(t==='doc'&&!SHOW_DOC_FULL)return fill('#dyn','<div id="dsList" class="stack">'+dsList()+'</div><button class="btn gold" data-go="send" data-arg="chick">বাচ্চার রেট দিন</button>'+listrow('chicks','chick','বাচ্চা বিক্রি','ডিলারদের পোস্ট দেখুন')+listrow('urates','clip','ইউজারদের দেওয়া সব দর','আজকের বাচ্চার রেট',undefined,'doc')+listrow('feed','feed','ফিডের দাম'));
 const old=(t==='doc'&&docDay)||(t==='ready'&&readyDay);
 fill('#dyn',(t==='doc'?'':todayCard(t==='egg'))+distBlock()+(t==='egg'?(SHOW_READY_SHEET?eggView():'')
  :t==='ready'?pictures('ready')+readyView_()+trendView()
  :docView_()+pictures('doc'))
 +(old?`<button class="btn line" data-act="${t==='doc'?'setDocDay':'setReadyDay'}" data-id="">আজকের দরে ফিরুন</button>`:'')
 +listrow('urates','clip','ইউজারদের দেওয়া সব দর',t==='doc'?'আজকের বাচ্চার রেট':'আজকের রেডি মুরগি ও ডিম, সব জেলা',undefined,t==='doc'?'doc':'ready')
 +(t==='doc'?listrow('feed','feed','ফিডের দাম'):'')
 +`<button class="btn gold" data-go="send" data-arg="${sendKind()}">${t==='doc'?'বাচ্চার রেট দিন':'আমার এলাকার রেট দিন'}</button>`
 +(t==='doc'?'':listrow('feed','feed','ফিডের দাম'))
 +listrow('givers','users','সেরা রেটদাতা')
 +(t==='egg'?'':`<button class="btn line" data-act="shareRates" data-kind="${t}">রেটের লিংক পাঠান</button>`))};
function countView(t){if(t==='egg'||!SHOW_RATE_PICTURES)return;const key='fn_viewed_'+t;try{if(localStorage.getItem(key)===dhakaDay())return;localStorage.setItem(key,dhakaDay())}catch(e){return}postJSON('/api/live-visitors',{action:'view',kind:t})}
LOAD.rates=()=>{shown=PAGE;need('chatmeta');if(tabOf()==='doc')need('chick');if(tabOf()!=='doc')need('quick');need('site');need('live');need('reports');if(SHOW_RATE_PICTURES){need('gallery');need('views')}if(tabOf()==='ready'){if(SHOW_READY_SHEET)need('trend');else{need('gallery');need('ufeed')}}countView(tabOf());
 setTimeout(()=>{if(!document.hidden&&view==='rates'&&NET.site.data&&NET.site.data.reportDate<dhakaDay())need('site',{force:true,quiet:true})},20000)};

// ---------- ইউজারদের দেওয়া দর ----------
V.urates=()=>{const t=arg==='doc'?'doc':'ready';return head('ইউজারদের দেওয়া দর','clip','rates:'+t,'আজকের, সবচেয়ে নতুন আগে')+`<main><div class="grid2">${[['ready','রেডি ও ডিম'],['doc','বাচ্চা']].map(x=>`<button class="small ${t===x[0]?'on':''}" data-go="urates" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div><div id="dyn" class="stack"></div></main>`};
PART.urates=()=>{const t=arg==='doc'?'doc':'ready',d=myDistrict();if(t==='doc'&&docOff())return fill('#dyn',DOCOFF());
 const sent=(NET.ufeed.data||[]).filter(e=>e.kind===t&&dhakaDay(e.t)===dhakaDay()).map(e=>{const z=ZONES.find(z=>z.id===e.zoneId);return {t:e.t,title:(e.label||(t==='doc'?'বাচ্চার রেট':'রেডি রেট'))+(z?' · '+z.bn:''),name:e.name,a:e.a,i:e.i,vals:e.values}});
 const card=(title,sub,vals)=>`<div class="card"><b>${esc(title)}</b><div class="mut avline">${sub}</div><div class="pills">${pills(vals)}</div></div>`;
 const areas=t==='doc'?[]:Object.entries(todaysReports()).filter(([,l])=>l.length).map(([name,l])=>({name,n:l.length,last:Math.max(...l.map(r=>r.t)),sum:summary(l)})).sort((a,b)=>(b.name===d)-(a.name===d)||b.last-a.last);
 const failed=status('ufeed','দর')+(t==='doc'?'':status('reports','জেলার দর'));
 fill('#dyn',failed+(areas.length?'<h2>জেলা অনুযায়ী</h2>'+areas.map(a=>card(a.name+' জেলা',bn(a.n)+' জন দিয়েছেন · '+whenAt(a.last),Object.fromEntries(Object.entries(a.sum).map(([k,s])=>[k,s.v])))).join(''):'')
 +(sent.length?`<h2>${t==='doc'?'বাচ্চার রেট':'মোকামের রেট'}</h2>`+sent.sort((a,b)=>b.t-a.t).map(r=>card(r.title,av(r.name||'ভিজিটর','cmav xs',avKey({pid:r.i}))+'<span>'+(r.name?esc(r.name):'একজন ভিজিটর')+(r.a?ADMB:'')+' · '+whenAt(r.t)+'</span>',r.vals)).join(''):'')
 +(!failed&&!areas.length&&!sent.length&&NET.ufeed.data?empty('drumstick','আজ এখনো কেউ রেট দেননি। প্রথম রেটটি আপনি দিন'):'')
 +`<p class="mut">${repNote}</p><button class="btn gold" data-go="send" data-arg="${t==='doc'?'chick':'district'}">রেট দিন</button>`)};
LOAD.urates=()=>{need('chick');need('ufeed');need('reports')};

// ---------- রেট হালনাগাদ রাখা ----------
const WATCH={home:()=>['chick','site','live','reports','online','chatmeta'],rates:()=>[...(tabOf()==='doc'?['chick']:[]),'site','live','reports','chatmeta',...(tabOf()==='ready'?(SHOW_READY_SHEET?['trend']:['gallery','ufeed']):[]),...(tabOf()==='doc'?[]:['quick'])],urates:()=>['ufeed','reports','chick']};
let screenDay=dhakaDay();
function fnResume(){if(document.hidden||!WATCH[view])return;
 const d=dhakaDay();if(d!==screenDay){screenDay=d;if(view!=='urates'){const y=scrollY;render();scrollTo(0,y)}}
 dropFailed();WATCH[view]().forEach(k=>need(k,{quiet:true}))}
window.fnResume=fnResume; // the Android app calls this when it comes back to the front
document.addEventListener('visibilitychange',fnResume);
addEventListener('online',fnResume);

// Automatic refresh while the app is open and in front: no button to press. Always through the CDN copy
// (kept about a minute), so the database is read at most about once a minute however many phones are open.
const EVERY={gallery:120000,quick:60000,chick:60000,site:60000,live:120000,reports:120000,ufeed:120000,trend:600000,online:60000,chatmeta:60000}; // how old each may get
const ALSO={send:['site'],sell:['market'],feed:['feed','live'],books:['books'],givers:['top']}; // these only retry after a failure
let dayTried=0;
function autoRefresh(){if(document.hidden)return;
 if(dhakaDay()!==screenDay&&WATCH[view])return fnResume();
 const watched=WATCH[view]?WATCH[view]():[];
 for(const k of [...watched,...(ALSO[view]||[])]){const n=NET[k],age=Date.now()-n.at;
  // after a failure: try again in 15 s, then 30 s, 1 min, and every 2 min
  if(n.state==='fail'?age>=Math.min(15000*2**((n.fails||1)-1),120000):watched.includes(k)&&n.at&&age>=EVERY[k])need(k,{force:true,quiet:true})}
 if(view==='rates'&&Date.now()-dayTried>=60000&&[docArch,readyArch].some(s=>Object.values(s).some(x=>x.state==='fail'))){dayTried=Date.now();dropFailed();softRedraw()}}
setInterval(autoRefresh,5000);


// ---------- Home: "আজকের রেডি মুরগির দর দিন" (one number, 10 seconds) ----------
// Posts to the existing district report API (/api/feedback?reports=1), so the rate is on the website and in the app at once.
// The server (check:true) asks the sender to look again when the number is far from what others sent today; `again` sends it anyway.
// One voice per person per district and bird per day (a later rate replaces the earlier one). Leaderboard points when logged in.
// the card is off Home (owner, 26 Dec 2026); true brings it back
const SHOW_HOME_SEND=false;
const RD={f:'broiler',busy:false,done:null,err:'',far:false};
const RD_TYPES=[['broiler','ব্রয়লার'],['sonali','সোনালী'],['colorBird','কালার বার্ড'],['eggBrown','লাল ডিম'],['eggWhite','সাদা ডিম'],['doc','বাচ্চা (DOC)'],['feed','ফিড']];
const rdPer=f=>f==='doc'?'প্রতি পিস বাচ্চা':f==='feed'?'প্রতি বস্তা':per(f);
const rdTarget=()=>RD.f==='doc'?(NET.site.data?.chicks||[]).map(c=>[c.id,c.label]):RD.f==='feed'?(NET.feed.data?.list||[]).filter(x=>x.id).map(x=>[x.id,x.company+' — '+x.product]):[];
const rdLabel=f=>(RD_TYPES.find(t=>t[0]===f)||[,FIELD[f]||f])[1];
function rdStatHtml(){if(RD.f==='doc'||RD.f==='feed')return '';const d=($('#rdD')&&$('#rdD').value)||myDistrict();
 if(!d)return 'জেলা বেছে নিলে এখানে সবার দেওয়া দর দেখাবে';
 if(NET.reports.state!=='ok'&&!NET.reports.data)return '';
 const v=(todaysReports()[d]||[]).map(r=>pos(r.f&&r.f[RD.f])).filter(Boolean);
 return v.length?`${esc(d)} জেলায় আজ <b>${bn(v.length)} জন</b> দিয়েছেন · গড় দর <b>৳${fmt(median(v))}</b>`:`${esc(d)} জেলায় আজ এখনো কেউ দেননি। প্রথম দরটি আপনি দিন।`}
function rdStatPaint(){const e=$('#rdStat');if(e)e.innerHTML=rdStatHtml()}
const rdStreak=()=>{const n=streak(Array.isArray(contrib().days)?contrib().days:[]);return n>0?`<b class="stk">${img('fire')}${bn(n)} দিন টানা</b>`:''};
const APPLINK='https://fosholnexa.com/app';
function fnShareText(t){if(navigator.share&&!window.FNApp){navigator.share({text:t}).catch(()=>{});return}openExt('https://wa.me/?text='+encodeURIComponent(t))}
A.rdShare=()=>{const x=RD.done;if(!x)return;const s=x.stats||{},dd=s.district,cc=s.country,L=rdLabel(x.f);
 fnShareText(`📊 আজকের ${L} দর${x.d?' ('+x.d+')':''}${dd?`\n${x.d} জেলায় ${bn(dd.n)} জনের গড় দর ৳${fmt(dd.med)}`:''}${cc&&cc.n>(dd?dd.n:0)?`\nসারা দেশে ${bn(cc.n)} জনের গড় দর ৳${fmt(cc.med)}`:''}\n\nআপনার এলাকার দর দেখুন ও দিন, ফসল নেক্সা অ্যাপে: ${APPLINK}`)};
function rdDone(){const x=RD.done,s=x.stats||{},dd=s.district,cc=s.country;
 return `<div class="card rdc rdok"><h2>✓ ধন্যবাদ! আপনার ${rdLabel(x.f)} দর সাইটে উঠে গেছে</h2>${rdStreak()}
${dd?`<p class="rdstat">${esc(x.d)} জেলায় আজ <b>${bn(dd.n)} জন</b> দিয়েছেন · গড় দর <b>৳${fmt(dd.med)}</b>${dd.n>1?` <small>(${fmt(dd.min)} – ${fmt(dd.max)})</small>`:''}</p>`:''}
${cc&&cc.n>(dd?dd.n:0)?`<p class="rdstat">সারা দেশে <b>${bn(cc.n)} জন</b> · গড় দর <b>৳${fmt(cc.med)}</b></p>`:''}
<button class="btn gold" data-act="rdMore">আরেক ধরনের দর দিন</button><button class="btn line" data-act="rdShare">WhatsApp-এ শেয়ার করুন</button>${x.f==='feed'?'<button class="btn line" data-go="feed">ফিডের দাম দেখুন</button>':`<button class="btn line" data-go="urates" data-arg="${x.f==='doc'?'doc':'ready'}">সবার দেওয়া দর দেখুন</button>`}</div>`}
function rdCard(){if(RD.done)return rdDone();
 return `<div class="card rdc"><div class="lrow cardhead"><span><b>আপনার এলাকার আজকের বাজারদর কত?</b><small>মুরগি, ডিম, বাচ্চা ও ফিডের দর দিলেই সাইট ও অ্যাপে উঠে যাবে</small></span>${rdStreak()}</div>
<div class="rdrow"><select id="rdF" data-change="rdF" aria-label="পণ্য">${RD_TYPES.map(t=>`<option value="${t[0]}" ${t[0]===RD.f?'selected':''}>${t[1]}</option>`).join('')}</select>${RD.f==='feed'?'':RD.f==='doc'?`<select id="rdZ" aria-label="জোন"><option value="">সারা দেশ</option>${ZONES.map(z=>`<option value="${z.id}">${z.bn}</option>`).join('')}</select>`:`<select id="rdD" data-change="rdD" aria-label="জেলা">${districtOptions(myDistrict(),'জেলা বেছে নিন')}</select>`}</div>
${RD.f==='doc'||RD.f==='feed'?`<div class="rdrow"><select id="rdT" aria-label="${RD.f==='doc'?'কোম্পানি ও ব্রিড':'ফিডের নাম'}"><option value="">${RD.f==='doc'?'কোম্পানি ও ব্রিড বেছে নিন':'ফিড বেছে নিন'}</option>${rdTarget().map(t=>`<option value="${esc(t[0])}">${esc(t[1])}</option>`).join('')}</select></div>`:''}
<div class="rdrow"><input id="rdV" inputmode="decimal" placeholder="${rdPer(RD.f)} ৳" aria-label="দর (টাকা, ${rdPer(RD.f)})" maxlength="7"><button class="btn gold" data-act="rdSend" id="rdGo">${RD.busy?'পাঠানো হচ্ছে…':'দর পাঠান'}</button></div>
<p class="rdstat" id="rdStat">${rdStatHtml()}</p>
${RD.err?`<div class="rderr" role="alert">${esc(RD.err)}${RD.far?'<button class="small" data-act="rdAgain">তবুও এই দর পাঠান</button>':''}</div>`:''}</div>`}
function rdPaint(){fill('#homeSend',rdCard())}
async function rdSend(again){
 if(RD.busy)return;
 const f=RD.f,sp=f==='doc'||f==='feed',d=$('#rdD')?$('#rdD').value:'',v=en($('#rdV')?$('#rdV').value:''),t=$('#rdT')?$('#rdT').value:'';
 if(sp&&!t){RD.err=f==='doc'?'কোম্পানি ও ব্রিড বেছে নিন':'ফিড বেছে নিন';RD.far=false;return rdKeep()}
 if(!sp&&!d){RD.err='জেলা বেছে নিন';RD.far=false;return rdKeep()}
 if(!(Number(v)>0)){RD.err='দর লিখুন';RD.far=false;return rdKeep()}
 RD.busy=true;RD.err='';RD.far=false;rdKeep();
 const a=typeof ptAuth==='function'&&ptAuth(),nm=typeof pfChatName==='function'?pfChatName():'',au=a?{gid:a.id,gauth:a.auth}:{};
 const r=sp?await postJSON('/api/rate-submissions',{kind:f,targetId:t,targetLabel:$('#rdT').selectedOptions[0].textContent,rate:v,zoneId:f==='doc'?($('#rdZ')?$('#rdZ').value:''):'',name:nm,...au})
  :await postJSON('/api/feedback?reports=1',{district:d,values:{[f]:v},name:nm,check:true,again:!!again,...au});
 RD.busy=false;
 if(r.ok){if(!sp)setDistrict(d);recordRate(r.who);NET.reports.at=NET.ufeed.at=0;need(sp?'ufeed':'reports',{fresh:true});if(sp)need('live',{fresh:true});RD.done={f,d,stats:r.stats};rdPaint();return}
 RD.err=r.error||NETFAIL;RD.far=!sp&&r.code==='FAR';rdKeep()}
// redraw the card but keep what was typed
function rdKeep(){const g=i=>$(i)?$(i).value:'',v=g('#rdV'),d=g('#rdD'),t=g('#rdT'),z=g('#rdZ');rdPaint();if($('#rdV'))$('#rdV').value=v;if($('#rdD')&&d)$('#rdD').value=d;if($('#rdT')&&t)$('#rdT').value=t;if($('#rdZ')&&z)$('#rdZ').value=z;rdStatPaint()}
Object.assign(A,{rdSend:()=>rdSend(false),rdAgain:()=>rdSend(true),rdMore(){RD.done=null;RD.err='';RD.far=false;rdPaint()}});

// ---------- রেট পাঠান ----------
// the mokam form is off (owner, 26 Dec 2026); true brings the tab and the "বিশ্বস্ত রেটদাতা" request back
const SHOW_MOKAM_SEND=false;
const kindOf=()=>arg==='chick'||(arg==='mokam'&&SHOW_MOKAM_SEND)?arg:'district';
const rnum=(id,label)=>`<div><label for="r-${id}">${label}</label><input id="r-${id}" data-rate="${id}" inputmode="decimal" placeholder="৳"></div>`;
const hp='<input id="hp" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">';
V.send=()=>{const k=kindOf();let p={};try{p=JSON.parse(localStorage.getItem('fn_rate_pref'))||{}}catch(e){}
 return head('রেট পাঠান','tag','rates:'+(k==='chick'?'doc':'ready'),'পাঠালেই সবাই দেখতে পাবে')+`<main>
<div class="${SHOW_MOKAM_SEND?'grid3':'grid2'} seg">${[['district','জেলার দর'],...(SHOW_MOKAM_SEND?[['mokam','মোকাম']]:[]),['chick','বাচ্চা']].map(x=>`<button class="small ${k===x[0]?'on':''}" data-go="send" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div>
<div class="card">${k==='district'?`<label for="sd" style="margin:0">জেলা</label><select id="sd">${districtOptions(myDistrict(),'জেলা বেছে নিন')}</select><div class="grid2">${DFIELDS.map(f=>rnum(f,FIELD[f]+(isEgg(f)?' (পিস)':' (কেজি)'))).join('')}</div>`
 :`<label for="tg" style="margin:0">${k==='mokam'?'মোকাম':'কোম্পানি ও ব্রিড'}</label><select id="tg" data-change="tg"><option value="">বেছে নিন</option></select><div id="tgNote"></div>${k==='mokam'?'<div id="trBox"></div>':''}${k==='mokam'?`<div class="grid2">${MFIELDS.map(f=>rnum(f,FIELD[f]+(isEgg(f)?' (পিস)':' (কেজি)'))).join('')}</div>`:`${rnum('rate','আপনি যে রেটে বাচ্চা পাচ্ছেন (৳)')}<label for="zone">কোন জোনের রেট?</label><select id="zone"><option value="">সারা দেশ</option>${ZONES.map(z=>`<option value="${z.id}">${z.bn}</option>`).join('')}</select>`}`}

${field('sname','আপনার নাম (ইচ্ছা হলে)','text',p.name||(typeof pfChatName==='function'?pfChatName():''),'maxlength="40"')}${k==='district'?'':field('sphone','ফোন (ইচ্ছা হলে, সাইটে দেখানো হয় না)','tel','','maxlength="20"')+field('snote','মন্তব্য (ইচ্ছা হলে)','text','','maxlength="300"')}${hp}</div>
<div id="err" class="card warn" hidden role="alert"></div><button class="btn gold" data-act="sendRate" id="go">রেট পাঠান</button></main>`};
PART.send=()=>{const k=kindOf(),sel=$('#tg');if(k==='district'||!sel)return;const l=NET.site.data?.[k==='mokam'?'mokams':'chicks']||[],cur=sel.value;
 if(sel.options.length!==l.length+1){sel.innerHTML='<option value="">বেছে নিন</option>'+l.map(x=>`<option value="${esc(x.id)}">${esc(x.label)}</option>`).join('');sel.value=cur||(TR.mine||[]).find(x=>x.s===1)?.mk||'';trPaint()}
 fill('#tgNote',status('site','তালিকা')+(!l.length&&NET.site.state==='ok'?'<p class="mut">সাইটে এখন তালিকা নেই। "জেলার দর" দিয়ে পাঠান।</p>':''))};
LOAD.send=()=>{need('site');if(kindOf()==='mokam')trLoad()};
// ---------- বিশ্বস্ত রেটদাতা: the approved giver of a mokam (admin approves; api/_trusted.js) ----------
const TR={mine:null,busy:false};
const TR_URL='/api/rate-submissions?tr=1';
async function trLoad(){const a=typeof ptAuth==='function'&&ptAuth();if(!a)return;const r=await postJSON(TR_URL,{action:'mine',...a},12000);if(!r.ok||!Array.isArray(r.mine))return;TR.mine=r.mine;
 if(view!=='send'||kindOf()!=='mokam')return;const s=$('#tg'),m=TR.mine.find(x=>x.s===1);if(s&&!s.value&&m&&[...s.options].some(o=>o.value===m.mk))s.value=m.mk;trPaint()}
function trPaint(){const b=$('#trBox'),s=$('#tg');if(!b||!s)return;const m=TR.mine&&TR.mine.find(x=>x.mk===s.value);
 fill('#trBox',!TR.mine||!s.value?'':m?`<p class="trst">${m.s===1?'✔ আপনি এই মোকামের বিশ্বস্ত রেটদাতা':'⏳ আবেদন অ্যাডমিনের কাছে আছে'}</p>`:'<button class="btn line" data-act="trAsk">এই মোকামের রেট আমি রোজ দেব</button>')}
A.trAsk=async()=>{const a=ptAuth(),s=$('#tg');if(TR.busy||!a||!s||!s.value)return;TR.busy=true;const r=await postJSON(TR_URL,{action:'ask',...a,mk:s.value,ml:s.selectedOptions[0].textContent});TR.busy=false;
 if(!r.ok)throw r.error||NETFAIL;TR.mine=r.mine||[];trPaint();toast('আবেদন পাঠানো হয়েছে')};
const showError=m=>{const e=$('#err');if(e){e.textContent=m;e.hidden=false}toast(m)};
const NETFAIL='পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।';
const BADGES=[[1,'🌱','নতুন রেটদাতা'],[5,'🥉','ব্রোঞ্জ রেটদাতা'],[15,'🥈','সিলভার রেটদাতা'],[30,'🥇','গোল্ড রেটদাতা'],[60,'💎','ডায়মন্ড রেটদাতা']];
const contrib=()=>{try{return JSON.parse(localStorage.getItem('fn_contrib'))||{}}catch(e){return {}}};
function recordRate(who){const s=contrib(),day=dhakaDay(),days=(Array.isArray(s.days)?s.days:[]).filter(d=>d!==day);
 try{localStorage.setItem('fn_contrib',JSON.stringify({total:(Number(s.total)||0)+1,days:[...days,day].slice(-60),todayCount:s.lastDay===day?(Number(s.todayCount)||0)+1:1,lastDay:day,who:who||s.who||''}))}catch(e){}}
let sending=false,farSig=''; // farSig: the numbers the server asked to look at again; sending the same ones once more confirms them
async function sendRate(){
 if(sending)return;
 const k=kindOf(),values={};
 document.querySelectorAll('[data-rate]').forEach(i=>{const v=en(i.value);if(v!=='')values[i.dataset.rate]=v});
 const target=k==='district'?$('#sd').value:$('#tg').value;
 if(!target)throw k==='district'?'জেলা বেছে নিন':k==='mokam'?'মোকাম বেছে নিন':'কোম্পানি ও ব্রিড বেছে নিন';
 if(!Object.keys(values).length)throw 'অন্তত একটি রেট লিখুন';
 if(Object.values(values).some(v=>!(Number(v)>0)))throw 'সঠিক সংখ্যা লিখুন';
 const name=$('#sname').value.trim(),website=$('#hp').value;
 const pa=typeof ptAuth==='function'&&ptAuth(),au=pa?{gid:pa.id,gauth:pa.auth}:{},sig=target+JSON.stringify(values);
 const body=k==='district'?{district:target,values,name,check:true,again:farSig===sig,dev:chatDev(),...au,website}:{kind:k==='mokam'?'ready':'doc',targetId:target,targetLabel:$('#tg').selectedOptions[0].textContent,...(k==='mokam'?{values}:{rate:values.rate,zoneId:$('#zone').value}),name,phone:$('#sphone').value.trim(),note:$('#snote').value.trim(),dev:chatDev(),...au,website};
 sending=true;const btn=$('#go');btn.disabled=true;btn.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
 const r=await postJSON(k==='district'?'/api/feedback?reports=1':'/api/rate-submissions',body);
 sending=false;
 // district reports answer {success:true} with status 201
 if(r.ok){farSig='';if(k==='district')setDistrict(target);try{const p=JSON.parse(localStorage.getItem('fn_rate_pref'))||{};localStorage.setItem('fn_rate_pref',JSON.stringify({...p,name}))}catch(e){}
  recordRate(r.who);NET.reports.at=NET.ufeed.at=0;need(k==='district'?'reports':'ufeed',{fresh:true});if(k!=='district')need('live',{fresh:true});
  if(view==='send'){fill('main',`<div class="card thanks"><h2>✓ ধন্যবাদ! আপনার রেট প্রকাশ হয়েছে।</h2></div><button class="btn gold" data-done data-go="urates" data-arg="${k==='chick'?'doc':'ready'}">ইউজারদের দেওয়া দর দেখুন</button><button class="btn line" data-go="send" data-arg="${k}">আরেকটি রেট দিন</button>`);scrollTo(0,0)}else toast('রেট পাঠানো হয়েছে');return}
 if(view==='send'&&btn.isConnected){btn.disabled=false;farSig=r.code==='FAR'?sig:'';btn.textContent=farSig?'তবুও এই দর পাঠান':'রেট পাঠান';showError(r.error||NETFAIL)}else toast(r.error||NETFAIL);
}

// ---------- সেরা রেটদাতা ----------
function streak(days){const set=new Set(days),prev=d=>new Date(Date.parse(d)-864e5).toISOString().slice(0,10);let c=dhakaDay(),n=0;if(!set.has(c))c=prev(c);while(set.has(c)){n++;c=prev(c)}return n}
V.givers=()=>head('সেরা রেটদাতা','users','rates','আমার অবস্থান')+`<main><div id="dyn" class="stack"></div></main>`;
PART.givers=()=>{const s=contrib(),total=Number(s.total)||0,badge=[...BADGES].reverse().find(b=>total>=b[0]),next=BADGES.find(b=>total<b[0]),run=streak(Array.isArray(s.days)?s.days:[]),t=NET.top.data;
 fill('#dyn',`<div class="card"><h2>আমার অবস্থান</h2><p><b>${badge?badge[1]+' '+badge[2]:'এখনো রেট দেননি'}</b><br>এই ফোন থেকে মোট ${bn(total)}টি রেট${run>1?' · 🔥 টানা '+bn(run)+' দিন':''}</p>${next?`<p class="mut">আর ${bn(next[0]-total)}টি রেট দিলেই ${next[1]} ${next[2]} ব্যাজ।</p>`:''}</div>
${status('top','তালিকা')}${t?`<h2>গত ${bn(t.days)} দিনের সেরা রেটদাতা</h2>${t.top.map((g,i)=>`<div class="card item ${g.who&&g.who===s.who?'me':''}"><b class="rank">${bn(i+1)}</b><span><b>${g.name?esc(g.name):'একজন ভিজিটর'}${g.who&&g.who===s.who?' (আপনি)':''}</b><small>আজ ${bn(g.today)}টি</small></span><b class="price">${bn(g.count)}টি</b></div>`).join('')||empty('trophy','এখনো কেউ নেই')}`:''}
<button class="btn gold" data-go="send">রেট দিন</button>`)};
LOAD.givers=()=>need('top');

// ---------- ফিডের দাম ----------
const feedFilter={q:'',company:'',type:''};
V.feed=()=>head('পোল্ট্রি ফিডের দাম','feed','rates','বস্তা প্রতি পাইকারি দাম')+`<main><div class="card"><input id="fq" data-input="feedq" value="${esc(feedFilter.q)}" placeholder="কোম্পানি বা পণ্য খুঁজুন" aria-label="খুঁজুন" style="margin:0"><div class="grid2"><select id="fc" data-change="feedc" aria-label="কোম্পানি"></select><select id="ft" data-change="feedt" aria-label="ধরন"></select></div></div><div id="dyn" class="stack"></div></main>`;
const feedUser=id=>{const u=((NET.live.data&&NET.live.data.feed)||[]).find(y=>y.targetId===id);return u?`<small class="late">ইউজারদের দেওয়া দাম ৳${fmt(u.value)} · ${bn(u.n)} জন</small>`:''};
function feedList(){const f=NET.feed.data,l=f?.list||[],q=feedFilter.q.trim().toLowerCase();
 const shown=l.filter(x=>(!feedFilter.company||x.company===feedFilter.company)&&(!feedFilter.type||x.type===feedFilter.type)&&(!q||(x.company+' '+x.product).toLowerCase().includes(q))).sort((a,b)=>a.company.localeCompare(b.company,'bn')||a.price-b.price);
 const last=l.reduce((m,x)=>x.changed>m?x.changed:m,'');
 fill('#dyn',status('feed','ফিডের দাম')+(last?`<p class="mut">সর্বশেষ বদল: ${dt(last)}${nb(f.at)}</p>`:'')+(shown.map(x=>{const d=x.prev?x.price-x.prev:0;return `<div class="card item">${img('feed')}<span><b>${esc(x.product)}</b><small>${esc(x.company)} · ${esc(x.type)}${x.weight?' · '+esc(x.weight):''}</small>${d?`<small class="${d>0?'late':'down'}">${d>0?'▲ বেড়েছে':'▼ কমেছে'} ৳${fmt(Math.abs(d))} (আগে ৳${fmt(x.prev)})</small>`:''}${feedUser(x.id)}</span>${price(x.price)}</div>`}).join('')||(f&&NET.feed.state!=='loading'?`<div class="card">${l.length?'কিছু পাওয়া যায়নি':'ফিডের দাম এখনো দেওয়া হয়নি।'}</div>`:'')))}
PART.feed=()=>{const l=NET.feed.data?.list||[];for(const [id,key,all] of [['#fc','company','সব কোম্পানি'],['#ft','type','সব ধরন']]){const sel=$(id),opts=[...new Set(l.map(x=>x[key]).filter(Boolean))];if(sel&&sel.options.length!==opts.length+1){sel.innerHTML=`<option value="">${all}</option>`+opts.map(o=>`<option ${o===feedFilter[key]?'selected':''}>${esc(o)}</option>`).join('')}}feedList()};
LOAD.feed=()=>{need('feed');need('live')};

// ---------- full-screen viewer and follow step (outside #app, so a redraw does not close them) ----------
let shot=null, big=false, gate=null;
const layer=document.createElement('div');document.body.appendChild(layer);
const findShot=id=>(NET.gallery.data||[]).find(i=>i.id===id);
function paint(){
 let h='';
 if(shot)h+=`<div class="viewer" role="dialog" aria-modal="true" aria-label="${title(shot)}"><div class="vbar"><button class="vclose" data-act="closeShot" aria-label="বন্ধ করুন">${IC_X}</button><button class="small" data-act="zoom">${big?'ছোট করুন':'🔍 বড় করুন'}</button><button class="small" data-act="download" data-id="${shot.id}">⬇ ডাউনলোড</button></div><div class="vbody"><img class="rimg ${big?'big':''}" crossorigin="anonymous" src="${esc(shot.url)}" alt="${title(shot)}" data-act="zoom"></div></div>`;
 if(gate){const done=gate.yt&&gate.fb,links=follows();
  h+=`<div class="sheet" role="dialog" aria-modal="true" aria-label="ডাউনলোডের আগে ফলো"><div class="card"><h2>${gate.what} ডাউনলোড করুন</h2><p>আগে YouTube চ্যানেল সাবস্ক্রাইব, তারপর Facebook পেজ ফলো করুন।</p>
<a class="btn red link" href="${esc(links.yt)}" target="_blank" rel="noopener" data-follow="yt">${gate.yt?'✔':'১.'} YouTube সাবস্ক্রাইব করুন</a>
${gate.yt?`<a class="btn link" style="background:#1457b8" href="${esc(links.fb)}" target="_blank" rel="noopener" data-follow="fb">${gate.fb?'✔':'২.'} Facebook পেজ ফলো করুন</a>`:'<button class="btn line" disabled>🔒 ২. আগে YouTube সাবস্ক্রাইব করুন</button>'}
<label class="tick"><input type="checkbox" id="agree" ${done?'':'disabled'} ${gate.ok?'checked':''}> আমি সাবস্ক্রাইব ও ফলো করেছি।</label>
${done&&gate.ok?'<button class="btn gold" data-act="gateDone">⬇ ডাউনলোড করুন</button>':''}<button class="btn line" data-act="gateClose">বাতিল</button></div></div>`}
 layer.innerHTML=h;document.body.style.overflow=h?'hidden':'';
}
async function saveFile(url,name,pdf){
 if(window.FNApp){if(/^https:/.test(url))FNApp.download(url,name);else openExt(url);return}
 try{const r=await fetch(url);if(!r.ok)throw 0;const blob=await r.blob();
  if(pdf&&await blob.slice(0,5).text()!=='%PDF-')throw 0; // an error page must never be saved as a .pdf
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('ডাউনলোড শুরু হয়েছে')
 }catch(e){openExt(url)}
}
function savePicture(i){const x=(/\.(png|webp|jpe?g)(?:\?|$)/i.exec(i.url)||[,'jpg'])[1].toLowerCase();return saveFile(i.url,`fosholnexa-${i.id}.${x}`)}
const followed=()=>{try{return localStorage.getItem(FOLLOW_KEY)==='1'}catch(e){return false}};
function gated(what,run){if(followed())run();else{need('site');gate={what,run};paint()}}
Object.assign(A,{
 setDocDay(e){pickDay('doc',e.dataset.id)},
 setReadyDay(e){pickDay('ready',e.dataset.id)},
 dayRetry(){dropFailed();redraw()},
 docViewSet(e){docView=e.dataset.id;setPref('fn_app_doc_view',docView);shown=PAGE;redraw()},
 readyViewSet(e){readyView=e.dataset.id;setPref('fn_app_ready_view',readyView);shown=PAGE;redraw()},
 srchClear(e){const i=$('#'+e.dataset.id);if(!i)return;i.value='';INPUT[i.id](i);i.focus()},
 dsCat(e){DS.cat=e.dataset.id;fill('#dsCats',dsChips());fill('#dsList',dsList());if(e.classList.contains('dsmore'))scrollTo(0,0)},
 rgDoc(e){DS.next=e.dataset.id==='layer'?'layer':'all';if(SHOW_DOC_FULL){docF.cat='all';docF.q=e.dataset.id==='layer'?'লেয়ার':'';shown=PAGE}go('rates','doc')},
 docCat(e){docF.cat=e.dataset.id;shown=PAGE;const x=$('.chips.scroll')?.scrollLeft||0;redraw();const c=$('.chips.scroll');if(c)c.scrollLeft=x},
 moreRates(){shown+=PAGE;fill('#rlist',tabOf()==='doc'?docListHtml():readyListHtml())},
 fav(e){const k=e.dataset.key,l=favs(),next=l.includes(k)?l.filter(x=>x!==k):[...l,k];setPref('fn_favs',JSON.stringify(next.slice(-100)));fill('#rlist',docListHtml())},
 trendToggle(e){const box=e.closest('details');trendOpen=!box.open;box.open=trendOpen},
 sendRate,
 ratesAgain(){dropFailed();const direct=Date.now()-askedDirect>60000;if(direct)askedDirect=Date.now();
  ['site','live','reports',...(SHOW_RATE_PICTURES?['gallery','views']:[]),...(tabOf()==='ready'?['trend']:[])].forEach(k=>need(k,direct&&(k==='site'||k==='live')?{fresh:true}:{force:true}));toast('নতুন দর আনা হচ্ছে…')},
 shareRates(e){const doc=e.dataset.kind==='doc';shareText(`ফসলনেক্সায় ${doc?'বাচ্চার':'রেডি মুরগির'} আজকের রেট দেখুন:\nhttps://fosholnexa.com/?tab=${doc?'doc':'ready'}`)},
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
const CHANGE={tg(){trPaint()},rdF(el){RD.f=el.value;RD.err='';RD.far=false;if(RD.f==='feed'||RD.f==='doc'){const k=RD.f;Promise.resolve(need(k==='feed'?'feed':'site')).then(()=>{if(RD.f!==k||!$('#rdT'))return;const t=$('#rdT'),cur=t.value;if(rdTarget().length+1===t.options.length)return;t.innerHTML=`<option value="">${k==='doc'?'কোম্পানি ও ব্রিড বেছে নিন':'ফিড বেছে নিন'}</option>`+rdTarget().map(x=>`<option value="${esc(x[0])}">${esc(x[1])}</option>`).join('');t.value=cur})}const v=$('#rdV')?$('#rdV').value:'';rdPaint();if($('#rdV'))$('#rdV').value=v;rdStatPaint()},rdD(el){RD.err='';RD.far=false;rdStatPaint()},docday(el){pickDay('doc',el.value)},readyday(el){pickDay('ready',el.value)},docZone(el){docZone=el.value;setPref('fn_app_doc_zone',docZone);redraw()},dsort(el){docF.sort=el.value;fill('#rlist',docListHtml())},ritem(el){readyItem=el.value;fill('#rlist',readyListHtml())},titem(el){trendItem=el.value;redraw()},district(el){setDistrict(el.value);redraw()},feedc(el){feedFilter.company=el.value;feedList()},feedt(el){feedFilter.type=el.value;feedList()}};
const INPUT={dsq(el){DS.q=el.value;const x=$('#dsqx');if(x)x.hidden=!DS.q;fill('#dsList',dsList())},rgq(el){rgq=el.value;const x=$('#rgqx');if(x)x.hidden=!rgq;fill('#rgList',rgList())},feedq(el){feedFilter.q=el.value;feedList()},dq(el){docF.q=el.value;shown=PAGE;fill('#rlist',docListHtml())},rq(el){readyQ=el.value;shown=PAGE;fill('#rlist',readyListHtml())}};
document.addEventListener('change',e=>{const k=e.target.dataset?.change;if(k&&CHANGE[k])CHANGE[k](e.target)});
document.addEventListener('input',e=>{const k=e.target.dataset?.input;if(k&&INPUT[k])INPUT[k](e.target)});
// if a picture host refuses the cross-origin (cacheable) request, show it the plain way
document.addEventListener('error',e=>{const m=e.target;if(m.classList?.contains('rimg')&&m.hasAttribute('crossorigin')){const s=m.src;m.removeAttribute('crossorigin');m.src='';m.src=s}},true);
