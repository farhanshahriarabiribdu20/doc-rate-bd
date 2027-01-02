// ---------- কমিউনিটি বোর্ড: প্রশ্ন, অভিজ্ঞতা ও ছবি; ৩০ দিন পর সব নিজে থেকে মুছে যায় ----------
// /api/rate-submissions?cm=1 (Supabase only). No polling: the list loads when the screen opens, after you post/vote, and with the
// manual refresh button removed (owner, 7 Dec 2026). The server never returns rows older than 30 days and really deletes them (with their pictures).
const CM={b:'p',items:[],state:'idle',enabled:true,tab:'all',open:'',compose:false,re:'',text:'',name:'',topic:'other',photo:'',sending:false,keep:30,next:'',older:false,kind:'',q:'',find:false,bell:false,menu:'',flt:'all'};
try{CM.name=localStorage.getItem('fn_chat_name')||''}catch(e){}
const CM_URL='/api/rate-submissions?cm=1',CM_ID=/^[pt]-\d{13}-[a-f0-9]{6}$/;
const CM_TOPICS=[['rate','রেট'],['dis','রোগ'],['feed','ফিড'],['sell','কেনাবেচা'],['other','অন্যান্য']],CM_LAB=Object.fromEntries(CM_TOPICS);
const cmGet=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}},cmSet=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const cmVotes=()=>{try{return JSON.parse(localStorage.getItem('fn_cm_votes'))||{}}catch(e){return {}}};
const cmDev=()=>{try{let id=localStorage.getItem('fn_app_uid');if(!/^[a-z0-9]{16,40}$/.test(id||'')){id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('fn_app_uid',id)}return id}catch(e){return ''}};
const cmWho=()=>{try{return localStorage.getItem('fn_chat_who')||''}catch(e){return ''}};
const cmAgo=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));if(m<1)return 'এখনই';if(m<60)return bn(m)+' মিনিট আগে';const h=Math.round(m/60);if(h<24)return bn(h)+' ঘণ্টা আগে';return bn(Math.round(h/24))+' দিন আগে'};
const cmText=s=>esc(s).replace(/\n/g,'<br>');
const cmHomeCard=()=>`<button class="card task cmslim" data-go="comm"><span class="cmi">👥</span><span class="cmtx"><b>ফসল নেক্সা পরিবার</b><small>এখানে আপনার অভিজ্ঞতা, পোস্ট এবং বিভিন্ন কিছু শেয়ার করতে পারেন ফেসবুকের মতো।</small></span><b>›</b></button>`;
// ---- Facebook-style feed (owner, 11 Dec 2026) ----
const CM_TAG={farmer:'খামারি',dealer:'ডিলার',paikar:'পাইকার',admin:'অ্যাডমিন'};
const CM_FLT=[['all','সব পোস্ট'],['q','প্রশ্ন'],['d','আলোচনা'],['img','ছবি'],['b','ব্যাচ রিপোর্ট'],['saved','সংরক্ষিত']];
// the second board, "ডিলার ও পাইকার পোস্ট" (owner, 2 Jan 2027): same screen and code, CM.b says which one is open; ids p-… / t-… never mix
const CMB={p:{v:'comm',n:'খামারি পোস্ট',h:'ফসল নেক্সা খামারি পোস্ট',ic:'users',flt:CM_FLT},t:{v:'tpost',n:'ডিলার ও পাইকার পোস্ট',h:'ডিলার ও পাইকার পোস্ট',ic:'pt_paikar',flt:[['all','সব পোস্ট'],['dealer','ডিলার'],['paikar','পাইকার'],['w','কিনব'],['s','বেচব'],['img','ছবি'],['saved','সংরক্ষিত']]}};
const CM_K={w:'কিনব',s:'বেচব'};
const cmOn=()=>view===CMB[CM.b].v;
// who may write there: dealers, paikars, the admin, and whoever stands in the dealer / paikar list (fn_dir_t; the server checks again)
const cmTrader=()=>admOn()||['dealer','paikar'].includes(drType())||/^(dealer|paikar)$/.test(localStorage.getItem('fn_dir_t')||'');
const CMI={like:'<svg viewBox="0 0 24 24"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0l4-8a2 2 0 0 1 2 2v4h5.2a2 2 0 0 1 2 2.4l-1.3 6A2 2 0 0 1 16.9 20H7"/></svg>',
 cmt:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',eye:'<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 share:'<svg viewBox="0 0 24 24"><path d="M14 4l7 7-7 7v-4c-6 0-9 2-11 6 1-7 4-12 11-12z"/></svg>',save:'<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
 search:'<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',bell:'<svg viewBox="0 0 24 24"><path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/></svg>',
 msg:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',people:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.2c2.6.3 4.5 2.2 4.5 5.8"/></svg>',
 dots:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',img:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg>',
 q:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/></svg>',chart:'<svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
 buy:'<svg viewBox="0 0 24 24"><path d="M3 4h2l2.200 10.500h10.300L20 7.500H6"/><circle cx="9" cy="19" r="1.500"/><circle cx="16" cy="19" r="1.500"/></svg>',sale:'<svg viewBox="0 0 24 24"><path d="M4 4h8l8 8-8 8-8-8z"/><circle cx="8.500" cy="8.500" r="1.300"/></svg>'};
