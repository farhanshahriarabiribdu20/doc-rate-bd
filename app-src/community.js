// ---------- কমিউনিটি বোর্ড: প্রশ্ন, অভিজ্ঞতা ও ছবি; ৭ দিন পর সব নিজে থেকে মুছে যায় ----------
// /api/rate-submissions?cm=1 (Supabase only). No polling: the list loads when the screen opens, after you post/vote, and with the
// "নতুন করে আনুন" button. The server never returns rows older than 7 days and really deletes them (with their pictures).
const CM={items:[],state:'idle',enabled:true,tab:'all',open:'',compose:false,re:'',text:'',name:'',topic:'other',photo:'',sending:false,keep:7};
try{CM.name=localStorage.getItem('fn_chat_name')||''}catch(e){}
const CM_URL='/api/rate-submissions?cm=1',CM_ID=/^p-\d{13}-[a-f0-9]{6}$/;
const CM_TOPICS=[['rate','রেট'],['dis','রোগ'],['feed','ফিড'],['sell','কেনাবেচা'],['other','অন্যান্য']],CM_LAB=Object.fromEntries(CM_TOPICS);
const cmVotes=()=>{try{return JSON.parse(localStorage.getItem('fn_cm_votes'))||{}}catch(e){return {}}};
const cmDev=()=>{try{let id=localStorage.getItem('fn_app_uid');if(!/^[a-z0-9]{16,40}$/.test(id||'')){id=Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('fn_app_uid',id)}return id}catch(e){return ''}};
const cmWho=()=>{try{return localStorage.getItem('fn_chat_who')||''}catch(e){return ''}};
const cmLeft=t=>Math.max(1,Math.ceil((t+CM.keep*864e5-Date.now())/864e5));
const cmAgo=t=>{const m=Math.max(0,Math.round((Date.now()-t)/6e4));if(m<1)return 'এখনই';if(m<60)return bn(m)+' মিনিট আগে';const h=Math.round(m/60);if(h<24)return bn(h)+' ঘণ্টা আগে';return bn(Math.round(h/24))+' দিন আগে'};
const cmText=s=>esc(s).replace(/\n/g,'<br>');
const cmHomeCard=()=>`<button class="card task" data-go="comm"><span style="font-size:28px">👥</span><span style="flex:1"><b>কমিউনিটি <em class="nw">নতুন</em></b><br><small>প্রশ্ন করুন, ছবি দিন, অভিজ্ঞতা শেয়ার করুন</small></span><b>›</b></button>`;
V.comm=()=>head('কমিউনিটি','rooster','home','প্রশ্ন, অভিজ্ঞতা ও ছবি: সবার সঙ্গে')+`<main>
<div class="testbar"><b>🗑 ${bn(CM.keep)} দিন পর সব মুছে যায়:</b> পোস্ট, উত্তর আর ছবি, কিছুই জমা থাকে না। শুধু খামার ও বাজারের কথা লিখুন। লিংক, গালি বা বিজ্ঞাপন দেওয়া যাবে না, এমন লেখা মুছে ফেলা হয় ও পাঠানো বন্ধ করা হয়।</div>
<div id="cmtabs" class="ctabs"></div><div id="cmtop"></div><div id="cmstat"></div><div id="cmlist" class="cmlist"></div></main>`;
function cmComposer(re){const hasName=!!CM.name.trim()&&!CM.editName;
 return `<div class="card cmform">${re?'':`<b>✍ নতুন পোস্ট</b>`}
 ${hasName?`<button class="chip" data-act="cmName">✏ ${esc(CM.name)}</button>`:`<input class="cnamein" data-input="cmname" maxlength="30" value="${esc(CM.name)}" placeholder="আপনার নাম লিখুন (সবাই দেখবে)" aria-label="আপনার নাম">`}
 ${re?'':`<select class="ctopic" data-input="cmtopic" aria-label="বিষয়">${CM_TOPICS.map(t=>`<option value="${t[0]}" ${CM.topic===t[0]?'selected':''}>বিষয়: ${t[1]}</option>`).join('')}</select>`}
 <textarea id="cmtext" class="plain" rows="${re?2:4}" maxlength="${re?300:600}" data-input="cmtext" placeholder="${re?'আপনার উত্তর লিখুন…':'কী জানতে চান বা কী শেয়ার করবেন? যেমন: শীতে বাচ্চার ঘরে কত তাপমাত্রা রাখেন?'}" aria-label="লেখা">${esc(CM.text)}</textarea>
 <div class="cmpic">${CM.photo?`<img src="${esc(CM.photo)}" alt="বাছাই করা ছবি"><button class="small" data-act="cmDrop">ছবি সরান</button>`:`<label class="small cmfile">📷 ছবি দিন (ইচ্ছা হলে)<input type="file" accept="image/*" data-change="cmphoto" hidden></label>`}</div>
 <div class="cmbtns"><button class="btn gold" data-act="cmSend" id="cmsend">${CM.sending?'পাঠানো হচ্ছে…':re?'উত্তর পাঠান':'পোস্ট করুন'}</button><button class="small" data-act="cmCancel">বাতিল</button></div>${hp}</div>`}
