// ---------- আপনার জেলা (owner, 1 Jan 2027): one box on Home for a phone whose district is not known yet; GPS or the list ----------
// The position stays on the phone: it is compared here with the district borders (/zilla.json, read only after the tap) and then forgotten;
// only the name of the district is kept (setDistrict). The Play app asks the phone itself from v30 (FNApp.askLocation -> window.fnLocation); up to v29 only the list is offered.
const LOC={st:'',err:'',d:'',into:''};
const locGps=()=>'geolocation' in navigator&&window.isSecureContext&&(!window.FNApp||typeof FNApp.askLocation==='function');
let locMap=null;
async function locBorders(){if(locMap)return locMap;const r=await fetch('/zilla.json');if(!r.ok)throw 0;const j=await r.json(),o={};
 for(const k of DISTRICTS){o[k]=arr(j[k]).map(l=>{let x=0,y=0;const p=[];for(let i=0;i+1<l.length;i+=2){x+=l[i];y+=l[i+1];p.push([x,y])}return p})}
 if(!o['ঢাকা'].length)throw 0;return locMap=o}
// the district of a point; just outside every border (coast, rivers, simplified lines): the nearest one within about 8 km; else '' (abroad)
function locFind(o,lat,lon){const x=lon*1000,y=lat*1000;let best='',far=75*75;
 for(const k in o){let c=false;for(const r of o[k])for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}if(c)return k}
 for(const k in o)for(const r of o[k])for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j],u=b[0]-a[0],v=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v)/(u*u+v*v||1))),d=(x-a[0]-t*u)**2+(y-a[1]-t*v)**2;if(d<far){far=d;best=k}}
 return best}
const locPos=()=>window.FNApp?new Promise((ok,no)=>{const t=setTimeout(()=>{window.fnLocation=null;no({code:3})},60000); // the phone's permission question may stay open for a while
  window.fnLocation=(latitude,longitude,code)=>{clearTimeout(t);window.fnLocation=null;code?no({code}):ok({latitude,longitude})};FNApp.askLocation()}):new Promise((ok,no)=>{const t=setTimeout(()=>no({code:3}),20000);navigator.geolocation.getCurrentPosition(p=>{clearTimeout(t);ok(p.coords)},e=>{clearTimeout(t);no(e)},{enableHighAccuracy:true,timeout:18000,maximumAge:600000})});
// -> the district, or throws a sentence to show
async function locAsk(){let c;const map=locBorders();map.catch(()=>{});
 try{c=await locPos()}catch(e){throw e&&e.code===1?'লোকেশনের অনুমতি পাওয়া যায়নি।':'লোকেশন পাওয়া যায়নি। ফোনের Location চালু আছে কিনা দেখুন।'}
 if(c.accuracy>25000)throw 'লোকেশন ঠিকমতো পাওয়া যায়নি।';
 let o;try{o=await map}catch(e){throw 'নেট বা সার্ভারে সমস্যা।'}
 const d=locFind(o,c.latitude,c.longitude);if(!d)throw 'আপনি বাংলাদেশের বাইরে আছেন মনে হচ্ছে।';return d}
