// ---------- মেডিসিন প্যাকেজ (owner, 2 Jan 2027: third tab of the chick card on Home) ----------
// Packages by bird / age / number of birds, written by the admin (api/_medshop.js); the order is private, like the chick orders. While the section is off only an admin phone sees it.
// The bird is chosen first, then only its packages are shown (owner, 2 Jan 2027). No antibiotics and no doses here.
const MEDB=[['broiler','ব্রয়লার'],['layer','লেয়ার'],['color','কালার'],['sonali','সোনালী'],['cock','কক'],['desi','দেশি'],['fayoumi','ফাওমি']]; // = BIRDS in api/_medshop.js and the admin panel
const MED_OPEN=['broiler']; // only broiler for now (owner, 2 Jan 2027) = OPEN in api/_medshop.js; old orders still know the other names
const medOne=MED_OPEN.length===1?MED_OPEN[0]:''; // one bird = nothing to choose
const medBn=b=>(MEDB.find(x=>x[0]===b)||['',''])[1];
const medPick=l=>arr(l).filter(x=>/^k-[a-z0-9]{3,16}$/.test(x&&x.id||'')).map(x=>({id:x.id,n:txt(x.n,60),w:txt(x.w,60),b:(Array.isArray(x.b)?x.b:[]).filter(medBn),l:arr(x.l).map(y=>({n:txt(y&&y.n,60),p:pos(y&&y.p),c:pos(y&&y.c)})).filter(y=>y.n)})).filter(x=>x.n&&x.l.length&&x.b.some(b=>MED_OPEN.includes(b)));
SRC.med={u:'/api/gallery?med=1',pick:j=>({on:j.on===true,items:j.on===true?medPick(j.items):[]})};NET.med={data:null,state:'idle',at:0};
{const w=WATCH.home;WATCH.home=()=>[...w(),'med'];EVERY.med=600000}
{const p=LOAD.home;LOAD.home=()=>{p&&p();need('med',{quiet:true})}}
const MO={d:null,list:null,busy:false,adm:null,at:0,home:'',hb:medOne};
const medOff=()=>!(NET.med.data&&NET.med.data.on);
const medL=()=>medOff()?(admOn()&&MO.adm)||[]:NET.med.data.items;
// every medicine has its own price and whole packs are counted by themselves (owner, 2 Jan 2027) = packs() / priceOf() in api/_medshop.js
const medOk=x=>x.l.every(y=>y.p&&y.c);
const medK=(y,n)=>Math.ceil(n/y.c);
const medP=(x,n)=>x.l.reduce((a,y)=>a+medK(y,n)*y.p,0);
const medLines=l=>`<ul class="medq">${l.map(y=>`<li><span>${esc(y.n)}</span>${y.k?`<em>${fmt(y.k)}টি</em><b>৳ ${fmt(y.k*y.p)}</b>`:''}</li>`).join('')}</ul>`;
const medFor=b=>b?medL().filter(x=>x.b.includes(b)):[];
const medBirds=sel=>`<option value="">কোন মুরগির জন্য?</option>${MEDB.filter(b=>MED_OPEN.includes(b[0])&&medFor(b[0]).length).map(b=>`<option value="${b[0]}" ${sel===b[0]?'selected':''}>${b[1]}</option>`).join('')}`;
const medHome=()=>{const l=medFor(MO.hb);return `${medOff()?'<p class="ormin">এখন শুধু আপনি দেখছেন। অ্যাডমিন প্যানেলে দাম বসিয়ে চালু করলে সবাই দেখবে।</p>':''}${medOne?'':`<select id="hmedb" data-change="hmedb" aria-label="কোন মুরগির জন্য">${medBirds(MO.hb)}</select>`}${l.length?`<select id="hmed" data-change="hmed" aria-label="কোন প্যাকেজ নেবেন"><option value="">${medOne?medBn(medOne)+' মুরগির প্যাকেজ':'কোন প্যাকেজ নেবেন?'}</option>${l.map(x=>`<option value="${x.id}" ${MO.home===x.id?'selected':''}>${esc(x.n)}</option>`).join('')}</select>`:''}<button class="btn gold" data-act="medHome">অর্ডার দিন</button>`};
// an admin phone asks for the list that is not public yet
{const p0=PART.home;PART.home=()=>{p0();if(admOn()&&medOff()&&NET.med.state==='ok'&&Date.now()-MO.at>60000){MO.at=Date.now();medCall({action:'mine'}).then(()=>{if(view==='home'&&!['hob','hmed','hmedb'].includes((document.activeElement||{}).id))fill('#homeChick',chHome())})}}}
const medBlank=()=>{const o=orBlank();return {cid:o.cid,b:medOne,q:'',sel:{},ph:o.ph,dt:o.dt,ad:o.ad,note:''}};
// the farmer types how many birds he has (owner, 2 Jan 2027); every price on the screen is for that number. 0 = nothing usable typed
const medN=()=>{const n=Number(en(MO.d.q).replace(/[,\s]/g,''));return Number.isInteger(n)&&n>0&&n<=100000?n:0};
const medSel=()=>{const n=medN();return n?medFor(MO.d.b).filter(x=>MO.d.sel[x.id]&&medOk(x)):[]};
const medSumN=()=>medSel().reduce((a,x)=>a+medP(x,medN()),0);
const medRows=()=>{const n=medN()||1000;return medFor(MO.d.b).map(x=>{const ok=medOk(x),on=!!MO.d.sel[x.id]&&ok;return `<div class="card medbox${on?' on':''}"><div class="medt">${img('pill')}<span><b>${esc(x.n)}</b>${x.w?`<small>${esc(x.w)}</small>`:''}</span></div>${medLines(x.l.map(y=>ok?{...y,k:medK(y,n)}:y))}<div class="medpr"><span>${fmt(n)} মুরগির জন্য<b>${ok?'৳ '+fmt(medP(x,n)):'দাম বসেনি'}</b></span><button class="${on?'on':''}" data-act="medPick" data-id="${x.id}" aria-pressed="${on}" ${ok?'':'disabled'}>${on?'✓ নিচ্ছি':'নেব'}</button></div></div>`}).join('')};
const medTotal=()=>{const n=medSumN();return n?`<span>মোট দাম</span><b>৳ ${fmt(n)}</b>`:''};
const medCard=o=>{const s=ORST[o.st]||ORST.new;return `<div class="card orc"><div class="lrow"><b>${medBn(o.b)?medBn(o.b)+' · ':''}${dayClock(o.t)}</b><em class="orst ${s[1]}">${s[0]}</em></div>${o.items.map(x=>`<div class="orit">${img('pill')}<span>${esc(x.n)}<small>${fmt(x.c)} মুরগির জন্য${x.k>1?` · ${bn(x.k)}টি`:''}</small></span><b>৳ ${fmt(x.p*x.k)}</b></div>${Array.isArray(x.l)?medLines(x.l):''}`).join('')}${o.items.length>1?`<small>মোট ৳ ${fmt(o.sum)}</small>`:''}<small>${esc([o.ad,o.dt].filter(Boolean).join(', '))}</small>${o.st==='new'?`<button class="see orx" data-act="medCancel" data-id="${o.id}">অর্ডার বাতিল করুন</button>`:''}</div>`};
const medMine=()=>MO.list&&MO.list.length?`<h2>আমার অর্ডার</h2>${MO.list.slice(0,30).map(medCard).join('')}`:'';
const medForm=()=>{const d=MO.d;return `<div class="card"><div class="grid2"><div><label for="o-dt" style="margin-top:0">জেলা *</label><select id="o-dt" data-change="mdf" data-k="dt">${districtOptions(d.dt,'জেলা বেছে নিন')}</select></div><div><label for="o-ph" style="margin-top:0">মোবাইল নম্বর *</label><input id="o-ph" type="tel" maxlength="20" data-input="mdf" data-k="ph" value="${esc(d.ph)}" placeholder="01XXXXXXXXX"></div></div>
 <label for="o-ad">এলাকা বা খামারের ঠিকানা *</label><input id="o-ad" maxlength="100" data-input="mdf" data-k="ad" value="${esc(d.ad)}" placeholder="থানা, বাজার বা গ্রাম">
 <label for="o-note">আর কিছু বলার থাকলে</label><textarea id="o-note" class="plain" maxlength="300" data-input="mdf" data-k="note">${esc(d.note)}</textarea></div>
 <p class="ornote">মুরগি অসুস্থ হলে আগে পশু চিকিৎসক দেখান। এগুলো রোগের চিকিৎসা নয়।</p><div class="card medsum" id="medsum">${medTotal()}</div><div id="err" class="card warn" hidden role="alert"></div><button class="btn gold" data-act="medSend" id="go">অর্ডার দিন</button>`};
