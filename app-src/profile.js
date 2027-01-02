// ---------- প্রোফাইল: নাম + মোবাইল নম্বর + নিজের পিন ----------
// api/_profile.js. The PIN and the data key never leave the phone in clear: the phone derives an auth token from phone+PIN and a
// random data key K that encrypts the accounts (same AES-GCM packing as the code backup). K is stored wrapped by the PIN and by a
// recovery code. The mobile number itself is not stored on the server, only a one-way id.
const PF={v:{name:'',phone:'',rec:''},mode:'menu',type:'',busy:false,err:'',rec:'',g:null,gw:0,gb:0,gcfg:null,local:null,at:0,state:'idle',timer:0,busyPush:false};
try{PF.local=JSON.parse(localStorage.getItem('fn_pf')||'null');PF.at=Number(localStorage.getItem('fn_pf_at'))||0}catch(e){}
if(PF.local&&!(PF.local.id&&PF.local.auth&&PF.local.k))PF.local=null;
const PF_TYPES=[['farmer','🧑‍🌾','খামারি','নিজের খামারের হিসাব'],['dealer','🏪','ডিলার / ব্যবসায়ী','DOC ও বিক্রির হিসাব'],['paikar','🚚','পাইকার','রেডি মুরগি ও ডিমের কেনাবেচা'],['company','🏢','কোম্পানির প্রতিনিধি','রেট ও ডিলার যোগাযোগ'],['vet','🩺','পশু চিকিৎসক','রোগ শনাক্তকরণ ও পরামর্শ'],['visitor','👀','ভিজিটর','শুধু দেখতে ও জানতে']];
const PF_LAB=Object.fromEntries(PF_TYPES.map(x=>[x[0],x[2]]));
const pfPhone=s=>{const m=en(s).replace(/\D/g,'').replace(/^88/,'');return /^01[3-9]\d{8}$/.test(m)?m:''};
const pfPin=s=>{const p=en(s).replace(/\D/g,'');return p};
const pfWeak=p=>/^(\d)\1+$/.test(p)||'0123456789'.includes(p)||'9876543210'.includes(p)||['1212','1122','2580','0852'].includes(p);
const pfSha=async s=>cbHex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
const pfBits=async(pass,salt)=>{const te=new TextEncoder(),base=await crypto.subtle.importKey('raw',te.encode(pass),'PBKDF2',false,['deriveBits']);
 return cbHex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:te.encode(salt),iterations:200000,hash:'SHA-256'},base,256)))};
const pfKey=async(pass,salt)=>{const te=new TextEncoder(),base=await crypto.subtle.importKey('raw',te.encode(pass),'PBKDF2',false,['deriveKey']);
 return crypto.subtle.deriveKey({name:'PBKDF2',salt:te.encode(salt),iterations:200000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])};
const pfId=async phone=>(await pfSha('fn-pf-id-v1:'+phone)).slice(0,32);
async function pfWrap(raw,key){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,raw)),all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);return cbB64(all)}
async function pfUnwrap(s,key){const all=cbUn64(s);return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:all.subarray(0,12)},key,all.subarray(12)))}
const pfData=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
const pfRecNew=()=>{const r=crypto.getRandomValues(new Uint8Array(10));return Array.from(r,x=>CB_ALPHA[x%CB_ALPHA.length]).join('')};
const pfRecFmt=c=>c.slice(0,5)+'-'+c.slice(5);
const pfSave=l=>{PF.local=l;try{if(!l)for(const k of ['fn_gpic','fn_dir_t','fn_dir_tq'])localStorage.removeItem(k);if(l&&l.dt&&typeof DISTRICTS!=='undefined'&&DISTRICTS.includes(l.dt)){localStorage.setItem('fn_my_district',l.dt);localStorage.setItem('fn_report_district',l.dt)}else if(l&&l.dt){localStorage.removeItem('fn_my_district');localStorage.removeItem('fn_report_district')}if(l&&l.ph&&l.name)localStorage.setItem('fn_fb_contact',JSON.stringify({n:l.name,p:l.ph}))}catch(e){}if(l){setTimeout(avSend,1500);setTimeout(dmLogin,1200)}else try{localStorage.removeItem('fn_av_off');localStorage.removeItem('fn_av_sent')}catch(e){}try{if(l)localStorage.setItem('fn_pf',JSON.stringify(l));else{dmTopic('');admDrop();localStorage.removeItem('fn_adm');localStorage.removeItem('fn_pf');localStorage.removeItem('fn_pf_at');localStorage.removeItem('fn_pf_hash')}}catch(e){}};
const pfErr=r=>r.status===403?(PF.g=null,PF.mode='menu','Google লগইনের সময় পেরিয়ে গেছে। আবার Google দিয়ে ঢুকুন।'):r.status===423?`অনেকবার ভুল হয়েছে। প্রায় ${bn(r.wait||15)} মিনিট পরে আবার চেষ্টা করুন।`:r.status===401?`ভুল পিন বা কোড।${r.left>0?' আর '+bn(r.left)+'বার ভুল করলে কিছুক্ষণ বন্ধ থাকবে।':''}`:r.status===404?'এই নম্বরে কোনো প্রোফাইল পাওয়া যায়নি।':r.status===429?'অনেকবার চেষ্টা হয়েছে, একটু পরে আবার করুন।':'এখন নেট বা সার্ভারে সমস্যা। একটু পরে আবার চেষ্টা করুন।';
const PFU='/api/rate-submissions?pf=1',GLU='/api/rate-submissions?gl=1';
// Google sign-in (api/_google.js): the server answers the Google URL, this phone's browser opens it, then we poll for {id,name,ticket}.
// A Google profile uses its id ("g-…") where a phone profile uses the number, so the salts below work unchanged.
const pfPh=()=>PF.g?`<div class="cbnote" style="background:#e8f5e9;color:#1b5e20">✅ Google দিয়ে যাচাই হয়েছে${PF.g.name?': '+esc(PF.g.name):''}<br><button class="btn line" data-act="pfGCancel" style="margin-top:6px">বাতিল</button></div>`:`<div class="cbnote">প্রথমে Google দিয়ে ঢুকুন।</div>`;
const pfGBtn=()=>PF.gcfg!==true?'':PF.gw?`<div class="cbnote" style="background:#fff8e1;color:#5d4037;margin-top:10px">⏳ Google-এর পেজে লগইন শেষ করে এখানে ফিরে আসুন। নিজে নিজে এগোবে…<br><button class="btn line" data-act="pfGCancel" style="margin-top:6px">বাদ দিন</button></div>`:`<button class="btn" data-act="pfGoogle" style="margin-top:8px">🇬 Google দিয়ে খুলুন / ঢুকুন</button>`;
function pfGLoad(){if(PF.gcfg!==null&&PF.gcfg!=='err'||PF.gl)return;PF.gl=1;PF.gcfg=null;postJSON(GLU,{action:'cfg'},8000).then(r=>{PF.gl=0;PF.gcfg=r&&r.ok?!!r.enabled:'err';if(r&&r.cid){PF.cid=r.cid;try{if(PF.nat!==0&&window.FNApp&&typeof FNApp.appVersion==='function'&&FNApp.appVersion()>=29)PF.nat=1}catch(e){}}if(view==='profile')render();if(!LG.p)glResume()}).catch(()=>{PF.gl=0;PF.gcfg='err';if(view==='profile')render()})}
// APK 24+: Google's own account sheet over the app (FNApp.googleSignIn); the APK answers through window.fnGoogleNative(token|'', err)
// A sign-in that was started but whose page got reloaded (phone short on memory while Google was open) is finished
// from the saved verifier instead of showing the login screen again.
const glKeep=v=>{try{localStorage.setItem('fn_gl_v',JSON.stringify({v,t:Date.now()}))}catch(e){}};
const glDrop=()=>{try{localStorage.removeItem('fn_gl_v')}catch(e){}};
function glResume(){if(PF.local||PF.gw||PF.gcfg!==true)return;let o=null;try{o=JSON.parse(localStorage.getItem('fn_gl_v')||'null')}catch(e){}
 if(!o||!o.v||Date.now()-o.t>300000){glDrop();return}PF.gb=1;PF.gw=1;render();pfGPoll(o.v,o.t)}
