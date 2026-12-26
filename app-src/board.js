// Leaderboard: points for rates, answers, posts and messages (server: api/_points.js, /api/rate-submissions?pt=1). Reads only here.
const PT_URL='/api/rate-submissions?pt=1',PT_TYPE={farmer:'খামারি',dealer:'ডিলার',paikar:'পাইকার',vet:'পশু চিকিৎসক',visitor:'ভিজিটর'};
const PT_LV=[[1000,'প্লাটিনাম','💎'],[500,'গোল্ড','🥇'],[200,'সিলভার','🥈'],[50,'ব্রোঞ্জ','🥉'],[0,'নতুন সদস্য','🌱']];
const BD={tab:'week',data:null,me:null,state:'idle',enabled:true};
const ptLevel=n=>PT_LV.find(l=>n>=l[0]);
const ptNext=n=>[...PT_LV].reverse().find(l=>l[0]>n);
const ptAuth=()=>{try{const l=JSON.parse(localStorage.getItem('fn_pf')||'null');return l&&l.id&&l.auth?{id:l.id,auth:l.auth}:null}catch(e){return null}};
const ptCard=()=>`<button class="card task cmslim" data-go="board"><span class="cmi">${img('trophy')}</span><span class="cmtx"><b>লিডারবোর্ড</b></span><b>›</b></button>`;
function boardMe(){const m=BD.me;if(!ptAuth())return `<div class="card bdme"><b>পয়েন্ট জমাতে প্রোফাইলে লগইন করুন</b></div>`;
 if(!m)return '';const lv=ptLevel(m.tot),nx=ptNext(m.tot),pct=nx?Math.max(4,Math.round((m.tot-lv[0])*100/(nx[0]-lv[0]))):100;
 return `<div class="card bdme"><div class="bdlv"><span class="bdic">${lv[2]}</span><div><b>${lv[1]}</b><small>মোট ${bn(m.tot)} পয়েন্ট</small></div></div>
 <div class="bdbar"><i style="width:${pct}%"></i></div><small class="bdnx">${nx?`পরের ধাপ ${nx[1]}: আরও ${bn(nx[0]-m.tot)} পয়েন্ট`:'সর্বোচ্চ ধাপে আছেন'}</small>
 <div class="bdst"><div><b>${bn(m.w)}</b><small>এই সপ্তাহ${m.rankWk?' · '+bn(m.rankWk)+' নম্বর':''}</small></div><div><b>${m.rankTot?bn(m.rankTot):'—'}</b><small>সর্বকালীন র‍্যাংক</small></div><div><b>${bn(m.today)}/${bn(m.cap||40)}</b><small>আজকের পয়েন্ট</small></div></div></div>`}
function boardRow(x){const me=BD.me&&BD.me.i===x.i,medal=x.r===1?'🥇':x.r===2?'🥈':x.r===3?'🥉':bn(x.r);
 return `<div class="bdrow ${me?'me':''} ${x.r<=3?'top':''}"><span class="bdr">${medal}</span>${av(x.n,'cmav sm',avKey({pid:x.i}))}<div class="bdn"><b>${esc(x.n)}${me?' (আপনি)':''}${x.t==='admin'?ADMB:''}</b><small>${PT_TYPE[x.t]?PT_TYPE[x.t]+' · ':''}${esc(x.d||'')}</small></div><span class="bdp">${bn(x.p)}<small>পয়েন্ট</small></span></div>`}
V.board=()=>head('লিডারবোর্ড','trophy','home')+`<main><div id="bdme"></div><div class="chips"><button class="small ${BD.tab==='week'?'on':''}" data-act="bdTab" data-id="week">এই সপ্তাহ</button><button class="small ${BD.tab==='total'?'on':''}" data-act="bdTab" data-id="total">সর্বকালীন</button></div><div id="bdlist"></div>
<div class="card bdhow"><b>কিভাবে পয়েন্ট পাবেন</b><ul><li><span>রেট পাঠালে</span><b>+৫</b></li><li><span>চ্যাটে দর কার্ড দিলে</span><b>+৫</b></li><li><span>কারও প্রশ্নের উত্তর দিলে</span><b>+৩</b></li><li><span>খামারি আড্ডায় পোস্ট করলে</span><b>+২</b></li><li><span>চ্যাটে মেসেজ দিলে</span><b>+১</b></li></ul><small>দিনে সর্বোচ্চ ৪০ পয়েন্ট। সপ্তাহের তালিকা প্রতি শনিবার রাত থেকে নতুন হয়।</small></div></main>`;
function boardPaint(){if(view!=='board')return;fill('#bdme',boardMe());
 document.querySelectorAll('[data-act="bdTab"]').forEach(b=>{const on=b.dataset.id===BD.tab;b.classList.toggle('on',on)});
 if(!BD.enabled)return fill('#bdlist','<div class="card">লিডারবোর্ড এখন চালু নেই।</div>');
 if(BD.state==='loading'&&!BD.data)return fill('#bdlist','<div class="skel" aria-busy="true"><i></i><i></i><i></i></div>');
 if(BD.state==='fail'&&!BD.data)return fill('#bdlist','<button class="rtdot" data-act="bdLoad">↻ আবার আনুন</button>');
 const l=BD.data?BD.data[BD.tab]||[]:[];
 fill('#bdlist',l.length?`<div class="card bdlist">${l.map(boardRow).join('')}</div>`:empty('trophy','এখনো কেউ পয়েন্ট পাননি। প্রথম হোন!',''))}
async function boardLoad(){BD.state='loading';boardPaint();
 try{const {r,j}=await request(PT_URL+(BD.fresh?'&n='+Date.now():''),{},12000);if(!r.ok||!j||!j.success)throw 0;if(j.enabled===false){BD.enabled=false;BD.state='ok';return}
  const cl=a=>(Array.isArray(a)?a:[]).slice(0,30).map(x=>({r:+x.r||0,i:String(x.i||''),n:txt(x.n,30),t:x.t,d:txt(x.d,20),p:+x.p||0}));
  BD.data={week:cl(j.week),total:cl(j.total)};BD.state='ok';BD.fresh=0}catch(e){BD.state='fail'}
 const a=ptAuth();if(a){try{const r=await postJSON(PT_URL,{action:'me',...a},12000);if(r.ok)BD.me={i:r.i,tot:+r.tot||0,w:+r.w||0,today:+r.today||0,rankTot:+r.rankTot||0,rankWk:+r.rankWk||0,cap:+r.cap||40}}catch(e){}}
 boardPaint()}
LOAD.board=()=>{BD.enabled=true;BD.data=null;BD.me=null;BD.fresh=1;boardLoad()};
Object.assign(A,{bdTab(e){BD.tab=e.dataset.id==='total'?'total':'week';boardPaint()},bdLoad(){boardLoad()}});