const cmSaved=()=>cmGet('fn_cm_saved',[]),cmLikes=()=>cmGet('fn_cm_likes',{});
const cmInit=n=>esc(String(n||'?').trim().charAt(0).toUpperCase()||'?');
const cmAv=(n,cls,o)=>av(n,'cmav '+(cls||''),avKey(o));
const cmMine=m=>m.who&&m.who===cmWho();
const cmIsQ=m=>m.id[0]==='t'?false:m.k==='q'||(!m.k&&/[?？]|প্রশ্ন/.test(m.text));
function cmBatchText(){try{const b=(db.batches||[]).find(x=>!x.closed&&stats(x).live>0);if(!b)return '';const s=stats(b),a=analyse(b),w=a.weighed&&a.weighed.length?a.weighed[a.weighed.length-1]:null;
 const mort=b.count>0?(s.dead/b.count*100):0;
 return `📊 আমার ব্যাচ রিপোর্ট\nমুরগি: ${bn(b.count)}টি, বয়স ${bn(s.age)} দিন\nমৃত্যু: ${bn(s.dead)}টি (${bn(Math.round(mort*10)/10)}%)${w?`\nসর্বশেষ ওজন: ${bn(Math.round(w.weight))} গ্রাম`:''}${a.fcr&&!a.fcrRough?`\nএফসিআর: ${bn(Math.round(a.fcr*100)/100)}`:''}\nআপনাদের অভিজ্ঞতা কেমন? পরামর্শ দিন।`}catch(e){return ''}}
const cmMe=()=>{try{const l=JSON.parse(localStorage.getItem('fn_pf')||'null');return (l&&l.name)||CM.name||''}catch(e){return CM.name||''}};
const cmShare=m=>{const t=`${m.name}: ${m.text.slice(0,200)}${m.text.length>200?'…':''}\n\nফসল নেক্সা অ্যাপে দেখুন: https://fosholnexa.com/app`;
 if(navigator.share&&!window.FNApp){navigator.share({text:t}).catch(()=>{});return}openExt('https://wa.me/?text='+encodeURIComponent(t))};
const cmScreen=b=>{CM.b=b;return head(CMB[b].h,CMB[b].ic,'home')+`<main class="cmmain">
<div class="cmbar"><button class="cmib" data-act="cmFind" aria-label="খুঁজুন">${CMI.search}</button><button class="cmib" data-act="cmBell" aria-label="নোটিফিকেশন">${CMI.bell}<i id="cmbadge" class="cmbd" hidden></i></button><button class="cmib" data-go="inbox" aria-label="বার্তা">${CMI.msg}</button><button class="cmib" data-go="dir" aria-label="ডিলার ও পাইকার">${CMI.people}</button></div>
<div id="cmsearch"></div><div id="cmbell"></div><div id="cmtop"></div><div id="cmtabs" class="ctabs"></div><div id="cmstat"></div><div id="cmlist" class="cmlist"></div></main>`};
V.comm=()=>cmScreen('p');V.tpost=()=>cmScreen('t');
function cmComposer(re){if(!CM.name.trim())CM.name=pfChatName();const hasName=!!CM.name.trim()&&!CM.editName;
 const ph=re?(CM.b==='t'?'কমেন্ট লিখুন…':'আপনার উত্তর লিখুন…'):CM.kind==='w'?'কী কিনবেন, কত লাগবে, কোথায়?':CM.kind==='s'?'কী বেচবেন, কত আছে, দর কত?':CM.kind==='q'?'আপনার প্রশ্নটি লিখুন…':CM.kind==='b'?'ব্যাচ রিপোর্ট':'আপনার মনে কী আছে? লিখুন…';
 return `<div class="card cmform">${re?'':`<b>${CM.kind==='q'?'❓ প্রশ্ন করুন':CM.kind==='b'?'📊 ব্যাচ রিপোর্ট':CM_K[CM.kind]?CM_K[CM.kind]:'✍ নতুন পোস্ট'}</b>`}
 ${hasName?`<button class="chip" data-act="cmName">✏ ${esc(CM.name)}</button>`:`<input class="cnamein" data-input="cmname" maxlength="30" value="${esc(CM.name)}" placeholder="আপনার নাম লিখুন (সবাই দেখবে)" aria-label="আপনার নাম">`}
 ${re||CM.b==='t'?'':`<select class="ctopic" data-input="cmtopic" aria-label="বিষয়">${CM_TOPICS.map(t=>`<option value="${t[0]}" ${CM.topic===t[0]?'selected':''}>বিষয়: ${t[1]}</option>`).join('')}</select>`}
 <textarea id="cmtext" class="plain" rows="${re?2:CM.kind==='b'?7:4}" maxlength="${re?300:600}" data-input="cmtext" placeholder="${ph}" aria-label="লেখা">${esc(CM.text)}</textarea>
 <div class="cmpic">${CM.photo?`<img src="${esc(CM.photo)}" alt="বাছাই করা ছবি"><button class="small" data-act="cmDrop">ছবি সরান</button>`:`<label class="small cmfile" id="cmfile">📷 ছবি দিন (ইচ্ছা হলে)<input type="file" accept="image/*" data-change="cmphoto" hidden></label>`}</div>
 <div class="cmbtns"><button class="btn gold" data-act="cmSend" id="cmsend">${CM.sending?'পাঠানো হচ্ছে…':re?'উত্তর পাঠান':'পোস্ট করুন'}</button><button class="small" data-act="cmCancel">বাতিল</button></div>${hp}</div>`}
