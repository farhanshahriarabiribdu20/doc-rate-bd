// ---------- পেইড বই (owner, 2 Jan 2027): sample pages, price, bKash / Nagad / Rocket by hand, PDF after the admin confirmed ----------
// Server: api/_paidbooks.js. The list comes with the free books (`paid` of ?books=1), the PDF address only from {action:'get'} after the payment was checked.
// GOOGLE PLAY: an app from Play must not sell a digital book with another payment than Google's, and must not point to one. So inside the Android app (PBAPK) there is
// no price, no buy button and no link to buy: only the sample, and the download for a book that this Gmail bought on the web. Never remove that check.
const PB_URL='/api/gallery?pb=1',PBAPK=!!window.FNApp,PBID=/^b-[a-z0-9]{6,12}-[a-f0-9]{6}$/;
const PBW=[['bkash','বিকাশ'],['nagad','নগদ'],['rocket','রকেট']]; // = WAYS in api/_paidbooks.js
const PB={mine:[],had:[],pay:{},state:'idle',f:{},busy:false};
const pbClean=l=>arr(l).filter(b=>b&&PBID.test(b.id||'')&&txt(b.title)).map(b=>({id:b.id,title:txt(b.title,120),author:txt(b.author,80),desc:txt(b.desc,1500),price:pos(b.price),pages:pos(b.pages),kb:pos(b.kb),sold:pos(b.sold),cover:okUrl(b.cover)?b.cover:'',smp:(Array.isArray(b.smp)?b.smp:[]).filter(okUrl).slice(0,3),createdAt:ts(b.createdAt)}));
let PBK=pbClean(store('fn_app_paidbooks',[]));
function pbSet(l){if(!Array.isArray(l))return;PBK=pbClean(l);keep('fn_app_paidbooks',PBK)}
const pbAll=()=>[...PBK,...PB.had.filter(x=>!PBK.some(y=>y.id===x.id))],pbOf=id=>pbAll().find(x=>x.id===id),pbOrd=id=>PB.mine.find(o=>o.b===id),pbHas=id=>(pbOrd(id)||{}).st==='ok';
const pbLink=id=>'https://fosholnexa.com/app?pb='+id;
const pbPic=b=>b.cover||b.smp[0]?`<img src="${esc(b.cover||b.smp[0])}" alt="" loading="lazy">`:img('books');
const pbInfo=b=>[b.pages?bn(b.pages)+' পৃষ্ঠা':'',b.sold?bn(b.sold)+' জন নিয়েছেন':''].filter(Boolean).join(' · ');
async function pbCall(b){const a=dmAuth();if(!a)return {ok:false,status:401,error:'আগে প্রোফাইলে লগইন করুন'};const r=await postJSON(PB_URL,{...b,gid:a.id,gauth:a.auth},20000);
 if(dmAuth()?.id!==a.id)return {ok:false,error:''};if(r.ok&&Array.isArray(r.items)){PB.mine=r.items.filter(o=>o&&PBID.test(o.b||''));if(r.pay&&typeof r.pay==='object')PB.pay=r.pay;if(r.had)PB.had=pbClean(r.had);PB.state='ok'}return r}
async function pbLoad(){if(!dmAuth()){PB.mine=[];PB.had=[];return}const r=await pbCall({action:'mine'});if(!r.ok)PB.state='fail';if(view==='books')pbList();else if(view==='pbook')pbPaint()}
// on top of the book list
function pbList(){const e=$('#pbl');if(!e)return;const l=pbAll(),h=l.length?`<h2>পেইড বই</h2>${l.map(b=>{const o=pbOrd(b.id);return `<article class="card pbc" data-go="pbook" data-arg="${b.id}"><div class="cover">${pbPic(b)}</div><div><b>${esc(b.title)}${bkNew(b.createdAt)}</b>${b.author?`<small>${esc(b.author)}</small>`:''}${pbInfo(b)?`<small>${pbInfo(b)}</small>`:''}<span class="pbrow">${o&&o.st==='ok'?'<em class="pbok">কেনা আছে</em>':o&&o.st==='new'?'<em class="pbwait">পেমেন্ট যাচাই হচ্ছে</em>':PBAPK?'':`<strong>৳ ${fmt(b.price)}</strong>`}<u>${o&&o.st==='ok'?'খুলুন':'নমুনা দেখুন'} ›</u></span></div></article>`}).join('')}<h2>ফ্রি বই</h2>`:'';if(e._h!==h){e._h=h;e.innerHTML=h}}
{const p=PART.books,l=LOAD.books;PART.books=()=>{pbList();p()};LOAD.books=()=>{l();pbLoad()}}
// one book
const pbBar=b=>{const o=pbOrd(b.id),st=o?o.st:'';
 if(st==='ok')return `<div class="shbar"><button class="btn" data-act="pbGet" data-id="${b.id}" id="pbget">PDF ডাউনলোড${b.kb?` (${sizeText(b.kb)})`:''}</button></div>`;
 if(st==='new')return `<div class="shbar"><span>${PBAPK?'':`<small>৳ ${fmt(o.p)} · ${esc(o.tx)}</small>`}<b>পেমেন্ট যাচাই হচ্ছে</b></span></div>`;
 return PBAPK?'':`<div class="shbar"><span><small>দাম</small><b>৳ ${fmt(b.price)}</b></span><button class="btn" data-act="pbBuy" data-id="${b.id}">বইটি কিনুন</button></div>`};