// what this phone last had in step with the cloud: {id, t = the server's time of that copy}. Logging in again must never replace newer accounts on the phone by an older copy.
const pfLast=()=>{try{return JSON.parse(localStorage.getItem('fn_pf_last')||'null')}catch(e){return null}};
const pfMark=(id,t)=>{PF.at=Date.now();PF.state='ok';try{localStorage.setItem('fn_pf_last',JSON.stringify({id,t}));localStorage.setItem('fn_pf_at',String(PF.at))}catch(e){}};
const pfSt=()=>`<p class="cbst">${PF.state==='busy'?'⏳ সেভ হচ্ছে…':PF.state==='fail'?'⚠️ নেট পেলে নিজে সেভ হবে':PF.state==='authbad'?'⚠️ আবার লগইন করতে হবে':PF.at?'✅ শেষ সেভ: '+cbWhen(PF.at):cbHasData()?'⏳ একটু পরে সেভ হবে':'✅ চালু আছে'}</p>${PF.state==='authbad'?'<button class="btn gold" data-act="pfRe">লগইন করুন</button>':''}`;
async function pfGDone(g){try{if(g.pic)localStorage.setItem('fn_gpic',g.pic)}catch(e){}const x=await postJSON(PFU,{action:'gin',id:g.id,ticket:g.ticket},15000);if(!x.ok)throw 0;glDrop();PF.gw=0;PF.gb=0;PF.err='';
 if(x.exists&&!x.pin){try{if(x.adm===1)localStorage.setItem('fn_adm',g.id);else localStorage.removeItem('fn_adm')}catch(e){}const ls=pfLast(),mine=(cbHasData()||pfEmptied())&&!!ls&&ls.id===g.id&&ls.t>=(x.t||0);let d=null;try{if(x.b&&!mine){d=await cbUnpack(x.b,await pfData(cbUn64(x.k)));repair(d);if(!valid(d))d=null}}catch(e){d=null}
  const unread=!!x.b&&!mine&&!d;try{localStorage.removeItem('fn_pf_hash');if(unread)localStorage.setItem('fn_pf_keep','1');else localStorage.removeItem('fn_pf_keep')}catch(e){}PF.g=null;await pfFinish({id:g.id,name:x.name,type:x.type,ph:x.ph||'',dt:x.dt||'',ls:x.ls?1:0,cl:x.cl?1:0,auth:x.auth,k:x.k},d,d?'হিসাব ফিরে এসেছে ✅':unread?'আগের হিসাব খোলা গেল না, কপি রাখা আছে':'স্বাগতম ✅');if(d){pfMark(g.id,x.t||0);try{localStorage.setItem('fn_pf_hash',cbSig())}catch(e){}}else if(cbHasData()||pfEmptied())pfPush(true);go('home');return}
 PF.g=g;PF.v.name=g.name;PF.mode=x.exists?'login':'new';if(view!=='profile')go('profile');else render()}
window.fnGoogleNative=async(tok,err)=>{if(!PF.gb)return;
 if(!tok){PF.gb=0;PF.gw=0;render();PF.nat=0;if(err==='cancel')return toast('লগইন হয়নি, আবার চাপুন');try{localStorage.setItem('fn_gl_err',String(err).slice(0,200))}catch(e){}return A.pfGoogle()}
 try{const r=await postJSON(GLU,{action:'native',token:tok},15000);if(!r.ok||!r.id||!r.ticket)throw 0;await pfGDone({id:r.id,name:r.name||'',pic:r.pic||'',ticket:r.ticket})}
 catch(e){PF.gb=0;PF.gw=0;render();toast('Google লগইন যাচাই হয়নি, আবার চেষ্টা করুন')}};
async function pfGPoll(v,t0){if(!PF.gw)return;if(Date.now()-t0>300000){glDrop();PF.gw=0;PF.gb=0;if(view==='profile')render();return toast('Google লগইন শেষ হয়নি, আবার চেষ্টা করুন')}
 try{const r=await postJSON(GLU,{action:'poll',v},12000);
  if(!PF.gw)return;if(r.ok&&r.id&&r.ticket){await pfGDone({id:r.id,name:r.name||'',pic:r.pic||'',ticket:r.ticket});return}
 }catch(e){}
 setTimeout(()=>pfGPoll(v,t0),2500)}