function cmTopBox(){if(!CM.enabled)return '';if(CM.compose&&!CM.re)return cmComposer('');
 if(CM.b==='t'&&!cmTrader())return `<button class="btn line" data-act="dirAddOpen">ডিলার বা পাইকার? নাম যোগ করে পোস্ট দিন ›</button>`;
 return `<div class="card cmstart"><div class="cmsr">${cmAv(cmMe()||'?').replace('</span>',(!avOffNow()&&gpic(PF.local)?avImg(gpic(PF.local)):'')+'</span>')}<button class="cmfake" data-act="cmNew">আপনার মনে কী আছে? লিখুন…</button></div>
 <div class="cmqk"><button data-act="cmNewPhoto"><i class="g">${CMI.img}</i>ছবি পোস্ট</button>${CM.b==='t'?`<button data-act="cmNewK" data-id="w"><i class="o">${CMI.buy}</i>কিনব</button><button data-act="cmNewK" data-id="s"><i class="b">${CMI.sale}</i>বেচব</button></div></div>`:`<button data-act="cmNewQ"><i class="o">${CMI.q}</i>প্রশ্ন করুন</button><button data-act="cmNewB"><i class="b">${CMI.chart}</i>ব্যাচ রিপোর্ট</button></div></div>`}`}
function cmVoteBar(m){if(m.id[0]==='t')return '';const mine=cmMine(m),mv=cmVotes()[m.id]||0;
 const badge=m.up>=3&&m.up>=2*m.down?'<em class="newb ok">বেশি জন ঠিক বলেছেন</em>':m.down>=3&&m.down>m.up?'<em class="newb bad">সন্দেহজনক, যাচাই করে নিন</em>':'';
 if(mine)return `<div class="votes"><small>${bn(m.up)} জন ঠিক · ${bn(m.down)} জন ভুল বলেছেন</small>${badge}</div>`;
 return `<div class="votes"><button class="small ${mv===1?'on':''}" data-act="cmVote" data-id="${m.id}" data-v="1" aria-pressed="${mv===1}">✅ ঠিক আছে ${m.up?bn(m.up):''}</button><button class="small ${mv===-1?'bad':''}" data-act="cmVote" data-id="${m.id}" data-v="-1" aria-pressed="${mv===-1}">❌ ভুল ${m.down?bn(m.down):''}</button>${badge}</div>`}
const cmLikeBtn=m=>{const on=!!cmLikes()[m.id];return `<button class="cmact ${on?'on':''}" data-act="cmLike" data-id="${m.id}" aria-pressed="${on}" aria-label="লাইক">${CMI.like}<b>${m.lk?bn(m.lk):''}</b></button>`};
function cmReply(r){
 return `<div class="cmrep ${cmMine(r)?'me':''}">${cmAv(r.name,'sm',r)}<div class="cmrb"><div class="cmbub"><b class="nm" style="color:hsl(${chatHue(r.name)} 55% 30%)">${esc(r.name)}</b>${ptTag(CM_TAG,r.pt,'cmtag',r.mod)}<p>${cmText(r.text)}</p></div>${r.img?`<img class="cmimg" loading="lazy" src="${esc(r.img)}" alt="ছবি">`:''}<div class="cmrm"><small>${cmAgo(r.t)}</small>${cmLikeBtn(r)}${contactLine(r)}</div>${cmVoteBar(r)}</div></div>`}
