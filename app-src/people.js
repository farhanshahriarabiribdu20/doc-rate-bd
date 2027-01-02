// ---------- who is active (owner, 2 Jan 2027): opened from the live chat's top right corner ----------
// POST ?nw=1 {action:'people'} (api/_network.js): members of the network, those in the app now first, then by when they were last seen. A tap = private message.
// Whoever hid himself in the network is not in it. Needs the login, like the network. Read again every minute while the screen is open and in front.
const PPL={items:[],state:'idle',more:false,p:0,q:'',n:0,at:0,timer:0,next:false};
const pplAge=x=>x.me?0:x.a<0?-1:x.a+(Date.now()-x.at)/1000,pplOn=x=>{const a=pplAge(x);return a>=0&&a<=PRES_ON};
V.people=()=>head('কে কে অ্যাক্টিভ আছেন','chat','rchat')+(dirAuth()?`<main><div id="ppsum" class="ppsum"></div><input id="ppq" type="search" data-input="ppq" maxlength="30" placeholder="নাম লিখে খুঁজুন" aria-label="নাম লিখে খুঁজুন" value="${esc(PPL.q)}"><div id="pplist" class="stack"></div><div id="ppmore"></div></main>`:`<main>${empty('users','তালিকা দেখতে প্রোফাইলে লগইন করুন','<button class="btn gold" data-act="pfOpen">লগইন করুন</button>')}</main>`);
const pplRow=x=>{const on=pplOn(x),a=pplAge(x),tag=dmTag(x.t);return `<${x.me?'div':`button data-act="dmWrite" data-id="${x.id}"`} class="dmrow pprow"><span class="ppav">${av(x.n,'cmav',avKey({pid:x.id}))}${on?'<i></i>':''}</span><span class="dmrm"><span class="dmrt"><b>${esc(x.n)}</b>${tag}</span><span class="dmrx">${[x.d?esc(x.d):'',on?'<em>এখন অ্যাক্টিভ</em>':a>=0?presAgo(a):''].filter(Boolean).join(' · ')}</span></span><span class="ppmsg">${x.me?'আপনি':CI.dm}</span></${x.me?'div':'button'}>`};
function pplPaint(){if(view!=='people'||!dirAuth())return;
 const on=PPL.items.filter(pplOn),off=PPL.items.filter(x=>!pplOn(x)),n=Math.max(presOn(),on.length),t=NW.cnt&&NW.cnt.total,hid=PPL.q.trim()||PPL.state!=='ok'||PPL.more&&!off.length?0:n-on.length;
 fill('#ppsum',`${n?`<span class="on"><i></i><b>${bn(n)}</b> জন অ্যাক্টিভ</span>`:''}${t?`<span>মোট <b>${bn(t)}</b> জন</span>`:''}`);
 const box=l=>`<div class="card dmrows">${l.map(pplRow).join('')}</div>`;
 fill('#pplist',(on.length?'<h2 class="pph">এখন অ্যাক্টিভ</h2>'+box(on):'')+(hid>0?`<p class="pphid">আরও ${bn(hid)} জন অ্যাক্টিভ, নাম দেখা যাচ্ছে না</p>`:'')+(off.length?'<h2 class="pph">অন্যরা</h2>'+box(off):'')||(PPL.state==='ok'?empty('users','এই নামে কেউ নেই'):''));
 fill('#ppmore',PPL.state==='loading'?'<div class="skel" aria-busy="true"><i></i><i></i><i></i></div>':PPL.state==='fail'?'<button class="rtdot" data-act="pplRetry" aria-label="আবার আনুন">↻ আবার আনুন</button>':PPL.more?'<button class="btn line" data-act="pplMore">আরও দেখুন</button>':'')}
PART.people=pplPaint;
// quiet = the minute's refresh: the list stays as it is until the answer is there, and a failure changes nothing
async function pplLoad(next,quiet){const a=dirAuth();if(!a)return;const no=++PPL.n,p=next?PPL.p+1:0,q=PPL.q.trim();if(!quiet){if(!next)PPL.items=[];PPL.state='loading';PPL.more=false;pplPaint()}
 const r=await postJSON(NW_URL,{action:'people',...a,q,p},15000);if(no!==PPL.n)return;
 if(!r.ok||!Array.isArray(r.items)){if(quiet)return;PPL.state='fail';PPL.next=next;if(r.status===401)toast('আবার লগইন করুন');return pplPaint()}
 const at=Date.now(),l=arr(r.items).filter(x=>DM_ID.test(x.id||'')&&DM_TAG[x.t]).map(x=>({id:x.id,n:txt(x.n,40),t:x.t,d:txt(x.d,60),a:Number.isFinite(x.a)&&x.a>=0?x.a:-1,at,me:x.me?1:0}));
 if(!next)PPL.items=[];const had=new Set(PPL.items.map(x=>x.id));PPL.items.push(...l.filter(x=>!had.has(x.id)));PPL.p=p;PPL.more=!!r.more;PPL.state='ok';PPL.at=at;pplPaint()}
function pplTick(){clearTimeout(PPL.timer);if(view!=='people')return;if(!document.hidden&&!window.fnAway&&Date.now()-PPL.at>=60000&&PPL.state==='ok'){PPL.at=Date.now();presLoad().then(pplPaint);if(!PPL.p)pplLoad(false,true);else pplPaint()}PPL.timer=setTimeout(pplTick,5000)}
LOAD.people=()=>{nwCount().then(pplPaint);if(!CHAT.pres||Date.now()-CHAT.pres.at>60000)presLoad().then(pplPaint);if(!navSkip||!PPL.items.length){if(!navSkip&&PPL.q){PPL.q='';const i=$('#ppq');if(i)i.value=''}pplLoad()}else pplPaint();pplTick()};
let ppT=0;
Object.assign(INPUT,{ppq(el){PPL.q=el.value;clearTimeout(ppT);ppT=setTimeout(()=>{if(view==='people')pplLoad()},500)}});
Object.assign(A,{pplMore(){if(PPL.state==='ok')pplLoad(true)},pplRetry(){pplLoad(PPL.next)}});