const pbMsg=b=>{const o=pbOrd(b.id);return o&&o.st==='no'&&!PBAPK?'<div class="card warn" role="alert">আপনার আগের ট্রানজেকশন আইডি মেলেনি। ঠিক আইডি দিয়ে আবার জমা দিন।</div>':''};
V.pbook=()=>{const b=pbOf(arg);if(!b)return head('বই','books','books')+`<main>${NET.books.state==='loading'||NET.books.state==='idle'?'<div class="skel"><i></i><i></i></div>':empty('books','বইটি এখন নেই','<button class="btn" data-go="books">সব বই দেখুন</button>')}</main>`;
 return head('বই','books','books')+`<main><div class="card pbtop"><div class="cover">${pbPic(b)}</div><div><h1>${esc(b.title)}</h1>${b.author?`<p>${esc(b.author)}</p>`:''}<small>${pbInfo(b)}</small></div></div><div id="pbmsg">${pbMsg(b)}</div>${b.smp.length?`<h2>ভেতরের নমুনা পৃষ্ঠা</h2><div class="card"><div class="chpics pbsm">${b.smp.map((s,i)=>`<button data-act="openPic" data-src="${esc(s)}" aria-label="নমুনা পৃষ্ঠা ${bn(i+1)} বড় করে দেখুন"><img src="${esc(s)}" alt="নমুনা পৃষ্ঠা ${bn(i+1)}" loading="lazy"></button>`).join('')}</div></div>`:''}${b.desc?`<h2>বইয়ে যা আছে</h2><div class="card pbdesc">${esc(b.desc)}</div>`:''}<div class="card bksoccard">${bkSoc(b.id)}</div></main><div id="pbbar">${pbBar(b)}</div>`};
function pbPaint(){const b=pbOf(arg),e=$('#pbbar');if(!b||!e)return render();fill('#pbmsg',pbMsg(b));const h=pbBar(b);if(e.innerHTML!==h)e.innerHTML=h}
LOAD.pbook=async()=>{pcLoad();if(!pbOf(arg)){await need('books');if(view==='pbook')render()}pbLoad()};
// paying
const pbWays=()=>PBW.filter(w=>PB.pay[w[0]]&&PB.pay[w[0]].no),pbWay=()=>{const l=pbWays();return l.find(w=>w[0]===PB.f.m)||l[0]};
const pbPay=b=>{const w=pbWay();if(!w)return PB.state==='ok'?'<div class="card warn">এখন পেমেন্ট নেওয়া বন্ধ আছে।</div>':PB.state==='fail'?'<button class="rtdot" data-act="pbRetry">↻ আবার আনুন</button>':'<div class="skel"><i></i><i></i></div>';
 const p=PB.pay[w[0]],send=p.t!=='pay';return `<div class="card">${pbWays().length>1?`<div class="chmode${pbWays().length>2?' m3':''}" role="group" aria-label="কোন মাধ্যমে টাকা দেবেন">${pbWays().map(x=>`<button class="${x[0]===w[0]?'on':''}" data-act="pbWay" data-id="${x[0]}" aria-pressed="${x[0]===w[0]}">${x[1]}</button>`).join('')}</div>`:''}
 <ol class="pbst"><li>${w[1]} অ্যাপ থেকে <b>${send?'সেন্ড মানি':'পেমেন্ট'}</b> করুন<div class="pbno"><span><small>${w[1]} ${send?'পার্সোনাল':'মার্চেন্ট'} নম্বর</small><b>${esc(p.no)}</b></span><button class="small" data-act="pbCopy" data-id="${esc(p.no)}">কপি</button></div><div class="pbno"><span><small>টাকার পরিমাণ</small><b>৳ ${fmt(b.price)}</b></span><button class="small" data-act="pbCopy" data-id="${b.price}">কপি</button></div></li>
 <li>টাকা পাঠানোর পর পাওয়া তথ্য দিন<label for="pb-tx">ট্রানজেকশন আইডি (TrxID) *</label><input id="pb-tx" data-input="pbf" data-k="tx" maxlength="24" autocomplete="off" autocapitalize="characters" value="${esc(PB.f.tx||'')}"><label for="pb-fr">যে নম্বর থেকে পাঠিয়েছেন *</label><input id="pb-fr" type="tel" data-input="pbf" data-k="from" maxlength="16" value="${esc(PB.f.from||'')}" placeholder="01XXXXXXXXX"></li></ol></div>`};
