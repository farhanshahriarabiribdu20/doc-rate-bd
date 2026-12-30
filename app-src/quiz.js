// ---------- আজকের প্রশ্ন (owner, 30 Dec 2026): a vote on Home, the question is written in the admin panel (api/_quiz.js) ----------
// Nobody sets a right answer: the option with the most votes wins. The votes are shown after voting, so nobody just follows the others. fn_quiz = this phone's vote {id,c,n}.
const qzN=(v,o)=>Array.isArray(v)&&v.length===o?v.map(pos):null;
SRC.quiz={u:'/api/gallery?quiz=1',pick:j=>{const q=j.q,p=j.prev;if(j.success!==true)throw 0;const ok=q&&typeof q.q==='string'&&Array.isArray(q.o)&&q.o.length>1;
 return {q:ok?{id:txt(q.id,20),q:txt(q.q,200),o:q.o.map(x=>txt(x,80)),n:qzN(q.n,q.o.length)||q.o.map(()=>0)}:null,p:p&&Array.isArray(p.w)&&p.w.length?{q:txt(p.q,200),w:p.w.map(x=>txt(x,80)),n:pos(p.n)}:null}}};NET.quiz={data:null,state:'idle',at:0};
const QZ={busy:-1},QZL=['ক','খ','গ','ঘ'],qzSum=l=>l.reduce((a,b)=>a+b,0);
const qzMine=()=>{const m=store('fn_quiz',null);return m&&typeof m==='object'&&Array.isArray(m.n)?m:null};
function qzCard(){const d=NET.quiz.data,q=d&&d.q;if(!q)return '';const m=qzMine(),done=m&&m.id===q.id&&m.n.length===q.o.length;
 const n=done&&qzSum(m.n)>qzSum(q.n)?m.n:q.n,sum=qzSum(n),top=Math.max(...n),lead=n.filter(x=>x===top).length; // right after voting the shared copy can be a minute old
 return `<section class="card qzc" aria-label="আজকের প্রশ্ন"><div class="qzh">${img('bulb')}<b>আজকের প্রশ্ন</b>${sum?`<small>${bn(sum)} জন ভোট দিয়েছেন</small>`:''}</div><p class="qzq">${esc(q.q)}</p>
<div class="qzo">${q.o.map((o,i)=>{if(!done)return `<button class="qzb${QZ.busy===i?' wait':''}" data-act="qzPick" data-i="${i}" ${QZ.busy>=0?'disabled':''}><i>${QZL[i]}</i><span>${esc(o)}</span></button>`;
  const p=Math.round(n[i]*100/Math.max(sum,1)),w=n[i]===top&&top>0,s=[i===m.c?'আপনার ভোট':'',w?(lead>1?'সমান ভোট':'এগিয়ে আছে'):''].filter(Boolean).join(' · ');
  return `<div class="qzb res ${w?'ok':''}"><u style="width:${p}%"></u><i>${i===m.c?'✓':QZL[i]}</i><span>${esc(o)}${s?`<em>${s}</em>`:''}</span><b>${bn(n[i])} জন<small>${bn(p)}%</small></b></div>`}).join('')}</div>
${d.p?`<p class="qzp"><small>আগের প্রশ্ন: ${esc(d.p.q)}</small><b>${d.p.w.length>1?`সমান ভোট: ${esc(d.p.w.join(', '))}`:`জিতেছে: ${esc(d.p.w[0])}`} (${bn(d.p.n)} ভোট)</b></p>`:''}</section>`}
function qzPaint(){const e=document.getElementById('homeQuiz');if(!e)return;const h=qzCard();if(e._h!==h){e._h=h;e.innerHTML=h}}
async function qzSend(id,c){const a=ptAuth(),r=await postJSON('/api/gallery?quiz=1',{action:'answer',id,c,dev:chatDev(),...(a?{gid:a.id,gauth:a.auth}:{})},20000);
 if(r.ok&&Array.isArray(r.n))return keep('fn_quiz',{id,c:Number(r.c),n:r.n.map(pos)});
 toast(r.error||'পাঠানো যায়নি, আবার চেষ্টা করুন');if(r.code==='OVER'||r.status===410)need('quiz',{fresh:true,quiet:true})}
{const p=PART.home;PART.home=()=>{p&&p();qzPaint()}}
{const p=LOAD.home;LOAD.home=()=>{p&&p();need('quiz',{quiet:true})}}
{const w=WATCH.home;WATCH.home=()=>[...w(),'quiz'];EVERY.quiz=120000}
Object.assign(A,{async qzPick(e){if(QZ.busy>=0)return;const q=NET.quiz.data&&NET.quiz.data.q;if(!q)return;QZ.busy=Number(e.dataset.i);qzPaint();try{await qzSend(q.id,QZ.busy)}finally{QZ.busy=-1;qzPaint()}}});