// quiet upload of the accounts, same rules as the code backup (batched, only when changed)
// the farmer deleted his last batch himself: the empty account must reach the cloud too, or the next login brings the batch back
function pfEmptied(set){try{if(set)localStorage.setItem('fn_pf_empty','1');return !cbHasData()&&localStorage.getItem('fn_pf_empty')==='1'}catch(e){return false}}
function pfDirty(){if(!PF.local||locked)return;clearTimeout(PF.timer);PF.timer=setTimeout(()=>pfPush(false),Math.max(25000,PF.at+CB_GAP-Date.now()))}
async function pfPush(force){const l=PF.local;if(PF.state==='authbad')return false;if(!l||PF.busyPush||locked||!cbSupported())return false;if(!cbHasData()&&!force&&!pfEmptied())return false;
 const sig=cbSig();let h='';try{h=localStorage.getItem('fn_pf_hash')||''}catch(e){}if(!force&&sig===h)return true;PF.busyPush=true;PF.state='busy';
 try{const b=await cbPack(db,await pfData(cbUn64(l.k)));let kp=false;try{kp=localStorage.getItem('fn_pf_keep')==='1'}catch(e){}const r=await postJSON(PFU,{action:'put',id:l.id,auth:l.auth,b,...(kp?{keep:1}:{})},20000);
  if(!r.ok){if(r.status===401||r.status===404){PF.state='authbad';return false}throw 0}
  pfMark(l.id,r.t||0);try{localStorage.setItem('fn_pf_hash',sig);localStorage.removeItem('fn_pf_keep');if(sig===cbSig())localStorage.removeItem('fn_pf_empty')}catch(e){}return true
 }catch(e){PF.state='fail';clearTimeout(PF.timer);PF.timer=setTimeout(()=>pfPush(false),120000);return false}
 finally{PF.busyPush=false;if(view==='profile'&&PF.mode==='menu')render();else if(view==='backup')fill('#cbBox',cbCard())}}
// before a logout (profile screen and side menu): the last entries go up first, at most 8 s
async function pfFlush(){if(!PF.local||!cbHasData()&&!pfEmptied())return;toast('হিসাব সেভ হচ্ছে…');await Promise.race([pfPush(!pfLast()),new Promise(r=>setTimeout(r,8000))])}
setTimeout(()=>{if(PF.local&&(cbHasData()||pfEmptied()))pfPush(false)},9000);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&PF.local&&Date.now()-PF.at>10000)pfPush(false)});
window.addEventListener('online',()=>{if(PF.local&&PF.state==='fail')pfPush(false)});
const PFV={pfName:'name',pfPhone:'phone',pfRec:'rec',pfMob:'mob',pfCc:'cc',pfDist:'dist',pfCtry:'ctry'};
const pfInp=(id,l,ph,extra='')=>{const i=`<input id="${id}" placeholder="${ph}" autocomplete="off" value="${esc(PFV[id]?(PF.v[PFV[id]]||''):'')}" ${extra}>`;return `<label for="${id}">${l}</label>`+(/type="password"/.test(extra)?`<div class="pwrap">${i}<button type="button" class="pweye" data-act="pfEye" data-id="${id}" aria-label="পিন দেখুন">👁</button></div>`:i)};
const pfKeep=()=>{for(const [id,k] of Object.entries(PFV)){const e=$('#'+id);if(e)PF.v[k]=e.value}};
const pfNote=m=>`<div class="cbnote" role="alert">${m}</div>`;
// New-profile form, design "B" the owner picked (5 Dec 2026): dark curved header, white card with the Google initial on top,
// role chips (.pft kept for pfPick), floating-label fields, PINs side by side, one main button. Shown without the normal top bar.
const pfF=(id,l,extra='',eye=false)=>`<div class="pfbf"><span>${l}</span><input id="${id}" autocomplete="off" value="${esc(PFV[id]?PF.v[PFV[id]]:'')}" ${extra}>${eye?`<button type="button" class="pweye" data-act="pfEye" data-id="${id}" aria-label="পিন দেখুন">👁</button>`:''}</div>`;
// mobile number with the country code in front (Bangladesh first); a saved number is split back into the two parts
const pfMobF=(cur)=>{let cc=PF.v.cc,num=PF.v.mob||'';if(cur&&!num){const c=cur[0]==='+'?PH_CC.filter(x=>cur.startsWith('+'+x[0])).sort((a,b)=>b[0].length-a[0].length)[0]:PH_CC[0];cc=c?c[0]:'';num=c&&cur[0]==='+'?cur.slice(c[0].length+1):cur}if(cc==null)cc='88';
 return `<div class="pfbf pfmob"><span>মোবাইল নম্বর</span><select id="pfCc" aria-label="দেশের কোড" onchange="pfCcSet()">${PH_CC.map(x=>`<option value="${x[0]}" ${x[0]===cc?'selected':''}>${x[1]} (+${x[0]})</option>`).join('')}<option value="" ${cc===''?'selected':''}>অন্য দেশ</option></select><b class="pfcc" id="pfCcT" aria-hidden="true">${cc?'+'+cc:'+'}</b><input id="pfMob" autocomplete="off" inputmode="tel" maxlength="20" placeholder="${pfMobPh(cc)}" value="${esc(num)}" aria-label="মোবাইল নম্বর" oninput="pfChk()"><i class="pfok" aria-hidden="true">✓</i></div>`};
const pfMobPh=cc=>cc==='88'?'01XXXXXXXXX':cc?'মোবাইল নম্বর':'দেশের কোড সহ নম্বর';
const pfMobV=()=>phAny(($('#pfMob')||{}).value||'',($('#pfCc')||{value:'88'}).value);
const pfMobErr=()=>($('#pfCc')||{value:'88'}).value==='88'?'মোবাইল নম্বর ঠিক নেই (১১ সংখ্যা, ০১ দিয়ে শুরু)।':'মোবাইল নম্বর ঠিক নেই। দেশ আর নম্বর মিলিয়ে দেখুন।';
const pfDial=c=>c==='বাংলাদেশ'?'88':(GEOBY[c]||['','',''])[2];
// another country: its phone code goes in front of the number (a complete Bangladeshi number stays: many people abroad keep theirs; any other number is emptied, it would get a wrong code) and its states come into the next list
window.pfCtrySet=()=>{const c=$('#pfCtry').value,d=pfDial(c),m=$('#pfMob'),known=PH_CC.some(x=>x[0]===d);$('#pfDistW').innerHTML=pfRegF(c,'');
 if((m.value&&$('#pfCc').value==='88'&&pfMobV())||$('#pfCc').value===d)return pfChk();m.value=known?'':d;$('#pfCc').value=known?d:'';pfCcSet()};