const medKey=()=>medL().length?'y':NET.med.state;
V.medo=()=>{if(!MO.d)MO.d=medBlank();MO.key=medKey();const l=medL();return head('মেডিসিন প্যাকেজ','pill','home')+`<main>${l.length?`<div class="card">${medOne?'':`<label for="m-b" style="margin-top:0">কোন মুরগির জন্য? *</label><select id="m-b" data-change="medb">${medBirds(MO.d.b)}</select>`}<div id="medq" ${MO.d.b?'':'hidden'}><label for="m-n" ${medOne?'style="margin-top:0"':''}>কয়টা ${medOne?medBn(medOne)+' ':''}মুরগি? *</label><input id="m-n" data-input="medq" inputmode="numeric" maxlength="9" value="${esc(MO.d.q)}" placeholder="যেমন: ৭৫০"></div></div><div id="medrows" class="stack">${medRows()}</div><div id="medform" class="stack" ${MO.d.b?'':'hidden'}>${medForm()}</div>`:NET.med.state==='ok'?empty('pill','এখন কোনো প্যাকেজ নেই'):status('med','প্যাকেজ')}<div id="medmine" class="stack">${medMine()}</div></main>`};
// only what the farmer does not type in is painted again; the list arriving late draws the whole screen once
PART.medo=()=>{if(!MO.d)return;if(MO.key!==medKey())return render();if($('#medrows')){fill('#medrows',medRows());fill('#medsum',medTotal())}fill('#medmine',medMine())};
async function medCall(b){const a=dmAuth();if(!a)return {ok:false,error:'আগে প্রোফাইলে লগইন করুন'};const r=await postJSON('/api/gallery?med=1',{...b,gid:a.id,gauth:a.auth},20000);
 if(r.ok&&Array.isArray(r.items))MO.list=r.items.filter(o=>o&&Array.isArray(o.items));if(r.shop){if(r.code==='SHOP'&&!medOff())NET.med.data={on:r.shop.on===true,items:medPick(r.shop.items)};else if(r.code!=='SHOP')MO.adm=medPick(r.shop.items)}return r}