function cmMenu(p){const sv=cmSaved().some(x=>x.id===p.id);
 return `<div class="cmmenu" role="menu"><button data-act="cmSave" data-id="${p.id}">${CMI.save}<span>${sv?'সংরক্ষণ থেকে সরান':'সংরক্ষণ করুন'}</span></button><button data-act="cmShare" data-id="${p.id}">${CMI.share}<span>শেয়ার করুন</span></button>${cmMine(p)?`<button class="red" data-act="cmDel" data-id="${p.id}">🗑<span>পোস্ট মুছুন</span></button>`:`<button class="red" data-act="cmReport" data-id="${p.id}">⚑<span>রিপোর্ট করুন</span></button>`}</div>`}
function cmPost(p,reps){const open=CM.open===p.id,sv=cmSaved().some(x=>x.id===p.id),q=cmIsQ(p),adm=p.mod||p.pt==='admin';
 return `<article class="card cmpost ${adm?'adm':''}" id="cm-${p.id}" data-pid="${p.id}"><div class="cmh">${cmAv(p.name,'',p)}<div class="cmwho"><div class="cmnm"><b class="nm">${esc(p.name)}</b>${ptTag(CM_TAG,p.pt,'cmtag',p.mod)}${CM_K[p.k]?`<em class="cmk ${p.k}">${CM_K[p.k]}</em>`:''}</div><small>${p.dt?'📍 '+esc(p.dt)+' • ':''}${cmAgo(p.t)}${nb(p.t)}${p.c&&p.c!=='other'?' • '+CM_LAB[p.c]:''}</small></div><button class="cmdots" data-act="cmMenu" data-id="${p.id}" aria-label="আরও">${CMI.dots}</button>${CM.menu===p.id?cmMenu(p):''}</div>
 <p class="cmtx">${q?'<span class="cmq">❓</span> ':p.k==='b'?'':''}${cmText(p.text)}</p>${p.img?`<img class="cmimg" loading="lazy" src="${esc(p.img)}" alt="পোস্টের ছবি">`:''}
 ${q?`<div class="cmask"><span>সবার মতামত দিন, উপকার হবে!</span><button class="btn" data-act="cmOpen" data-id="${p.id}">পড়ুন ও উত্তর দিন →</button></div>`:''}
 <div class="cmacts">${cmLikeBtn(p)}<button class="cmact" data-act="cmOpen" data-id="${p.id}" aria-expanded="${open}" aria-label="কমেন্ট">${CMI.cmt}<b>${reps.length?bn(reps.length):''}</b></button><span class="cmact v">${CMI.eye}<b>${p.vn?bn(p.vn):''}</b></span><span class="cmsp"></span><button class="cmact" data-act="cmShare" data-id="${p.id}" aria-label="শেয়ার">${CMI.share}</button><button class="cmact ${sv?'on':''}" data-act="cmSave" data-id="${p.id}" aria-pressed="${sv}" aria-label="সংরক্ষণ">${CMI.save}</button></div>
 ${open?`<div class="cmreps">${reps.map(cmReply).join('')}${CM.re===p.id?cmComposer(p.id):`<button class="btn line" data-act="cmAnswer" data-id="${p.id}">↪ ${q?'আপনিও উত্তর দিন':'কমেন্ট করুন'}</button>`}</div>`:''}</article>`}
function cmSavedCard(x){return `<article class="card cmpost"><div class="cmh">${cmAv(x.name,'',x)}<div class="cmwho"><div class="cmnm"><b class="nm">${esc(x.name)}</b></div><small>সংরক্ষিত • ${cmAgo(x.t)}</small></div><button class="cmdots" data-act="cmSave" data-id="${x.id}" aria-label="সরান">✕</button></div><p class="cmtx">${cmText(x.text)}</p>${x.img?`<img class="cmimg" loading="lazy" src="${esc(x.img)}" alt="ছবি">`:''}</article>`}
const cmSeenK=()=>CM.b==='t'?'fn_cm_seen_t':'fn_cm_seen';
function cmNotes(){const mine=CM.items.filter(m=>!m.re&&cmMine(m)),seen=cmGet(cmSeenK(),{t:0,lk:{}}),out=[];
 for(const p of mine){CM.items.filter(r=>r.re===p.id&&!cmMine(r)).forEach(r=>out.push({t:r.t,id:p.id,x:`${r.name} আপনার পোস্টে ${cmIsQ(p)?'উত্তর':'কমেন্ট'} দিয়েছেন`}));
  const was=(seen.lk||{})[p.id]||0;if(p.lk>was)out.push({t:Date.now(),id:p.id,x:`আপনার পোস্টে ${bn(p.lk-was)} টি নতুন লাইক`,lk:1})}
 return {list:out.sort((a,b)=>b.t-a.t).slice(0,20),n:out.filter(o=>o.lk||o.t>seen.t).length}}