window.pfCcSet=()=>{const c=$('#pfCc').value;$('#pfCcT').textContent='+'+c;$('#pfMob').placeholder=pfMobPh(c);pfChk()};
const pfRegF=(c,r)=>{const l=c==='বাংলাদেশ'?'জেলা':'রাজ্য / প্রদেশ';return GEOBY[c]&&!GEOBY[c][3]?'':`<div class="pfbf"><span>${l}</span><select id="pfDist" aria-label="${l}" onchange="pfChk()">${geoRegions(c,r)}</select><i class="pfok" aria-hidden="true">✓</i></div>${pfGpsBtn(c)}`};
const pfDistF=(cur)=>{const [c0,r0]=geoSplit(cur),c=PF.v.ctry||c0||'বাংলাদেশ',r=PF.v.ctry?PF.v.dist||'':r0;
 return `<div class="pfbf vok"><span>দেশ</span><select id="pfCtry" aria-label="দেশ" onchange="pfCtrySet()">${geoCountries(c)}</select><i class="pfok" aria-hidden="true">✓</i></div><div id="pfDistW">${pfRegF(c,r)}</div>`};
const pfDistV=()=>geoJoin(($('#pfCtry')||{}).value||'',($('#pfDist')||{}).value||'');
const pfDistErr=()=>($('#pfCtry')||{}).value==='বাংলাদেশ'?'তালিকা থেকে আপনার জেলা বেছে নিন।':'তালিকা থেকে আপনার রাজ্য বা প্রদেশ বেছে নিন।';
window.pfChk=()=>{const v=id=>((document.getElementById(id)||{}).value||'').trim(),q=(id,ok)=>{const f=document.getElementById(id);if(f&&f.parentNode)f.parentNode.classList.toggle('vok',!!ok);return ok};
 const n=q('pfName',v('pfName').replace(/\s+/g,' ').length>=2),m=q('pfMob',!!pfMobV()),d=q('pfDist',!!pfDistV()),c=!(PF.type==='company'||PF.type==='dealer')||q('pfCn',v('pfCn').length>=2);
 const b=document.getElementById('pfGo');if(b)b.classList.toggle('rdy',!!(PF.type&&n&&m&&d&&c&&PF.g&&!PF.busy))};
function pfNewForm(){const g=PF.g,nm=g&&g.name?g.name:'',ini=esc((nm||'?').trim().charAt(0).toUpperCase()||'?');
 setTimeout(()=>window.pfChk&&pfChk(),0);
 return `<div class="pfb"><div class="pfbhd"><button class="pfbbk" data-act="pfMode" data-m="menu" aria-label="পেছনে">←</button><h1>প্রোফাইল</h1><em class="pfstep">ধাপ ২/২</em></div>
 <div class="pfbcard"><div class="pfbav">${ini}</div><div class="pfbnm">${esc(nm||'নতুন প্রোফাইল')}</div>
 ${g?`<div class="pfbok">✓ Google দিয়ে যাচাই করা · <button class="pfbchg" data-act="pfGCancel">বদলান</button></div>`:'<div class="pfbno">প্রথমে Google দিয়ে ঢুকুন</div>'}
 <h3>আপনার কাজ</h3><div id="pfTypes" class="pftg">${PF_TYPES.map(x=>`<button class="pft pftc ${PF.type===x[0]?'on':''}" data-act="pfPick" data-t="${x[0]}">${img('pt_'+x[0])}<b>${x[2]}</b></button>`).join('')}</div>
 <div id="pfCnW" ${PF.type==='company'||PF.type==='dealer'?'':'hidden'}>${pfF('pfCn',PF.type==='dealer'?'কোন কোম্পানির ডিলার':'কোম্পানির নাম','maxlength="40" placeholder="যেমন: কোম্পানির নাম" oninput="pfChk()"')}</div>
 ${pfF('pfName','নাম','maxlength="40" placeholder="যেমন: রহিম মিয়া" oninput="pfChk()"')}
 ${pfDistF()}
 ${pfMobF()}
 <div id="pfLsW" ${PF.type==='dealer'||PF.type==='paikar'?'':'hidden'}><label class="pfls"><input type="checkbox" id="pfLs" checked> <span>ডিলার/পাইকার তালিকায় আমার নাম ও নম্বর সবাইকে দেখান (কল ও WhatsApp করতে পারবে)</span></label></div>
 <div id="pfMsg">${PF.err?pfNote(PF.err):''}</div>
 <button id="pfGo" class="pfbgo" data-act="pfReg" ${PF.busy||!g?'disabled':''}>${PF.busy?'তৈরি হচ্ছে…':'শুরু করুন'}</button>
 <p class="pfbft">☁ হিসাব নিজে সেভ হবে</p></div></div>`}