V.pbuy=()=>{const b=pbOf(arg);if(!b||PBAPK)return V.pbook();return head('পেমেন্ট','books','pbook')+`<main><div class="card pbtop sm"><div class="cover">${pbPic(b)}</div><div><h1>${esc(b.title)}</h1><strong>৳ ${fmt(b.price)}</strong></div></div><div id="pbpay">${pbPay(b)}</div><div id="err" class="card warn" hidden role="alert"></div></main><div class="shbar"><button class="btn" data-act="pbSend" id="go">পেমেন্ট জমা দিন</button></div>`};
LOAD.pbuy=async()=>{const r=await pbCall({action:'mine'});if(!r.ok)PB.state='fail';if(view!=='pbuy')return;const o=pbOrd(arg);if(o&&o.st!=='no')return goDone('pbook',arg);fill('#pbpay',pbPay(pbOf(arg)))};
INPUT.pbf=el=>{PB.f[el.dataset.k]=el.value};
const pbGoKeep=id=>{try{localStorage.setItem('fn_pb_go',JSON.stringify({id,t:Date.now()}))}catch(e){}};
// after the login back to the book he wanted (profile.js, pfFinish)
function pbBack(){let g=null;try{g=JSON.parse(localStorage.getItem('fn_pb_go')||'null');localStorage.removeItem('fn_pb_go')}catch(e){}if(!g||!PBID.test(g.id||'')||Date.now()-g.t>18e5)return false;go('home');go('pbook',g.id);return true}
Object.assign(A,{
 pbBuy(e){const id=e.dataset.id;if(!dmAuth()){pbGoKeep(id);toast('বইটি কিনতে আগে লগইন করুন');LG.browse=0;return A.pfOpen()}
  PB.f={m:PB.f.m,tx:'',from:/^01/.test(myContact().ph||'')?myContact().ph:''};go('pbuy',id)},
 pbWay(e){PB.f.m=e.dataset.id;fill('#pbpay',pbPay(pbOf(arg)))},pbRetry(){LOAD.pbuy()},pbCopy(e){chatCopyStr(e.dataset.id)},
 async pbSend(){if(PB.busy)return;const b=pbOf(arg),w=pbWay();if(!b||!w)return;const tx=en(PB.f.tx||'').replace(/\s+/g,'').toUpperCase(),from=en(PB.f.from||'').replace(/\D/g,'').replace(/^88(?=01)/,'');
  if(!/^[A-Z0-9]{6,20}$/.test(tx))throw 'ট্রানজেকশন আইডি (TrxID) ঠিক করে লিখুন';if(!/^01[3-9]\d{8,9}$/.test(from))throw 'যে নম্বর থেকে টাকা পাঠিয়েছেন সেটি লিখুন';
  PB.busy=true;const g=$('#go');g.disabled=true;g.textContent='জমা হচ্ছে…';$('#err').hidden=true;const r=await pbCall({action:'new',b:b.id,p:b.price,m:w[0],tx,from});PB.busy=false;
  if(r.ok){if(view==='pbuy')goDone('pbook',b.id);toast('পেমেন্টের তথ্য পেয়েছি, মিলিয়ে দেখে জানাব');return}
  if(r.status===409)need('books',{force:true,quiet:true});
  const m=r.error||'জমা হয়েছে কি না বোঝা যায়নি। আবার চাপুন, দুবার জমা হবে না।';if(view==='pbuy'&&g.isConnected){g.disabled=false;g.textContent='পেমেন্ট জমা দিন';showError(m)}else toast(m)},
 async pbGet(e){if(PB.busy)return;const b=pbOf(e.dataset.id);if(!b)return;PB.busy=true;e.disabled=true;const r=await pbCall({action:'get',b:b.id});PB.busy=false;if(e.isConnected)e.disabled=false;
  if(r.ok&&okUrl(r.url))return saveFile(r.url,bookName(b.title),true);toast(r.error||'এখন হলো না, আবার চেষ্টা করুন')}
});
// fosholnexa.com/app?pb=<id>: the link for Facebook; the sample can be seen without a login. Called at the end of locate.js (the last module), LG and PF exist only then.
function pbStart(){const m=/[?&]pb=([\w-]+)/.exec(location.search);if(!m||!PBID.test(m[1]))return;LG.browse=1;history.replaceState(null,'',location.pathname);setTimeout(()=>{go('home');go('pbook',m[1])},0)}