function cmPaint(){const q=CM.q.trim().toLowerCase();
 const base=CM.items.filter(m=>!m.re);
 let posts=base.filter(m=>CM.flt==='all'||(CM.flt==='q'?cmIsQ(m):CM.flt==='d'?(m.k==='d'||(!m.k&&!cmIsQ(m)&&!m.img)):CM.flt==='img'?!!m.img:CM.flt==='b'?m.k==='b':CM_K[CM.flt]?m.k===CM.flt:CM.flt==='dealer'||CM.flt==='paikar'?m.pt===CM.flt:true));
 if(q)posts=posts.filter(m=>(m.name+' '+m.text+' '+(m.dt||'')).toLowerCase().includes(q));
 posts.sort((a,b)=>b.t-a.t);
 const reps=new Map();CM.items.filter(m=>m.re).sort((a,b)=>a.t-b.t).forEach(m=>{(reps.get(m.re)||reps.set(m.re,[]).get(m.re)).push(m)});
 const nt=cmNotes(),bd=$('#cmbadge');if(bd){bd.hidden=!nt.n;bd.textContent=nt.n?bn(nt.n):''}
 fill('#cmsearch',CM.find?`<div class="card cmsrch"><input id="cmq" data-input="cmq" value="${esc(CM.q)}" placeholder="পোস্ট, নাম বা জেলা খুঁজুন…" aria-label="খুঁজুন"></div>`:'');
 fill('#cmbell',CM.bell?`<div class="card cmnotes"><b>নোটিফিকেশন</b>${nt.list.length?nt.list.map(o=>`<button data-act="cmGoto" data-id="${o.id}"><span>${esc(o.x)}</span><small>${cmAgo(o.t)}</small></button>`).join(''):'<small>এখনো কিছু নেই</small>'}</div>`:'');
 fill('#cmtabs',`<div class="chips scroll cmchips">${CMB[CM.b].flt.map(t=>`<button class="small ${CM.flt===t[0]?'on':''}" data-act="cmTab" data-id="${t[0]}" aria-pressed="${CM.flt===t[0]}">${t[1]}</button>`).join('')}</div>`);
 fill('#cmtop',cmTopBox());
 fill('#cmstat',CM.state==='fail'&&!CM.items.length?'<button class="rtdot" data-act="cmLoad" aria-label="আবার আনুন">↻ আবার আনুন</button>':'');
 if(!CM.enabled)return fill('#cmlist',`<div class="card">${CMB[CM.b].n} এখন চালু নেই। পরে আবার দেখুন।</div>`);
 if(CM.flt==='saved'){const sv=cmSaved().filter(x=>x.id[0]===CM.b);return fill('#cmlist',sv.length?sv.map(cmSavedCard).join(''):empty('chat','সংরক্ষিত কোনো পোস্ট নেই'))}
 // the newest chick ads stand between the posts, in time order (max 5, so they never crowd out the talk)
 const ads=CM.b==='p'&&CM.flt==='all'&&!q?chAds().slice(0,5):[],mix=[...posts.map(p=>[p.t,()=>cmPost(p,reps.get(p.id)||[])]),...ads.map(x=>[x.createdAt,()=>chCard(x)])].sort((a,b)=>b[0]-a[0]);
 fill('#cmlist',(mix.length?mix.map(x=>x[1]()).join(''):(CM.state==='ok'?`<div class="emptyst">${img('chat')}<p>${CM.items.some(m=>!m.re)?'এই বিষয়ে এখনো কেউ লেখেননি।':CM.b==='t'&&!cmTrader()?'এখনো কোনো পোস্ট নেই।':'এখনো কেউ কিছু লেখেননি। প্রথম পোস্টটি আপনিই করুন।'}</p></div>`:''))+(CM.next?`<button class="btn line" data-act="cmOlder" ${CM.older?'disabled':''}>${CM.older?'আনা হচ্ছে…':'আগের পোস্ট দেখুন'}</button>`:''));
 cmWatch();if(ads.length)pcLoad()}