const LPIN='<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 2a7.500 7.500 0 0 0-7.500 7.500C4.500 15 12 22 12 22s7.500-7 7.500-12.500A7.500 7.500 0 0 0 12 2zm0 10.200a2.700 2.700 0 1 1 0-5.400 2.700 2.700 0 0 1 0 5.400z"/></svg>';
const LGPS='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="2.500" fill="currentColor"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3"/></svg>',LLST='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2.500"/><path d="M8 9h.01M8 12h.01M8 15h.01M11 9h5M11 12h5M11 15h5"/></svg>';
function locPaint(){const b=document.getElementById('locbox');if(!b)return;const g=locGps(),wait=LOC.st==='wait',list=LOC.st==='list'||!g;
 const body=LOC.st==='found'?`<p>আপনার জেলা</p><strong class="locd">${esc(LOC.d)}</strong><button class="locb" data-act="locYes">হ্যাঁ, ঠিক আছে</button><button class="locb ln" data-act="locList">${LLST}অন্য জেলা বাছুন</button>`
  :`<p>জেলা দিলে রেট, কেনা-বেচা ও অর্ডারে আপনার এলাকা নিজে থেকেই বসে যাবে।</p>${LOC.err?`<p class="locerr" role="alert">${esc(LOC.err)}</p>`:''}${g?`<button class="locb" data-act="locGps" ${wait?'disabled':''}>${wait?'<span class="lgspin sm"></span>খোঁজা হচ্ছে…':LGPS+'GPS দিয়ে শনাক্ত করুন'}</button>`:''}${list?`<select id="locSel" aria-label="জেলা">${districtOptions(LOC.d,'জেলা বাছুন')}</select><button class="locb ${g?'ln':''}" data-act="locSave">সেভ করুন</button>`:`<button class="locb ln" data-act="locList" ${wait?'disabled':''}>${LLST}তালিকা থেকে জেলা বাছুন</button>`}`;
 b.innerHTML=`<div class="loccard"><div class="lochd">${LPIN}<h3>আপনার জেলা দিন</h3></div>${body}<button class="loclater" data-act="locX">এখন না</button></div>`}
function locOpen(){if(document.getElementById('locbox'))return;Object.assign(LOC,{st:'',err:'',d:''});const d=document.createElement('div');d.id='locbox';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','আপনার জেলা দিন');document.body.appendChild(d);locPaint()}
function locClose(){const d=document.getElementById('locbox');if(d)d.remove()}
function locKeep(d){setDistrict(d);locClose();toast(d+' সেভ হয়েছে ✅');if(PART[view])PART[view]()}
Object.assign(A,{
 async locGps(){if(LOC.st==='wait')return;LOC.st='wait';LOC.err='';locPaint();try{LOC.d=await locAsk();LOC.st='found'}catch(e){LOC.err=typeof e==='string'?e+' তালিকা থেকে বাছুন।':'তালিকা থেকে বাছুন।';LOC.st='list'}locPaint()},
 locList(){LOC.st='list';LOC.err='';locPaint()},
 locYes(){locKeep(LOC.d)},
 locSave(){const d=$('#locSel').value;if(!DISTRICTS.includes(d))throw 'জেলা বাছুন';locKeep(d)},
 locX(){keep('fn_loc_ask',Date.now());locClose()},
 // the profile form: fills its own district box
 async pfGps(){const b=$('#pfGpsB');if(!b||b.disabled)return;b.disabled=true;const old=b.innerHTML;b.innerHTML='<span class="lgspin sm"></span>খোঁজা হচ্ছে…';
  try{const d=await locAsk(),s=$('#pfDist');if(s&&$('#pfCtry').value==='বাংলাদেশ'){s.value=d;pfChk();toast('আপনার জেলা: '+d)}}catch(e){toast(typeof e==='string'?e+' তালিকা থেকে বাছুন।':'তালিকা থেকে বাছুন।')}
  const n=$('#pfGpsB');if(n){n.disabled=false;n.innerHTML=old}}});
const pfGpsBtn=c=>c==='বাংলাদেশ'&&locGps()?`<button type="button" class="pfgps" id="pfGpsB" data-act="pfGps">${LGPS}GPS দিয়ে জেলা বসান</button>`:'';
// Home only, nothing else open, no district known (a profile always has one), "এখন না" = not again for 7 days
function locTry(){try{if(myDistrict()||(PF.local&&PF.local.dt)||Date.now()-Number(store('fn_loc_ask',0))<7*864e5)return;
 if(!raFree()||document.querySelector('#locbox,#iosbox'))return setTimeout(locTry,4000);locOpen()}catch(e){}}
setTimeout(locTry,2500);
pbStart(); // a link to a paid book (paidbook.js)
