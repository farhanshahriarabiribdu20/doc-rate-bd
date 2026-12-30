// ---------- আজকের প্রশ্ন (owner, 30 Dec 2026): a vote on Home, the question is written in the admin panel (api/_quiz.js) ----------
// Nobody sets a right answer: the option with the most votes wins. The votes are shown after voting, so nobody just follows the others. fn_quiz = this phone's vote {id,c,n}.
const qzN=(v,o)=>Array.isArray(v)&&v.length===o?v.map(pos):null;
SRC.quiz={u:'/api/gallery?quiz=1',pick:j=>{const q=j.q,p=j.prev;if(j.success!==true)throw 0;const ok=q&&typeof q.q==='string'&&Array.isArray(q.o)&&q.o.length>1;
 return {q:ok?{id:txt(q.id,20),q:txt(q.q,200),o:q.o.map(x=>txt(x,80)),n:qzN(q.n,q.o.length)||q.o.map(()=>0)}:null,p:p&&Array.isArray(p.w)&&p.w.length?{q:txt(p.q,200),w:p.w.map(x=>txt(x,80)),n:pos(p.n)}:null}}};NET.quiz={data:null,state:'idle',at:0};
const QZ={busy:-1},QZL=['ক','খ','গ','ঘ'],qzSum=l=>l.reduce((a,b)=>a+b,0);
const qzMine=()=>{const m=store('fn_quiz',null);return m&&typeof m==='object'&&Array.isArray(m.n)?m:null};
// likes and comments = piccom.js / api/_piccom.js with an id made from the question's id (the server makes the same one: quizPic)
const qzPic=id=>`q-${id.slice(1,-4)}-${id.slice(-4)}00`;
const qzShBtn=`<button data-act="qzShare" aria-label="শেয়ার">${CMI.share}<span>শেয়ার</span></button>`;
const qzSoc=q=>{const id=qzPic(q.id);return /^q-[a-z0-9]{6,12}-[a-f0-9]{6}$/.test(id)?`<div class="pcslot qzsoc" data-pcs="${id}">${pcBarIn(id)}</div>`:''};
// a picture to post: the question and its options, never the votes (people should vote for themselves)
async function qzPoster(q){try{for(const w of[500,700])await document.fonts.load(w+" 40px 'Noto Sans Bengali'",'প্রশ্ন')}catch(e){}
 const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),font=(w,n)=>x.font=`${w} ${n}px 'Noto Sans Bengali',sans-serif`;
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0a3d19');g.addColorStop(1,'#1b7a2f');x.fillStyle=g;x.fillRect(0,0,W,H);
 const wrap=(t,w,max)=>{const l=[];let s='';for(const p of t.split(/\s+/)){const n=s?s+' '+p:p;if(x.measureText(n).width>w&&s){l.push(s);s=p}else s=n}if(s)l.push(s);return l.length>max?[...l.slice(0,max-1),l[max-1]+'…']:l};
 x.textAlign='center';x.fillStyle='#ffc928';font(700,46);x.fillText('আজকের প্রশ্ন',W/2,120);
 let n=68,l;do{font(700,n);l=wrap(q.q,W-140,9);n-=4}while(l.length>3&&n>40);n+=4;l=l.slice(0,5);x.fillStyle='#fff';let y=120+n*1.7;for(const t of l){x.fillText(t,W/2,y,W-120);y+=n*1.42}
 const bh=Math.min(140,(H-300-y)/q.o.length-22);y=Math.max(y+6,(y+H-290-q.o.length*(bh+22))/2+10);x.textBaseline='middle';
 q.o.forEach((o,i)=>{x.fillStyle='#fff';x.beginPath();if(x.roundRect)x.roundRect(80,y,W-160,bh,30);else x.rect(80,y,W-160,bh);x.fill();x.fillStyle='#1b7a2f';x.beginPath();x.arc(80+bh/2+6,y+bh/2,bh*.32,0,7);x.fill();
  x.fillStyle='#fff';font(700,bh*.32);x.fillText(QZL[i],80+bh/2+6,y+bh/2+3);x.textAlign='left';x.fillStyle='#14231a';font(700,46);x.fillText(o,80+bh+18,y+bh/2+3,W-200-bh);x.textAlign='center';y+=bh+22});
 x.textBaseline='alphabetic';x.fillStyle='#cfe9d5';font(500,42);x.fillText('আপনার ভোট দিন ফসল নেক্সা অ্যাপে',W/2,H-222,W-110);
 x.fillStyle='#ffc928';x.fillRect(0,H-190,W,190);x.fillStyle='#0a3d19';font(700,50);x.fillText('Play Store-এ লিখুন: FosholNexa',W/2,H-104,W-90);font(500,36);x.fillText('fosholnexa.com',W/2,H-46);return c}