// a background read must not repaint the box somebody is writing in
PART.tpost=PART.comm=()=>{if(document.activeElement&&document.activeElement.id==='cmtext')return;cmPaint()};
// view counting: a post counts once per device when it is mostly on screen; sent in one small batch
let cmIO=null,cmQ=[],cmT=0;
function cmWatch(){if(!('IntersectionObserver'in window)||!cmOn())return;if(cmIO)cmIO.disconnect();const done=cmGet('fn_cm_viewed',{});
 cmIO=new IntersectionObserver(es=>{es.forEach(e=>{if(!e.isIntersecting)return;const id=e.target.dataset.pid;if(!id||done[id]||cmQ.includes(id))return;cmQ.push(id);cmIO.unobserve(e.target);clearTimeout(cmT);cmT=setTimeout(cmFlush,3000)})},{threshold:.6});
 document.querySelectorAll('.cmpost[data-pid]').forEach(el=>{if(!done[el.dataset.pid])cmIO.observe(el)})}
async function cmFlush(){const ids=cmQ.splice(0,8);if(!ids.length)return;const r=await postJSON(CM_URL,{action:'view',ids,dev:cmDev()},12000);
 if(r.ok){const d=cmGet('fn_cm_viewed',{});ids.forEach(i=>d[i]=1);const ks=Object.keys(d);if(ks.length>400)ks.slice(0,ks.length-400).forEach(k=>delete d[k]);cmSet('fn_cm_viewed',d)}
 if(cmQ.length)cmT=setTimeout(cmFlush,1500)}
async function cmLoad(){const b=CM.b;if(CM.busy===b||!CM.enabled)return;CM.busy=b;if(!CM.items.length){CM.state='loading';cmPaint()}
 try{const {r,j}=await request(CM_URL+(b==='t'?'&b=t':'')+(CM.bust?'&n='+Date.now():''),{},12000);if(b!==CM.b)return;CM.bust=false;if(!r.ok||!j||!j.success)throw 0;
  if(j.enabled===false){CM.enabled=false;CM.state='ok';return cmPaint()}
  CM.keep=pos(j.keepDays)||30;
  const got=cmRows(j.items),nx=CM_ID.test(j.next||'')?j.next:'',kept=nx?CM.items.filter(m=>m.id<nx):[];CM.items=[...kept,...got];if(!kept.length)CM.next=nx; // older pages already on screen stay
  CM.state='ok'}catch(e){if(b===CM.b)CM.state='fail'}finally{if(CM.busy===b)CM.busy='';if(b===CM.b&&cmOn())cmPaint()}} // the other board was opened meanwhile: this answer is not for it