// my account (owner, 2 Jan 2027: like a professional app): who I am, my things, what others see of me, leave
const uiSw=(act,on,t)=>`<button class="card item uisw" data-act="${act}" role="switch" aria-checked="${!!on}"><span><b>${t}</b></span><i class="uiknob${on?' on':''}"></i></button>`;
const uiSec=(t,h)=>h?`<h2 class="uish">${t}</h2><div class="uigrp">${h}</div>`:'';
const pfMenu=l=>{const tr=l.type==='dealer'||l.type==='paikar';return `<div class="card uime"><span class="avp cmav pfav">${esc(([...l.name][0]||'?').toUpperCase())}${gpic(l)?avImg(gpic(l)):''}</span><div><b>${esc(l.name)}</b><small>${PF_LAB[l.type]||''}</small>${l.dt||l.ph?`<small>${[l.dt,l.ph].filter(Boolean).map(esc).join(' · ')}</small>`:''}</div><button class="uiedit" data-act="pfMode" data-m="fill">বদলান</button></div>
${uiSec('আমার সবকিছু',listrow('myord','parcel','আমার অর্ডার')+listrow('myads','cart','আমার বিজ্ঞাপন')+listrow('ints','phone','আমার আগ্রহ')+listrow('inbox','mail','আমার বার্তা')+listrow('board','trophy','লিডারবোর্ড'))}
${uiSec('কে কী দেখবে',(tr?uiSw('pfList',l.ls,'ডিলার ও পাইকার তালিকায় আমার নাম')+(l.ls?uiSw('pfCall',l.cl,'তালিকায় আমার নম্বর'):''):'')+(gpic(l)?uiSw('pfPic',!avOffNow(),'আমার ছবি'):'')+`<div id="pfNet">${nwPf()}</div>`)}
${uiSec('হিসাবের ব্যাকআপ',`<div class="card item">${img('check')}<span>${pfSt()}</span></div>`)}
<button class="btn line uiout" data-act="pfOut">লগ আউট করুন</button><button class="uidel" data-act="pfDel">প্রোফাইল ও তথ্য মুছে ফেলুন</button>`};
V.profile=()=>{const l=PF.local,m=PF.mode,back=`<button class="btn line" data-act="pfMode" data-m="menu" style="margin-top:8px">← পেছনে</button>`;
 let body='';
 if(!cbSupported())body='<div class="card"><p>এই ফোনের ব্রাউজারে প্রোফাইল চলছে না।</p></div>';
 else if(m==='recshow')body=`<div class="card cbcard"><h2>✅ প্রোফাইল তৈরি হয়েছে</h2><p>পিন ভুলে গেলে এই <b>রিকভারি কোড</b> দিয়েই ফিরতে পারবেন। এখনই সেভ করে রাখুন, পরে আর দেখা যাবে না।</p><div class="cbcode"><span>রিকভারি কোড</span><b>${pfRecFmt(PF.rec)}</b></div><button class="btn gold" data-act="pfRecWa">WhatsApp-এ নিজেকে পাঠান</button><button class="btn" data-act="pfMode" data-m="menu" style="margin-top:8px">সেভ করেছি, এগোই</button></div>`;
 else if(l&&m==='menu')body=pfMenu(l);
 else if(m==='menu')body=`<div class="card cbcard"><h2>👤 আপনার প্রোফাইল</h2>${lgOn()?'<p><b>অ্যাপ ব্যবহার করতে আগে লগইন করুন।</b></p>':''}<p>Google অ্যাকাউন্ট দিয়ে প্রোফাইল খুলুন। ফোন হারালে বা বদলালে হিসাব ফিরে পাবেন। আপনার Gmail ঠিকানা সার্ভারে রাখা হয় না।</p>${PF.gcfg===true?pfGBtn():`<div class="cbnote">${PF.gcfg===null?'⏳ লোড হচ্ছে…':PF.gcfg==='err'?'নেট বা সার্ভারে সমস্যা। পেছনে গিয়ে আবার এই পেজ খুলুন।':'এখন Google লগইন চালু নেই। পরে আবার চেষ্টা করুন।'}</div>`}</div>`;
 else if(l&&m==='fill')body=`<div class="card cbcard"><h2>📍 জেলা ও মোবাইল নম্বর</h2>${pfDistF(l.dt)}${pfMobF(l.ph)}<div id="pfMsg">${PF.err?pfNote(PF.err):''}</div><button class="btn gold" data-act="pfFill" ${PF.busy?'disabled':''}>${PF.busy?'সেভ হচ্ছে…':'সেভ করুন'}</button>${PF.fillSkip||(l.ph&&l.dt)?`<button class="btn line" data-act="${l.ph&&l.dt?'pfMode':'pfSkip'}" data-m="menu" style="margin-top:8px">${l.ph&&l.dt?'← পেছনে':'এখন না, পরে দেব'}</button>`:''}</div>`;
 else if(m==='new')body=pfNewForm();
 else if(m==='login')body=`<div class="card"><h2>আগের প্রোফাইলে ঢুকুন</h2>${pfPh()}${pfInp('pfPin','পিন','••••','inputmode="numeric" type="password" maxlength="6"')}<div id="pfMsg">${PF.err?pfNote(PF.err):''}</div><button class="btn gold" data-act="pfLogin" ${PF.busy?'disabled':''}>${PF.busy?'খোঁজা হচ্ছে…':'ঢুকুন ও হিসাব ফিরিয়ে আনুন'}</button><button class="btn line" data-act="pfMode" data-m="forgot" style="margin-top:8px">পিন ভুলে গেছি</button>${back}</div>`;
 else if(m==='forgot')body=`<div class="card"><h2>পিন ভুলে গেছেন?</h2>${pfPh()}${pfInp('pfRec','রিকভারি কোড','XXXXX-XXXXX','autocapitalize="characters" maxlength="12"')}${pfInp('pfPin','নতুন পিন (৪ থেকে ৬ সংখ্যা)','••••','inputmode="numeric" type="password" maxlength="6"')}<div id="pfMsg">${PF.err?pfNote(PF.err):''}</div><button class="btn gold" data-act="pfForgot" ${PF.busy?'disabled':''}>${PF.busy?'দেখা হচ্ছে…':'নতুন পিন বসান'}</button>${back}</div>`;
 if(cbSupported()&&m==='new')return `<main class="pfbm">${body}</main>`;
 return head('আমার প্রোফাইল','clip','backup')+`<main>${l&&m==='menu'?admCard():''}${body}</main>`};
const pfSet=(m,e)=>{PF.err=e||'';PF.busy=false;if(view==='profile')render()};
async function pfFinish(l,d,msg){PF.v={name:'',phone:'',rec:'',mob:'',dist:''}; // after a successful register / login / recovery: remember the profile, put the accounts back if any
 pfSave(l);PF.g=null;PF.state='ok';PF.mode='menu';PF.err='';PF.busy=false;
 if(d){if(cbHasData())keepAside(JSON.stringify(db),'replaced');db=d}
 if(!db.name)db.name=l.name;const ok=save();toast(msg);if(ok&&pbBack())return ok;if(ok&&d)go('home');else render();return ok}