function cmVoteBar(m){const mine=m.who&&m.who===cmWho(),mv=cmVotes()[m.id]||0;
 const badge=m.up>=3&&m.up>=2*m.down?'<em class="newb ok">বেশি জন ঠিক বলেছেন</em>':m.down>=3&&m.down>m.up?'<em class="newb bad">সন্দেহজনক, যাচাই করে নিন</em>':'';
 if(mine)return `<div class="votes"><small>${bn(m.up)} জন ঠিক · ${bn(m.down)} জন ভুল বলেছেন</small>${badge}</div>`;
 return `<div class="votes"><button class="small ${mv===1?'on':''}" data-act="cmVote" data-id="${m.id}" data-v="1" aria-pressed="${mv===1}">✅ ঠিক আছে ${m.up?bn(m.up):''}</button><button class="small ${mv===-1?'bad':''}" data-act="cmVote" data-id="${m.id}" data-v="-1" aria-pressed="${mv===-1}">❌ ভুল ${m.down?bn(m.down):''}</button>${badge}</div>`}
function cmReply(r){const mine=r.who&&r.who===cmWho();
 return `<div class="cmrep ${mine?'me':''}"><b class="nm" style="color:hsl(${chatHue(r.name)} 55% 30%)">${esc(r.name)}</b>${r.mod?'<em class="modb">অ্যাডমিন</em>':''}<small> · ${cmAgo(r.t)}</small><p>${cmText(r.text)}</p>${r.img?`<img class="cmimg" loading="lazy" src="${esc(r.img)}" alt="ছবি">`:''}${cmVoteBar(r)}</div>`}
function cmPost(p,reps){const open=CM.open===p.id,mine=p.who&&p.who===cmWho();
 return `<article class="card cmpost ${p.mod?'adm':''}" id="cm-${p.id}"><div class="cmh"><b class="nm" style="color:hsl(${chatHue(p.name)} 55% 30%)">${esc(p.name)}</b>${p.mod?'<em class="modb">অ্যাডমিন</em>':''}<em class="tp">${CM_LAB[p.c]||'অন্যান্য'}</em><small>${cmAgo(p.t)}</small></div>
 <p class="cmtx">${cmText(p.text)}</p>${p.img?`<img class="cmimg" loading="lazy" src="${esc(p.img)}" alt="পোস্টের ছবি">`:''}
 <div class="cmf"><button class="small" data-act="cmOpen" data-id="${p.id}" aria-expanded="${open}">💬 ${reps.length?bn(reps.length)+' টি উত্তর':'উত্তর দিন'}</button><small class="cmleft">🗑 আর ${bn(cmLeft(p.t))} দিন থাকবে${mine?' · আপনার পোস্ট':''}</small></div>
 ${open?`<div class="cmreps">${reps.map(cmReply).join('')}${CM.re===p.id?cmComposer(p.id):`<button class="btn line" data-act="cmAnswer" data-id="${p.id}">↪ আপনিও উত্তর দিন</button>`}</div>`:''}</article>`}
function cmPaint(){const posts=CM.items.filter(m=>!m.re&&(CM.tab==='all'||m.c===CM.tab)).sort((a,b)=>b.t-a.t);
 const reps=new Map();CM.items.filter(m=>m.re).sort((a,b)=>a.t-b.t).forEach(m=>{(reps.get(m.re)||reps.set(m.re,[]).get(m.re)).push(m)});
 fill('#cmtabs',`<div class="chips scroll">${[['all','সব'],...CM_TOPICS].map(t=>`<button class="small ${CM.tab===t[0]?'on':''}" data-act="cmTab" data-id="${t[0]}" aria-pressed="${CM.tab===t[0]}">${t[1]}</button>`).join('')}</div>`);
 fill('#cmtop',CM.enabled?(CM.compose&&!CM.re?cmComposer(''):`<div class="cmbtns"><button class="btn gold" data-act="cmNew">✍ নতুন পোস্ট লিখুন</button><button class="small" data-act="cmLoad">↻ নতুন করে আনুন</button></div>`):'');
 fill('#cmstat',CM.state==='fail'?`<div class="testbar"><b>লেখা আনা যায়নি।</b> ইন্টারনেট দেখে আবার চেষ্টা করুন। <button class="small" data-act="cmLoad">আবার আনুন</button></div>`:CM.state==='loading'&&!CM.items.length?'<p class="mut">আনা হচ্ছে…</p>':'');
 if(!CM.enabled)return fill('#cmlist','<div class="card">কমিউনিটি এখন চালু নেই। পরে আবার দেখুন।</div>');
 fill('#cmlist',posts.length?posts.map(p=>cmPost(p,reps.get(p.id)||[])).join(''):(CM.state==='ok'?`<div class="card">${CM.items.some(m=>!m.re)?'এই বিষয়ে এখনো কেউ লেখেননি।':'এখনো কেউ কিছু লেখেননি। প্রথম পোস্টটি আপনিই করুন।'}</div>`:''))}