const cmRows=l=>arr(l).filter(m=>CM_ID.test(m.id)).map(m=>({id:m.id,t:ts(m.t),name:txt(m.name,30),text:txt(m.text,600),c:CM_LAB[m.c]?m.c:'other',k:['q','d','b','w','s'].includes(m.k)?m.k:'',pt:CM_TAG[m.pt]?m.pt:'',lk:pos(m.lk),vn:pos(m.vn),re:CM_ID.test(m.re||'')?m.re:'',img:/^https:\/\//.test(m.img||'')?txt(m.img,300):'',who:txt(m.who,8),pid:txt(m.pid,20),ph:txt(m.ph,16),dt:txt(m.dt,60),mod:m.mod===true,up:pos(m.up),down:pos(m.down)}));
async function cmOlder(){if(CM.older||!CM.next)return;CM.older=true;cmPaint();const from=CM.next,b=CM.b;
 try{const {r,j}=await request(CM_URL+(b==='t'?'&b=t':'')+'&before='+from,{},12000);if(!r.ok||!j||!j.success)throw 0;if(from===CM.next){const have=new Set(CM.items.map(m=>m.id));CM.items=[...cmRows(j.items).filter(m=>!have.has(m.id)),...CM.items];CM.next=CM_ID.test(j.next||'')?j.next:''}}
 catch(e){toast('আগের পোস্ট আনা যায়নি, আবার চাপুন')}finally{CM.older=false;if(cmOn())cmPaint()}}
const cmStart=b=>{if(CM.was!==b){CM.was=b;CM.flt='all'}CM.older=false;CM.items=[];CM.next='';CM.state='idle';CM.enabled=true;CM.open='';CM.re='';CM.compose=false;CM.menu='';CM.bell=false;CM.find=false;CM.q='';cmLoad();if(b==='p')need('market',{quiet:true});else cmAskDir()};
LOAD.comm=()=>cmStart('p');LOAD.tpost=()=>cmStart('t');
// another profile type that stands in the dealer / paikar list may post too: asked once a day, only on this screen
async function cmAskDir(){const a=dirAuth();if(!a||cmTrader()||Date.now()-(Number(cmGet('fn_dir_tq',0))||0)<864e5)return;const r=await postJSON(DIR_URL,{action:'mine',...a},12000);if(!r.ok)return;cmSet('fn_dir_tq',Date.now());dirKeepT(r.row);if(CM.b==='t'&&cmOn()&&!CM.compose)cmPaint()}
Object.assign(INPUT,{cmname(el){CM.name=el.value},cmtext(el){CM.text=el.value},cmtopic(el){CM.topic=CM_LAB[el.value]?el.value:'other'},cmq(el){CM.q=el.value;clearTimeout(cmQT);cmQT=setTimeout(()=>{cmPaint();const i=$('#cmq');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}},250)}});
let cmQT=0;
Object.assign(CHANGE,{async cmphoto(el){const f=el.files&&el.files[0];el.value='';if(!f)return;
 try{let u=await shrink(f,900,.7);if(u.length>560000)u=await shrink(f,700,.55);if(u.length>560000)return toast('ছবিটি অনেক বড়, অন্য ছবি দিন');CM.photo=u;cmPaint()}catch(e){toast('ছবিটি পড়া যায়নি, অন্য ছবি দিন')}}});
const cmOne=id=>CM.items.find(x=>x.id===id);
Object.assign(A,{
 cmLoad(){CM.state='idle';CM.bust=true;cmLoad()},
 cmOlder(){cmOlder()},
 cmTab(e){CM.flt=CMB[CM.b].flt.some(t=>t[0]===e.dataset.id)?e.dataset.id:'all';cmPaint()},
 cmFind(){CM.find=!CM.find;CM.bell=false;if(!CM.find)CM.q='';cmPaint();const i=$('#cmq');if(i)i.focus()},
 cmBell(){CM.bell=!CM.bell;CM.find=false;if(CM.bell){const n=cmNotes(),sn={t:Date.now(),lk:{}};CM.items.filter(m=>!m.re&&cmMine(m)).forEach(m=>sn.lk[m.id]=m.lk);cmSet(cmSeenK(),sn)}cmPaint()},
 cmGoto(e){CM.bell=false;CM.open=e.dataset.id;cmPaint();const el=document.getElementById('cm-'+e.dataset.id);if(el)el.scrollIntoView({block:'start',behavior:'smooth'})},
 cmNew(){CM.compose=true;CM.re='';CM.kind='';CM.text='';CM.photo='';cmPaint();const t=$('#cmtext');if(t)t.focus()},
 cmNewQ(){CM.compose=true;CM.re='';CM.kind='q';CM.text='';CM.photo='';cmPaint();const t=$('#cmtext');if(t)t.focus()},
 cmNewK(e){const k=CM_K[e.dataset.id]?e.dataset.id:'';CM.compose=true;CM.re='';CM.kind=k;CM.text='';CM.photo='';cmPaint();const t=$('#cmtext');if(t)t.focus()},
 cmNewPhoto(){CM.compose=true;CM.re='';CM.kind='';CM.text='';CM.photo='';cmPaint();const f=document.querySelector('#cmfile input');if(f)f.click()},
 cmNewB(){const t=cmBatchText();if(!t)return toast('আগে একটি চলমান ব্যাচ যোগ করুন, তারপর রিপোর্ট দিতে পারবেন');CM.compose=true;CM.re='';CM.kind='b';CM.text=t;CM.photo='';cmPaint();const x=$('#cmtext');if(x)x.focus()},
 cmAnswer(e){CM.re=e.dataset.id;CM.compose=false;CM.text='';CM.photo='';cmPaint();const t=$('#cmtext');if(t)t.focus()},
 cmCancel(){CM.compose=false;CM.re='';CM.kind='';CM.text='';CM.photo='';cmPaint()},
 cmOpen(e){CM.open=CM.open===e.dataset.id?'':e.dataset.id;if(CM.re&&CM.re!==CM.open)CM.re='';cmPaint()},
 cmName(){CM.editName=true;cmPaint();const n=$('.cmform .cnamein');if(n)n.focus()},
 cmDrop(){CM.photo='';cmPaint()},
 cmMenu(e){CM.menu=CM.menu===e.dataset.id?'':e.dataset.id;cmPaint()},
 cmShare(e){const m=cmOne(e.dataset.id);CM.menu='';if(m)cmShare(m);cmPaint()},
 cmSave(e){const id=e.dataset.id,l=cmSaved(),i=l.findIndex(x=>x.id===id);CM.menu='';
  if(i>=0){l.splice(i,1);toast('সংরক্ষণ থেকে সরানো হয়েছে')}else{const m=cmOne(id);if(!m)return;l.unshift({id:m.id,t:m.t,name:m.name,text:m.text,img:m.img});toast('সংরক্ষণ করা হয়েছে')}
  cmSet('fn_cm_saved',l.slice(0,60));cmPaint()},
 async cmLike(e){const id=e.dataset.id,m=cmOne(id);if(!m)return;const all=cmLikes(),on=!all[id];
  if(on)all[id]=1;else delete all[id];cmSet('fn_cm_likes',all);m.lk=Math.max(0,m.lk+(on?1:-1));cmPaint();
  const r=await postJSON(CM_URL,{action:'like',id,v:on?1:0,dev:cmDev()},12000);
  if(!r.ok){const a=cmLikes();if(on)delete a[id];else a[id]=1;cmSet('fn_cm_likes',a);m.lk=Math.max(0,m.lk+(on?-1:1));cmPaint();toast(r.error||'পাঠানো যায়নি')}else{m.lk=pos(r.lk);cmPaint()}},
 cmDel(e){const id=e.dataset.id;CM.menu='';askYesNo('cmdel'+id,{title:'পোস্ট মুছবেন?',text:'পোস্ট ও তার সব উত্তর মুছে যাবে।',yes:'হ্যাঁ, মুছুন',no:'না, থাকুন',danger:true},async()=>{
  const r=await postJSON(CM_URL,{action:'del',id,dev:cmDev()},12000);if(!r.ok)return toast(r.error||'মোছা যায়নি');
  CM.items=CM.items.filter(x=>x.id!==id&&x.re!==id);cmPaint();toast('পোস্ট মুছে গেছে')})},
 async cmReport(e){const id=e.dataset.id;CM.menu='';const r=await postJSON(CM_URL,{action:'report',id,dev:cmDev()},12000);toast(r.ok?'রিপোর্ট পাঠানো হয়েছে, ধন্যবাদ':(r.error||'পাঠানো যায়নি'));cmPaint()},
 async cmVote(e){const id=e.dataset.id,want=Number(e.dataset.v),mv=cmVotes()[id]||0,send=mv===want?0:want;
  const r=await postJSON(CM_URL,{action:'vote',id,v:send,dev:cmDev()},12000);
  if(!r.ok)return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
  try{const all=cmVotes();if(send)all[id]=send;else delete all[id];const ks=Object.keys(all);if(ks.length>300)ks.slice(0,ks.length-300).forEach(k=>delete all[k]);localStorage.setItem('fn_cm_votes',JSON.stringify(all));if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(x){}
  const m=CM.items.find(x=>x.id===id);if(m){m.up=pos(r.up);m.down=pos(r.down)}cmPaint()},
 async cmSend(){if(CM.sending)return;const text=CM.text.trim(),name=(CM.name.trim()||pfChatName()),re=CM.re;
  if(!name)throw 'আপনার নাম লিখুন';if(badName(name)){CM.editName=true;cmPaint();const n=$('.cmform .cnamein');if(n)n.focus();throw 'নামে "এডমিন" বা "admin" চলবে না। শুধু আপনার নাম লিখুন'}if(text.length<3)throw 'কিছু লিখুন (অন্তত ৩ অক্ষর)';
  CM.sending=true;const b=$('#cmsend');if(b){b.disabled=true;b.textContent='পাঠানো হচ্ছে…'}
  const r=await postJSON(CM_URL,{text,name,b:CM.b,c:CM.b==='t'?'other':CM.topic,k:re?'':CM.kind,re,img:CM.photo||'',dev:cmDev(),...myContact(),...(typeof ptAuth==='function'&&ptAuth()?{gid:ptAuth().id,gauth:ptAuth().auth}:{}),website:$('#hp')?.value||''},40000);
  CM.sending=false;
  if(!r.ok){if(r.code==='TRADER')try{localStorage.removeItem('fn_dir_t')}catch(e){}cmPaint();return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}
  try{localStorage.setItem('fn_chat_name',name);if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(e){}
  CM.text='';CM.photo='';CM.compose=false;CM.re='';CM.kind='';CM.editName=false;if(re)CM.open=re;CM.state='idle';CM.bust=true;await cmLoad();toast(re?'উত্তর পাঠানো হয়েছে':'পোস্ট হয়ে গেছে')}
});