function qzCard(){const d=NET.quiz.data,q=d&&d.q;if(!q)return '';const m=qzMine(),done=m&&m.id===q.id&&m.n.length===q.o.length;
 const n=done&&qzSum(m.n)>qzSum(q.n)?m.n:q.n,sum=qzSum(n),top=Math.max(...n),lead=n.filter(x=>x===top).length; // right after voting the shared copy can be a minute old
 return `<section class="card qzc" aria-label="আজকের প্রশ্ন"><div class="qzh">${img('bulb')}<b>আজকের প্রশ্ন</b>${sum?`<small>${bn(sum)} জন ভোট দিয়েছেন</small>`:''}</div><p class="qzq">${esc(q.q)}</p>
<div class="qzo">${q.o.map((o,i)=>{if(!done)return `<button class="qzb${QZ.busy===i?' wait':''}" data-act="qzPick" data-i="${i}" ${QZ.busy>=0?'disabled':''}><i>${QZL[i]}</i><span>${esc(o)}</span></button>`;
  const p=Math.round(n[i]*100/Math.max(sum,1)),w=n[i]===top&&top>0,s=[i===m.c?'আপনার ভোট':'',w?(lead>1?'সমান ভোট':'এগিয়ে আছে'):''].filter(Boolean).join(' · ');
  return `<div class="qzb res ${w?'ok':''}"><u style="width:${p}%"></u><i>${i===m.c?'✓':QZL[i]}</i><span>${esc(o)}${s?`<em>${s}</em>`:''}</span><b>${bn(n[i])} জন<small>${bn(p)}%</small></b></div>`}).join('')}</div>
${d.p?`<p class="qzp"><small>আগের প্রশ্ন: ${esc(d.p.q)}</small><b>${d.p.w.length>1?`সমান ভোট: ${esc(d.p.w.join(', '))}`:`জিতেছে: ${esc(d.p.w[0])}`} (${bn(d.p.n)} ভোট)</b></p>`:''}${qzSoc(q)}</section>`}
function qzPaint(){const e=document.getElementById('homeQuiz');if(!e)return;const h=qzCard();if(e._h!==h){e._h=h;e.innerHTML=h}
 const s=e.querySelector('.pcslot');if(s&&(!PC.pics[s.dataset.pcs]||Date.now()-PC.got>120000))pcLoad()}
async function qzSend(id,c){const a=ptAuth(),r=await postJSON('/api/gallery?quiz=1',{action:'answer',id,c,dev:chatDev(),...(a?{gid:a.id,gauth:a.auth}:{})},20000);
 if(r.ok&&Array.isArray(r.n))return keep('fn_quiz',{id,c:Number(r.c),n:r.n.map(pos)});
 toast(r.error||'পাঠানো যায়নি, আবার চেষ্টা করুন');if(r.code==='OVER'||r.status===410)need('quiz',{fresh:true,quiet:true})}
{const p=PART.home;PART.home=()=>{p&&p();qzPaint()}}
{const p=LOAD.home;LOAD.home=()=>{p&&p();need('quiz',{quiet:true})}}
{const w=WATCH.home;WATCH.home=()=>[...w(),'quiz'];EVERY.quiz=120000}
Object.assign(A,{qzShare(){const q=NET.quiz.data&&NET.quiz.data.q;if(q)bkShOpen({title:q.q,file:'fosholnexa-proshno.png',poster:()=>qzPoster(q),txt:`💡 আজকের প্রশ্ন\n\n${q.q}\n\n${q.o.map((o,i)=>`${QZL[i]}) ${o}`).join('\n')}\n\nআপনার ভোট দিন ফসল নেক্সা অ্যাপে:\n${PLAYLINK}`})},
 async qzPick(e){if(QZ.busy>=0)return;const q=NET.quiz.data&&NET.quiz.data.q;if(!q)return;QZ.busy=Number(e.dataset.i);qzPaint();try{await qzSend(q.id,QZ.busy)}finally{QZ.busy=-1;qzPaint()}}});