Object.assign(A,{
 pfSkip(){LG.skip=1;PF.mode='menu';PF.err='';document.body.classList.remove('gated');go('home')},
 async pfFill(){if(PF.busy||!PF.local)return;const ph=pfMobV(),dt=pfDistV(),bad=m=>fill('#pfMsg',pfNote(m));
  if(!ph)return bad(pfMobErr());if(!dt)return bad(pfDistErr());
  pfKeep();PF.busy=true;render();
  try{const l=PF.local,r=await postJSON(PFU,{action:'setc',id:l.id,auth:l.auth,ph,dt},20000);PF.busy=false;
   if(!r.ok){PF.fillSkip=1;PF.err=pfErr(r);return render()}
   pfSave({...l,ph,dt});PF.v={name:'',phone:'',rec:''};PF.mode='menu';PF.err='';toast('সেভ হয়েছে ✅');pfPush(true);render()
  }catch(e){PF.busy=false;PF.fillSkip=1;PF.err='এখন নেট বা সার্ভারে সমস্যা। আবার চেষ্টা করুন।';render()}},
 pfOpen(){if(PF.mode!=='recshow'&&!PF.g){PF.mode='menu';PF.err=''}pfGLoad();go('profile')},
 async pfGoogle(){if(PF.gb)return;
  if(PF.nat===1&&PF.cid&&window.FNApp&&typeof FNApp.googleSignIn==='function'){PF.gb=1;render();try{FNApp.googleSignIn(PF.cid);return}catch(e){PF.gb=0;PF.nat=0}}
  PF.gb=1;let pw=null;if(!window.FNApp&&!IOS){try{pw=window.open('about:blank','fnauth','width=480,height=680')}catch(e){}}const v=cbHex(crypto.getRandomValues(new Uint8Array(16)));
  try{const r=await postJSON(GLU,{action:'start',v},15000);if(!r.ok||!r.url){if(pw)pw.close();PF.gb=0;const off=r.ok&&r.enabled===false;if(off)PF.gcfg=false;render();return toast(off?'এখন Google লগইন চালু নেই':'নেট বা সার্ভারে সমস্যা, আবার চেষ্টা করুন')}
   PF.gw=1;glKeep(v);render();
   // iPhone: a second window is blocked or loses the way back; the page itself goes to Google and glResume() goes on when it returns to /app
   if(IOS){location.href=r.url;return pfGPoll(v,Date.now())}openAuth(r.url,pw);pfGPoll(v,Date.now())}catch(e){if(pw)pw.close();PF.gb=0;toast('নেট বা সার্ভারে সমস্যা, আবার চেষ্টা করুন')}},
 pfEye(el){const i=document.getElementById(el.dataset.id);if(!i)return;const sh=i.type==='password';i.type=sh?'text':'password';el.textContent=sh?'🙈':'👁';el.setAttribute('aria-label',sh?'পিন লুকান':'পিন দেখুন')},
 pfGCancel(){glDrop();PF.g=null;PF.gw=0;PF.gb=0;PF.mode='menu';render()},
 pfMode(e){pfKeep();PF.mode=e.dataset.m;PF.err='';render()},
 pfPick(e){PF.type=e.dataset.t;document.querySelectorAll('#pfTypes .pft').forEach(b=>b.classList.toggle('on',b.dataset.t===PF.type));const w=document.getElementById('pfCnW');if(w){w.hidden=!(PF.type==='company'||PF.type==='dealer');const sp=w.querySelector('.pfbf>span');if(sp)sp.textContent=PF.type==='dealer'?'কোন কোম্পানির ডিলার':'কোম্পানির নাম'}const lw=document.getElementById('pfLsW');if(lw)lw.hidden=!(PF.type==='dealer'||PF.type==='paikar');pfChk()},
 async pfReg(){if(PF.busy)return;const name=($('#pfName').value||'').replace(/\s+/g,' ').trim(),phone=PF.g?PF.g.id:pfPhone($('#pfPhone').value),pin=pfPin(($('#pfPin')||{}).value||''),pin2=pfPin(($('#pfPin2')||{}).value||'');
  const bad=m=>fill('#pfMsg',pfNote(m));
  if(!PF.type)return bad('আগে বেছে নিন আপনি কে।');if(!name)return bad('নাম লিখুন।');
  if(PF.g){const mob=pfMobV(),dt=pfDistV();if(!dt)return bad(pfDistErr());if(!mob)return bad(pfMobErr());const cn=(PF.type==='company'||PF.type==='dealer')?(($('#pfCn')||{}).value||'').replace(/\s+/g,' ').trim():'';if((PF.type==='company'||PF.type==='dealer')&&cn.length<2)return bad(PF.type==='dealer'?'কোন কোম্পানির ডিলার তা লিখুন।':'কোম্পানির নাম লিখুন।');PF.cc={ph:mob,dt,cn};pfKeep();PF.busy=true;render();
   try{const g=PF.g,r=await postJSON(PFU,{action:'greg',id:g.id,name,type:PF.type,ph:PF.cc.ph,dt:PF.cc.dt,cn:PF.cc.cn||'',ls:(PF.type==='dealer'||PF.type==='paikar')&&!!(document.getElementById('pfLs')||{}).checked,cl:(PF.type==='dealer'||PF.type==='paikar')&&!!(document.getElementById('pfLs')||{}).checked,ticket:g.ticket},25000);
    if(r.enabled===false)return pfSet('new','এখন প্রোফাইল চালু নেই।');if(r.status===409)return pfSet('new','এই Google অ্যাকাউন্টে আগেই প্রোফাইল আছে। আবার Google দিয়ে ঢুকুন।');if(!r.ok||!r.auth||!r.k)return pfSet('new',pfErr(r));
    PF.g=null;await pfFinish({id:g.id,name,type:PF.type,ph:PF.cc.ph,dt:PF.cc.dt,cn:PF.cc.cn||'',cl:(PF.type==='dealer'||PF.type==='paikar')&&!!(document.getElementById('pfLs')||{}).checked?1:0,ls:(PF.type==='dealer'||PF.type==='paikar')&&!!(document.getElementById('pfLs')||{}).checked?1:0,auth:r.auth,k:r.k},null,'প্রোফাইল তৈরি হয়েছে ✅');pfPush(true);go('home');return
   }catch(e){return pfSet('new','প্রোফাইল তৈরি করা গেল না, আবার চেষ্টা করুন।')}}
  if(!phone)return bad('মোবাইল নম্বর ঠিক নেই (১১ সংখ্যা, ০১ দিয়ে শুরু)।');
  if(pin.length<4||pin.length>6)return bad('পিন ৪ থেকে ৬ সংখ্যার হতে হবে।');if(pfWeak(pin))return bad('এটা খুব সহজ পিন, অন্য একটা দিন।');if(pin!==pin2)return bad('দুই জায়গায় পিন মেলেনি।');
  pfKeep();PF.busy=true;render();
  try{const id=PF.g?PF.g.id:await pfId(phone),rec=pfRecNew(),K=crypto.getRandomValues(new Uint8Array(32));
   const [auth,rauth,pk,rk]=await Promise.all([pfBits(pin,'fn-pf-auth:'+phone),pfBits(rec,'fn-pf-rauth:'+phone),pfKey(pin,'fn-pf-pkey:'+phone),pfKey(rec,'fn-pf-rkey:'+phone)]);
   const [wp,wr]=await Promise.all([pfWrap(K,pk),pfWrap(K,rk)]);
   const r=await postJSON(PFU,{action:'reg',id,name,type:PF.type,auth,rauth,wp,wr,ticket:PF.g?.ticket},25000);
   if(r.enabled===false)return pfSet('new','এখন প্রোফাইল চালু নেই।');
   if(r.status===409)return pfSet('new','এই নম্বরে আগেই প্রোফাইল আছে। "আগের প্রোফাইলে ঢুকুন" চাপুন।');
   if(!r.ok)return pfSet('new',pfErr(r));
   PF.v={name:'',phone:'',rec:'',mob:'',dist:''};PF.g=null;pfSave({id,name,type:PF.type,auth,k:cbB64(K)});PF.rec=rec;PF.mode='recshow';PF.busy=false;PF.err='';PF.state='busy';
   if(!db.name)db.name=name;save();render();pfPush(true);
  }catch(e){pfSet('new','প্রোফাইল তৈরি করা গেল না, আবার চেষ্টা করুন।')}},
 async pfLogin(){if(PF.busy)return;const phone=PF.g?PF.g.id:pfPhone($('#pfPhone').value),pin=pfPin($('#pfPin').value),bad=m=>fill('#pfMsg',pfNote(m));
  if(!phone)return bad('মোবাইল নম্বর ঠিক নেই।');if(pin.length<4)return bad('পিন লিখুন।');
  if(confirmKey!=='pfLogin'&&cbHasData()){confirmKey='pfLogin';return bad('এই ফোনের হিসাব মুছে প্রোফাইলের হিসাব বসবে। ঠিক থাকলে আবার চাপুন।')}
  confirmKey=null;pfKeep();PF.busy=true;render();
  try{const id=PF.g?PF.g.id:await pfId(phone),auth=await pfBits(pin,'fn-pf-auth:'+phone),r=await postJSON(PFU,{action:'login',id,auth,ticket:PF.g?.ticket},25000);
   if(r.enabled===false)return pfSet('login','এখন প্রোফাইল চালু নেই।');if(!r.ok)return pfSet('login',pfErr(r));
   let K,d=null;try{K=await pfUnwrap(r.wp,await pfKey(pin,'fn-pf-pkey:'+phone));if(r.b){d=await cbUnpack(r.b,await pfData(K));repair(d);if(!valid(d))d=null}}catch(e){return pfSet('login','প্রোফাইল খোলা গেল না। পিন আবার দেখুন।')}
   try{localStorage.removeItem('fn_pf_hash')}catch(e){}
   await pfFinish({id,name:r.name,type:r.type,auth,k:cbB64(K)},d,d?'হিসাব ফিরে এসেছে ✅':'প্রোফাইলে ঢুকেছেন ✅');if(d)pfPush(true)
  }catch(e){pfSet('login','এখন নেট বা সার্ভারে সমস্যা। একটু পরে আবার চেষ্টা করুন।')}},
 async pfForgot(){if(PF.busy)return;const phone=PF.g?PF.g.id:pfPhone($('#pfPhone').value),rec=cbClean($('#pfRec').value).slice(0,10),pin=pfPin($('#pfPin').value),bad=m=>fill('#pfMsg',pfNote(m));
  if(!phone)return bad('মোবাইল নম্বর ঠিক নেই।');if(!/^[A-Z2-9]{10}$/.test(rec))return bad('রিকভারি কোড ১০টি অক্ষর/সংখ্যার, যেমন AB3K9-XQ2MN।');
  if(pin.length<4||pin.length>6)return bad('নতুন পিন ৪ থেকে ৬ সংখ্যার হতে হবে।');if(pfWeak(pin))return bad('এটা খুব সহজ পিন, অন্য একটা দিন।');
  pfKeep();PF.busy=true;render();
  try{const id=PF.g?PF.g.id:await pfId(phone),rauth=await pfBits(rec,'fn-pf-rauth:'+phone),r=await postJSON(PFU,{action:'rec1',id,rauth,ticket:PF.g?.ticket},25000);
   if(!r.ok)return pfSet('forgot',pfErr(r));
   let K,d=null;try{K=await pfUnwrap(r.wr,await pfKey(rec,'fn-pf-rkey:'+phone));if(r.b){d=await cbUnpack(r.b,await pfData(K));repair(d);if(!valid(d))d=null}}catch(e){return pfSet('forgot','কোড দিয়ে প্রোফাইল খোলা গেল না।')}
   const auth=await pfBits(pin,'fn-pf-auth:'+phone),wp=await pfWrap(K,await pfKey(pin,'fn-pf-pkey:'+phone)),r2=await postJSON(PFU,{action:'rec2',id,rauth,auth,wp,ticket:PF.g?.ticket},25000);
   if(!r2.ok)return pfSet('forgot',pfErr(r2));
   try{localStorage.removeItem('fn_pf_hash')}catch(e){}
   await pfFinish({id,name:r.name,type:r.type,auth,k:cbB64(K)},d,'নতুন পিন বসেছে ✅')
  }catch(e){pfSet('forgot','এখন নেট বা সার্ভারে সমস্যা। একটু পরে আবার চেষ্টা করুন।')}},
 pfRe(){pfSave(null);PF.state='idle';A.pfOpen()},
 async pfDel(){const l=PF.local;if(!l||PF.busy)return;if(confirmKey!=='pfDel'){askYesNo('pfDel',{title:'প্রোফাইল মুছে ফেলবেন?',text:'সার্ভার থেকে আপনার প্রোফাইল, নাম, মোবাইল নম্বর, জেলা ও ক্লাউড ব্যাকআপ মুছে যাবে। এটা ফেরানো যাবে না। এই ফোনের হিসাব ফোনেই থাকবে।',yes:'হ্যাঁ, মুছে ফেলুন',no:'না, থাকুন',danger:1},()=>A.pfDel());return}confirmKey=null;
  PF.busy=true;render();
  try{const r=await postJSON(PFU,{action:'del',id:l.id,auth:l.auth},20000);PF.busy=false;
   if(!r.ok){PF.err=pfErr(r);return render()}
   try{if(CB.code){const {id}=await cbKeys(CB.code);await postJSON('/api/rate-submissions?cb=1',{action:'del',id},15000)}}catch(e){}
   try{['fn_cb_code','fn_cb_at','fn_cb_hash','fn_chat_name','fn_fb_contact'].forEach(k=>localStorage.removeItem(k))}catch(e){}
   pfSave(null);PF.mode='menu';PF.state='idle';PF.err='';render();toast('প্রোফাইল মুছে ফেলা হয়েছে')
  }catch(e){PF.busy=false;PF.err='এখন নেট বা সার্ভারে সমস্যা। আবার চেষ্টা করুন।';render()}},
 async pfCall(){const l=PF.local;if(!l||PF.busy||!l.ls)return;const cl=l.cl?0:1;PF.busy=true;
  try{const r=await postJSON(PFU,{action:'dir',id:l.id,auth:l.auth,on:true,cl:!!cl},20000);PF.busy=false;if(!r.ok)throw 0;pfSave({...l,cl});toast(cl?'এখন সবাই আপনার নম্বর দেখতে পাবে ✅':'নম্বর দেখানো বন্ধ হয়েছে');if(view==='profile')render()}
  catch(e){PF.busy=false;toast('এখন হলো না, আবার চেষ্টা করুন')}},
 async pfList(){const l=PF.local;if(!l||PF.busy)return;if(!l.ph||!l.dt)return toast('আগে মোবাইল নম্বর ও জেলা দিন');const on=l.ls?0:1;PF.busy=true;
  try{const r=await postJSON(PFU,{action:'dir',id:l.id,auth:l.auth,on:!!on,cl:!!on},20000);PF.busy=false;if(!r.ok)throw 0;pfSave({...l,ls:on,cl:on});toast(on?'তালিকায় নাম যোগ হয়েছে ✅':'তালিকা থেকে সরানো হয়েছে');if(view==='profile')render()}
  catch(e){PF.busy=false;toast('এখন হলো না, আবার চেষ্টা করুন')}},
 async pfOut(){if(confirmKey!=='pfOut'){askYesNo('pfOut',{title:'লগআউট করবেন?',text:'এই ফোন থেকে প্রোফাইল বের হবে। আপনার হিসাব ফোনেই থাকবে।',yes:'হ্যাঁ, লগআউট',no:'না, থাকুন',danger:1},()=>A.pfOut());return}confirmKey=null;await pfFlush();pfSave(null);PF.mode='menu';PF.state='idle';render();toast('এই ফোন থেকে বের হয়েছেন। হিসাব ফোনে থেকে গেছে।')},
 pfRecWa(){openExt('https://wa.me/?text='+encodeURIComponent(`আমার FosholNexa প্রোফাইলের রিকভারি কোড: ${pfRecFmt(PF.rec)}\nপিন ভুলে গেলে এই কোড দিয়ে নতুন পিন দিতে পারব। কাউকে দেবেন না।`))}
});