LOAD.medo=async()=>{need('med');if(!dmAuth())return;const had=medL().length;await medCall({action:'mine'});if(view!=='medo')return;if(!had!==!medL().length)render();else fill('#medmine',medMine())};
Object.assign(INPUT,{medq(el){if(!MO.d)return;MO.d.q=el.value;fill('#medrows',medRows());fill('#medsum',medTotal())},mdf(el){if(MO.d)MO.d[el.dataset.k]=el.value}});
Object.assign(CHANGE,{hmedb(el){MO.hb=el.value;if(!medFor(MO.hb).some(x=>x.id===MO.home))MO.home='';el.blur();fill('#homeChick',chHome())},medb(el){if(!MO.d)return;MO.d.b=el.value;for(const k in MO.d.sel)if(!medFor(MO.d.b).some(x=>x.id===k))delete MO.d.sel[k];for(const q of ['#medform','#medq']){const f=$(q);if(f)f.hidden=!MO.d.b}PART.medo()},hmed(el){MO.home=el.value;el.blur()},mdf(el){if(MO.d)MO.d[el.dataset.k]=el.value}});
Object.assign(A,{
 medHome(){if(!orIn())return;const b=MO.hb,x=medFor(b).find(y=>y.id===MO.home);MO.hb=MO.home='';if(!MO.d)MO.d=medBlank();if(b&&MO.d.b!==b){MO.d.b=b;MO.d.sel={}}if(x&&medOk(x))MO.d.sel[x.id]=1;go('medo')},
 medMine(){if(!orIn())return;go('medo');medCall({action:'mine'}).then(r=>{if(view!=='medo')return;fill('#medmine',medMine());if(r.ok&&!MO.list.length)toast('এখনো কোনো অর্ডার দেননি');const m=$('#medmine');if(m&&m.firstChild)m.scrollIntoView({block:'start'})})},
 medPick(e){const s=MO.d.sel,id=e.dataset.id;if(s[id])delete s[id];else s[id]=1;PART.medo();if(s[id]&&!medN()){const q=$('#m-n');if(q){q.scrollIntoView({block:'center'});q.focus()}toast('কয়টা মুরগি আছে তা লিখুন')}},
 medCancel(e){const id=e.dataset.id;if(confirmKey!=='md'+id)return askYesNo('md'+id,{title:'অর্ডার বাতিল করবেন?',text:'এই অর্ডারটি আর পাঠানো হবে না।',yes:'বাতিল করুন',no:'না, থাকুন',danger:true},()=>A.medCancel(e));confirmKey=null;
  medCall({action:'cancel',id}).then(r=>{if(view==='medo')fill('#medmine',medMine());toast(r.ok?'অর্ডার বাতিল হয়েছে':r.error||'বাতিল হয়নি, আবার চেষ্টা করুন')})},
 async medSend(){if(MO.busy)return;const d=MO.d;if(!orIn())return;if(!d.b)throw 'কোন মুরগির জন্য তা বেছে নিন';const n=medN();if(!n)throw 'কয়টা মুরগি আছে তা লিখুন';const l=medSel();if(!l.length)throw 'কোন প্যাকেজ নেবেন তা বেছে নিন';
  if(!d.dt)throw 'জেলা বেছে নিন';const ph=phAny(d.ph);if(!ph)throw 'সঠিক মোবাইল নম্বর দিন';if(d.ad.trim().length<2)throw 'এলাকা বা ঠিকানা লিখুন';
  MO.busy=true;const b=$('#go');b.disabled=true;b.textContent='পাঠানো হচ্ছে…';$('#err').hidden=true;
  const r=await medCall({action:'new',cid:d.cid,b:d.b,n,items:l.map(x=>({id:x.id})),sum:medSumN(),ph,dt:d.dt,ad:d.ad,note:d.note});MO.busy=false;
  if(r.ok){keep('fn_order_ad',d.ad.trim());MO.d=null;if(view==='medo'){render();$('#medmine').scrollIntoView({block:'start'})}toast('অর্ডার পাওয়া গেছে, আমরা ফোন করব');return}
  const m=r.error||'অর্ডার গেছে কি না বোঝা যায়নি। আবার চাপুন, একই অর্ডার দুবার হবে না।';if(view!=='medo')return toast(m);if(r.code==='SHOP')render();const g=$('#go');if(g){g.disabled=false;g.textContent='অর্ডার দিন';showError(m)}else toast(m)}
});