PART.comm=cmPaint;
async function cmLoad(){if(CM.busy||!CM.enabled)return;CM.busy=true;if(!CM.items.length){CM.state='loading';cmPaint()}
 try{const {r,j}=await request(CM_URL+(CM.bust?'&n='+Date.now():''),{},12000);CM.bust=false;if(!r.ok||!j||!j.success)throw 0;
  if(j.enabled===false){CM.enabled=false;CM.state='ok';return cmPaint()}
  CM.keep=pos(j.keepDays)||7;
  CM.items=arr(j.items).filter(m=>CM_ID.test(m.id)).map(m=>({id:m.id,t:ts(m.t),name:txt(m.name,30),text:txt(m.text,600),c:CM_LAB[m.c]?m.c:'other',re:CM_ID.test(m.re||'')?m.re:'',img:/^https:\/\//.test(m.img||'')?txt(m.img,300):'',who:txt(m.who,8),mod:m.mod===true,up:pos(m.up),down:pos(m.down)}));
  CM.state='ok'}catch(e){CM.state='fail'}finally{CM.busy=false;if(view==='comm')cmPaint()}}
LOAD.comm=()=>{CM.items=[];CM.state='idle';CM.enabled=true;CM.open='';CM.re='';CM.compose=false;cmLoad()};
Object.assign(INPUT,{cmname(el){CM.name=el.value},cmtext(el){CM.text=el.value},cmtopic(el){CM.topic=CM_LAB[el.value]?el.value:'other'}});
Object.assign(CHANGE,{async cmphoto(el){const f=el.files&&el.files[0];el.value='';if(!f)return;
 try{let u=await shrink(f,900,.7);if(u.length>560000)u=await shrink(f,700,.55);if(u.length>560000)return toast('ছবিটি অনেক বড়, অন্য ছবি দিন');CM.photo=u;cmPaint()}catch(e){toast('ছবিটি পড়া যায়নি, অন্য ছবি দিন')}}});
Object.assign(A,{
 cmLoad(){CM.state='idle';CM.bust=true;cmLoad()},
 cmTab(e){CM.tab=e.dataset.id==='all'||CM_LAB[e.dataset.id]?e.dataset.id:'all';cmPaint()},
 cmNew(){CM.compose=true;CM.re='';CM.text='';CM.photo='';cmPaint();const t=$('#cmtext');if(t)t.focus()},
 cmAnswer(e){CM.re=e.dataset.id;CM.compose=false;CM.text='';CM.photo='';cmPaint();const t=$('#cmtext');if(t)t.focus()},
 cmCancel(){CM.compose=false;CM.re='';CM.text='';CM.photo='';cmPaint()},
 cmOpen(e){CM.open=CM.open===e.dataset.id?'':e.dataset.id;if(CM.re&&CM.re!==CM.open)CM.re='';cmPaint()},
 cmName(){CM.editName=true;cmPaint();const n=$('.cmform .cnamein');if(n)n.focus()},
 cmDrop(){CM.photo='';cmPaint()},
 async cmVote(e){const id=e.dataset.id,want=Number(e.dataset.v),mv=cmVotes()[id]||0,send=mv===want?0:want;
  const r=await postJSON(CM_URL,{action:'vote',id,v:send,dev:cmDev()},12000);
  if(!r.ok)return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।');
  try{const all=cmVotes();if(send)all[id]=send;else delete all[id];const ks=Object.keys(all);if(ks.length>300)ks.slice(0,ks.length-300).forEach(k=>delete all[k]);localStorage.setItem('fn_cm_votes',JSON.stringify(all));if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(x){}
  const m=CM.items.find(x=>x.id===id);if(m){m.up=pos(r.up);m.down=pos(r.down)}cmPaint()},
 async cmSend(){if(CM.sending)return;const text=CM.text.trim(),name=CM.name.trim(),re=CM.re;
  if(!name)throw 'আপনার নাম লিখুন';if(text.length<3)throw 'কিছু লিখুন (অন্তত ৩ অক্ষর)';
  CM.sending=true;const b=$('#cmsend');if(b){b.disabled=true;b.textContent='পাঠানো হচ্ছে…'}
  const r=await postJSON(CM_URL,{text,name,c:CM.topic,re,img:CM.photo||'',dev:cmDev(),website:$('#hp')?.value||''},40000);
  CM.sending=false;
  if(!r.ok){cmPaint();return toast(r.error||'পাঠানো যায়নি। ইন্টারনেট দেখে আবার চেষ্টা করুন।')}
  try{localStorage.setItem('fn_chat_name',name);if(r.who)localStorage.setItem('fn_chat_who',r.who)}catch(e){}
  CM.text='';CM.photo='';CM.compose=false;CM.re='';CM.editName=false;if(re)CM.open=re;CM.state='idle';CM.bust=true;await cmLoad();toast(re?'উত্তর পাঠানো হয়েছে':'পোস্ট হয়ে গেছে')}
});