// ---------- login gate (owner, 5 Dec 2026): a phone without a profile must sign in with Google before using the app ----------
// Fails open: if Google login is off, unreachable or the browser cannot do the crypto, the app opens as before.
const LG={p:0};
const lgOn=()=>!PF.local&&!LG.browse&&cbSupported()&&PF.gcfg===true;
function lgRender(){
 if(!PF.local&&LG.p&&PF.gcfg===null){document.body.classList.add('gated');$('#app').innerHTML='<main><div class="card cbcard"><h2>⏳ লোড হচ্ছে…</h2></div></main>';return true}
 const on=lgOn();document.body.classList.toggle('gated',on);
 if(on&&view!=='profile'){view='profile';if(PF.mode==='recshow')PF.mode='menu'}
 if(on&&PF.mode==='menu'&&!PF.g){$('#app').innerHTML=lgScreen();return true}
 if(PF.local&&cbSupported()&&(!PF.local.ph||!PF.local.dt)&&!LG.skip&&PF.mode!=='recshow'){if(view!=='profile'||PF.mode!=='fill'){view='profile';PF.mode='fill'}document.body.classList.add('gated')}
 return false}
if(!PF.local&&cbSupported()){LG.p=1;pfGLoad();const t0=Date.now(),iv=setInterval(()=>{if(PF.gcfg!==null||Date.now()-t0>4000){clearInterval(iv);LG.p=0;render();glResume()}},200)}

