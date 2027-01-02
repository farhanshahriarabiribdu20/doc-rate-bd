// ---------- বাচ্চা অর্ডার দিন (owner, 31 Dec 2026: see today's chick price on Home, order right under it) ----------
// Private orders to the owner (api/_orders.js): several breeds, pieces for each (at least 100), the day, address. The admin confirms in his panel. Login required.
const ORB=[['broiler','ব্রয়লার','chick_broiler'],['layer','লেয়ার','chick_layer'],['cock','কক','chick_cock'],['color','কালার','chick_color'],['classic','সোনালী ক্লাসিক','chick_sonali'],['hybrid','সোনালী হাইব্রিড','chick_sonali'],['desi','দেশি','chick_desi']],ORMIN=100;
// grade (= GRADES in api/_orders.js) and company of each breed: one of ORCO or any name typed after "অন্যান্য কোম্পানি" (r.o); orders from before 1 Jan 2027 have neither grade nor company, and may be plain 'sonali'
const ORGR=[['A','এ গ্রেড'],['M','মিডিয়াম'],['B+','বি প্লাস']],ORCO=['কাজী','আকিজ'],orGr=g=>(ORGR.find(x=>x[0]===g)||['',''])[1];
const OR={d:null,list:null,state:'idle',busy:false},orB=k=>ORB.find(b=>b[0]===k)||(k==='sonali'?['sonali','সোনালী','chick_sonali']:['','বাচ্চা','chick']);
const ORST={new:['অপেক্ষায়',''],ok:['নিশ্চিত','ok'],done:['ডেলিভারি হয়েছে','ok'],no:['বাতিল','no']};
const orDay=(n)=>dhakaDay(Date.now()+n*864e5);
const orBlank=()=>({cid:[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join(''),rows:[],day:'',ph:myContact().ph,dt:bdOnly(myContact().dt)||myDistrict()||'',ad:store('fn_order_ad',''),note:''});
const orPick=(on)=>`<div class="chsel">${ORB.map(b=>`<button class="${on(b[0])?'on':''}" data-act="orPick" data-id="${b[0]}" aria-pressed="${on(b[0])}">${img(b[2])}<b>${b[1]}</b></button>`).join('')}</div>`;
// how many orders so far (real ones, orderTotal() in api/_orders.js), for the trust of new customers; comes with the chick price, nothing at 0
const orSum=()=>{const n=NET.chick.data&&NET.chick.data.on;return n?`<p class="orsum">${SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>',16)}<span>এ পর্যন্ত মোট <b>${fmt(n)}</b>টি অর্ডার এসেছে</span></p>`:''};
let HOB=''; // breed chosen on Home (one dropdown instead of six boxes, owner, 2 Jan 2027); more breeds are added in the form
const orHome=()=>`<div class="orhm"><select id="hob" data-change="hob" aria-label="কোন বাচ্চা নেবেন"><option value="">কোন বাচ্চা?</option>${ORB.map(b=>`<option value="${b[0]}" ${HOB===b[0]?'selected':''}>${b[1]}</option>`).join('')}</select><button class="btn gold" data-act="orHome">অর্ডার দিন</button></div>`; // the first tab of the Home card, chHome() in chicks.js
const orRow=k=>OR.d.rows.find(r=>r.b===k&&!r.off);
const orPrice=k=>{const c=NET.chick.data;return c&&!docOff()&&c.d===dhakaDay()&&c.r[k]?`<small>আজকের দর ৳${fmt(c.r[k])}</small>`:''};
const orRows=()=>OR.d.rows.filter(r=>!r.off).map(r=>{const b=orB(r.b);return `<div class="orbox"><div class="orline">${img(b[2])}<label for="o-${r.b}"><b>${b[1]}</b>${orPrice(r.b)}</label><input id="o-${r.b}" data-input="orq" data-b="${r.b}" inputmode="numeric" maxlength="9" value="${esc(r.q)}" placeholder="কত পিস?"></div><span class="orlb">কোন গ্রেড? *</span><div class="orgr" role="group" aria-label="${b[1]}: গ্রেড">${ORGR.map(g=>`<button class="${r.g===g[0]?'on':''}" data-act="orGrade" data-b="${r.b}" data-id="${g[0]}" aria-pressed="${r.g===g[0]}">${g[1]}</button>`).join('')}</div><label class="orlb" for="oc-${r.b}">কোন কোম্পানির বাচ্চা? *</label><select id="oc-${r.b}" data-change="orc" data-b="${r.b}"><option value="">কোম্পানি বেছে নিন</option>${ORCO.map(c=>`<option ${!r.o&&r.c===c?'selected':''}>${c}</option>`).join('')}<option value="+" ${r.o?'selected':''}>অন্যান্য কোম্পানি</option></select><input id="ox-${r.b}" data-input="ocx" data-b="${r.b}" maxlength="40" value="${esc(r.o?r.c||'':'')}" placeholder="কোম্পানির নাম লিখুন" aria-label="${b[1]}: কোম্পানির নাম" ${r.o?'':'hidden'}></div>`}).join('');
// pieces of the whole order, in the bar at the bottom
const orTot=()=>OR.d.rows.filter(x=>!x.off).reduce((a,x)=>a+(Number(en(x.q).replace(/[,\s]/g,''))||0),0),orTotGo=()=>fill('#shtot',fmt(orTot())+' পিস');
V.order=()=>{if(!OR.d)OR.d=orBlank();const d=OR.d;
 return shHead('বাচ্চা অর্ডার','home',{ord:1})+`<main><h2>কোন কোন বাচ্চা নেবেন? *</h2><div class="card">${orPick(k=>!!orRow(k))}<div id="orrows">${orRows()}</div><p class="ormin" id="ormin">প্রতি জাত কমপক্ষে ${bn(ORMIN)} পিস</p><p class="ornote">নোট: যেদিন বাচ্চা নেবেন, সেই দিনের দর অনুযায়ী দাম ঠিক হবে।</p></div><h2>কবে, কোথায়</h2><div class="card"><label for="o-day" style="margin-top:0">কত তারিখে নেবেন? *</label><input id="o-day" type="date" data-change="orf" data-k="day" min="${orDay(1)}" max="${orDay(90)}" value="${esc(d.day)}">
 <div class="grid2"><div><label for="o-dt">জেলা *</label><select id="o-dt" data-change="orf" data-k="dt">${districtOptions(d.dt,'জেলা বেছে নিন')}</select></div><div><label for="o-ph">মোবাইল নম্বর *</label><input id="o-ph" type="tel" maxlength="20" data-input="orf" data-k="ph" value="${esc(d.ph)}" placeholder="01XXXXXXXXX"></div></div>
 <label for="o-ad">এলাকা বা খামারের ঠিকানা *</label><input id="o-ad" maxlength="100" data-input="orf" data-k="ad" value="${esc(d.ad)}" placeholder="থানা, বাজার বা গ্রাম">
 <label for="o-note">আর কিছু বলার থাকলে</label><textarea id="o-note" class="plain" maxlength="300" data-input="orf" data-k="note">${esc(d.note)}</textarea></div>
 <div id="err" class="card warn" hidden role="alert"></div></main><div class="shbar"><span><small>মোট</small><b id="shtot">${fmt(orTot())} পিস</b></span><button class="btn" data-act="orSend" id="go">অর্ডার দিন</button></div>`};
const orPaint=()=>{if(view==='myord')PART.myord()};
async function orCall(b){const a=dmAuth();if(!a)return {ok:false,error:'আগে প্রোফাইলে লগইন করুন'};const r=await postJSON('/api/gallery?ord=1',{...b,gid:a.id,gauth:a.auth},20000);if(r.ok&&Array.isArray(r.items))OR.list=r.items.filter(o=>o&&Array.isArray(o.items)&&isDate(o.day));return r}
LOAD.order=()=>{need('chick')};
Object.assign(INPUT,{ocx(el){const r=OR.d&&orRow(el.dataset.b);if(r&&r.o)r.c=el.value},orq(el){const r=OR.d&&orRow(el.dataset.b);if(r)r.q=el.value;orTotGo()},orf(el){if(OR.d)OR.d[el.dataset.k]=el.value}});
Object.assign(CHANGE,{hob(el){HCT='o';HOB=ORB.some(b=>b[0]===el.value)?el.value:'';el.blur()},orc(el){const r=OR.d&&orRow(el.dataset.b),x=document.getElementById('ox-'+el.dataset.b);if(!r||!x)return;r.o=el.value==='+'?1:0;r.c=r.o?x.value:el.value;x.hidden=!r.o;if(r.o)x.focus()},orf(el){if(OR.d)OR.d[el.dataset.k]=el.value}});
const orIn=()=>{if(dmAuth())return true;toast('আগে প্রোফাইলে লগইন করুন');A.pfOpen();return false};
Object.assign(A,{
 orHome(){if(!orIn())return;const k=HOB;HOB='';if(!OR.d)OR.d=orBlank();if(k&&!orRow(k)){OR.d.rows=OR.d.rows.filter(r=>r.b!==k&&(r.q||r.g||r.c));OR.d.rows.push({b:k,q:''})}go('order')},
 orMine(){if(orIn()){MYO.t='';go('myord')}},
 orPick(e){const k=e.dataset.id,r=OR.d.rows.find(x=>x.b===k);if(!r)OR.d.rows.push({b:k,q:''});else r.off=r.off?0:1;const on=!!orRow(k);e.classList.toggle('on',on);e.setAttribute('aria-pressed',on);fill('#orrows',orRows());orTotGo()}, // a breed taken off keeps its number
 orGrade(e){const r=OR.d&&orRow(e.dataset.b);if(!r)return;r.g=e.dataset.id;e.parentNode.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===e);x.setAttribute('aria-pressed',x===e)})},
 orCancel(e){const id=e.dataset.id;if(confirmKey!=='or'+id)return askYesNo('or'+id,{title:'অর্ডার বাতিল করবেন?',text:'এই অর্ডারটি আর পাঠানো হবে না।',yes:'বাতিল করুন',no:'না, থাকুন',danger:true},()=>A.orCancel(e));confirmKey=null;
  orCall({action:'cancel',id}).then(r=>{orPaint();toast(r.ok?'অর্ডার বাতিল হয়েছে':r.error||'বাতিল হয়নি, আবার চেষ্টা করুন')})},
 async orSend(){if(OR.busy)return;const d=OR.d;if(!orIn())return;const rows=d.rows.filter(r=>!r.off);if(!rows.length)throw 'কোন বাচ্চা নেবেন তা বেছে নিন';
  const items=rows.map(r=>{const q=Number(en(r.q).replace(/[,\s]/g,''));if(!Number.isInteger(q)||q<ORMIN)throw `${orB(r.b)[1]}: কমপক্ষে ${bn(ORMIN)} পিস অর্ডার দিতে হবে`;if(q>500000)throw orB(r.b)[1]+': পরিমাণ ঠিক করে লিখুন';if(!r.g)throw orB(r.b)[1]+': কোন গ্রেড তা বেছে নিন';const c=(r.c||'').replace(/\s+/g,' ').trim();if(r.o?c.length<2:!ORCO.includes(c))throw orB(r.b)[1]+(r.o?': কোম্পানির নাম লিখুন':': কোন কোম্পানির বাচ্চা তা বেছে নিন');return {b:r.b,q,g:r.g,c}});
  if(!isDate(d.day)||d.day<orDay(1)||d.day>orDay(90))throw 'কত তারিখে বাচ্চা নেবেন তা বেছে নিন';if(!d.dt)throw 'জেলা বেছে নিন';const ph=phAny(d.ph);if(!ph)throw 'সঠিক মোবাইল নম্বর দিন';if(d.ad.trim().length<2)throw 'এলাকা বা ঠিকানা লিখুন';
  OR.busy=true;const b=$('#go');b.disabled=true;b.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
  const r=await orCall({action:'new',cid:d.cid,items,day:d.day,ph,dt:d.dt,ad:d.ad,note:d.note});OR.busy=false;
  if(r.ok){keep('fn_order_ad',d.ad.trim());OR.d=null;if(view==='order')shDone(arr(OR.list)[0],'c');else toast('অর্ডার পাওয়া গেছে, আমরা ফোন করব');return}
  const m=r.error||'অর্ডার গেছে কি না বোঝা যায়নি। আবার চাপুন, একই অর্ডার দুবার হবে না।';if(view==='order'&&b.isConnected){b.disabled=false;b.textContent='অর্ডার দিন';showError(m)}else toast(m)}
});
