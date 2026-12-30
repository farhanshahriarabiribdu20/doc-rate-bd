// ---------- আজকের প্রশ্ন (owner, 30 Dec 2026): a question with options on Home, set in the admin panel (api/_quiz.js) ----------
// The right answer comes only after answering. fn_quiz = this phone's last answer; its result stays for that day, then the place is empty until the next question.
SRC.quiz={u:'/api/gallery?quiz=1',pick:j=>{const q=j.q;if(j.success!==true)throw 0;return {q:q&&typeof q.q==='string'&&Array.isArray(q.o)&&q.o.length>1?{id:txt(q.id,20),q:txt(q.q,200),o:q.o.map(x=>txt(x,80)),tot:pos(q.tot)}:null}}};NET.quiz={data:null,state:'idle',at:0};
const QZ={busy:-1,pts:0},QZL=['ক','খ','গ','ঘ'];
const qzMine=()=>{const m=store('fn_quiz',null);return m&&typeof m==='object'&&Array.isArray(m.n)?m:null};
function qzCard(){const q=NET.quiz.data&&NET.quiz.data.q;if(!q)return '';const m=qzMine(),done=m&&m.id===q.id&&m.n.length===q.o.length;
 if(done&&m.day!==today())return '';
 const sum=done?m.n.reduce((a,b)=>a+b,0):0,tot=done?Math.max(sum,1):q.tot,ok=done&&m.c===m.a;
 return `<section class="card qzc" aria-label="আজকের প্রশ্ন"><div class="qzh">${img('bulb')}<b>আজকের প্রশ্ন</b>${tot?`<small>${bn(tot)} জন উত্তর দিয়েছেন</small>`:''}</div><p class="qzq">${esc(q.q)}</p>
<div class="qzo">${q.o.map((o,i)=>{if(!done)return `<button class="qzb${QZ.busy===i?' wait':''}" data-act="qzPick" data-i="${i}" ${QZ.busy>=0?'disabled':''}><i>${QZL[i]}</i><span>${esc(o)}</span></button>`;
  const p=Math.round((m.n[i]||0)*100/Math.max(sum,1)),k=i===m.a?'ok':i===m.c?'no':'';return `<div class="qzb res ${k}"><u style="width:${p}%"></u><i>${k==='ok'?'✓':k==='no'?'✕':QZL[i]}</i><span>${esc(o)}${i===m.c?'<em>আপনার উত্তর</em>':''}</span><b>${bn(p)}%</b></div>`}).join('')}</div>
${done?`<div class="qzr ${ok?'ok':'no'}" role="status"><b>${ok?'ঠিক উত্তর দিয়েছেন!':'উত্তরটা ঠিক হয়নি'}${m.p?` <em>+${bn(m.p)} পয়েন্ট</em>`:''}</b>${ok?'':`<p>সঠিক উত্তর: <strong>${esc(q.o[m.a])}</strong></p>`}${m.x?`<p>${esc(m.x)}</p>`:''}</div>`:''}</section>`}
function qzPaint(){const e=document.getElementById('homeQuiz');if(!e)return;const h=qzCard();if(e._h!==h){e._h=h;e.innerHTML=h}}
async function qzSend(id,c,quiet){const a=ptAuth(),r=await postJSON('/api/gallery?quiz=1',{action:'answer',id,c,dev:chatDev(),...(a?{gid:a.id,gauth:a.auth}:{})},20000),old=qzMine();
 if(r.ok&&Array.isArray(r.n)){keep('fn_quiz',{id,c:Number(r.c),a:Number(r.a),x:txt(r.x,400),n:r.n.map(pos),p:pos(r.pts)||(old&&old.id===id?old.p:0),day:old&&old.id===id?old.day:today(),at:Date.now()});return true}
 if(!quiet){toast(r.error||'পাঠানো যায়নি, আবার চেষ্টা করুন');if(r.code==='OVER'||r.status===410)need('quiz',{fresh:true,quiet:true})}return false}
{const p=PART.home;PART.home=()=>{p&&p();qzPaint()}}
{const p=LOAD.home;LOAD.home=()=>{p&&p();need('quiz',{quiet:true});const m=qzMine();if(m&&m.day===today()&&Date.now()-m.at>600000)qzSend(m.id,m.c,true).then(qzPaint)}} // newer percentages, at most every 10 minutes
{const w=WATCH.home;WATCH.home=()=>[...w(),'quiz'];EVERY.quiz=300000}
Object.assign(A,{async qzPick(e){if(QZ.busy>=0)return;const q=NET.quiz.data&&NET.quiz.data.q;if(!q)return;QZ.busy=Number(e.dataset.i);qzPaint();try{await qzSend(q.id,QZ.busy)}finally{QZ.busy=-1;qzPaint()}}});