const G_SVG='<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
// The sign-in screen (owner, 5 Dec 2026: clean full-screen login, Google button only).
function lgScreen(){
 const wait=PF.gw;
 return `<div class="lgs"><div class="lgtop" style="background-image:url(${IMG.farm})"><i class="lgc c1"></i><i class="lgc c2"></i></div>
 <div class="lgbody"><img class="lglogo" src="${IMG.logo}" alt="FosholNexa BD লোগো">
 <h1 class="lgt">ফসল নেক্সা <b>BD</b></h1><p class="lgtag">সঠিক তথ্য, সচেতন খামারি, সমৃদ্ধ কৃষি</p>
 ${wait?`<div class="lgwait"><span class="lgspin"></span><div><b>Google-এর পেজে লগইন শেষ করুন</b><small>শেষ হলে এখানে নিজে নিজে ফিরে আসবে</small></div></div><button class="lgcancel" data-act="pfGCancel">বাতিল করুন</button>`
 :`<button class="lggbtn" data-act="pfGoogle" ${PF.gb?'disabled':''}>${PF.gb?'':G_SVG}${PF.gb?'<span class="lgspin sm"></span><span>খোলা হচ্ছে…</span>':'<span>Google দিয়ে চালিয়ে যান</span>'}</button>`}
 ${wait?'':`${IOS&&!iosApp()?'<button class="lgios" data-act="iosGuide">আগে আইফোনে অ্যাপ বসান</button>':''}<button class="lgskip" data-act="lgBrowse">লগ ইন ছাড়াই প্রবেশ করুন</button>`}
 <div class="lgfeat"><span>${img('tag')}বাজার দর</span><span>${img('clip')}ব্যাচের হিসাব</span><span>${img('market')}কেনা-বেচা</span></div>
 <a class="lghelp" href="https://wa.me/88${typeof HOTLINE==='string'?HOTLINE:'01790220686'}" target="_blank" rel="noopener">লগইনে সমস্যা? WhatsApp-এ জানান</a>
</div></div>`}

// "লগ ইন ছাড়াই প্রবেশ করুন": the app opens without a profile for this visit only; the sign-in screen comes back the next time the app is opened
Object.assign(A,{lgBrowse(){LG.browse=1;go('home')}});
