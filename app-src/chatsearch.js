// Search in the live chat (owner, 1 Jan 2027): the last 7 days, newest first. The phone reads the older pages and looks through them itself;
// what is typed is never sent. Opened with the magnifier beside the chat's filters; a screen of its own, so the chat's polling never touches the typing.
const CS={q:'',pool:new Map(),next:null,at:0,busy:false,fail:false,pages:0,open:'',max:30};
const csPick=m=>({id:m.id,t:ts(m.t),name:txt(m.name,30),text:txt(m.text,CMAX),re:/^m-\d{13}-[a-f0-9]{6}$/.test(m.re||'')?m.re:'',pt:PTL[m.pt]?m.pt:'',mod:m.mod===true,who:txt(m.who,8),pid:/^p-[a-f0-9]{16}$/.test(m.pid||'')?m.pid:'',dt:txt(m.dt,60),img:!!m.img});
function csStart(){if(CS.at&&Date.now()-CS.at<300000)return;CS.at=Date.now();CS.pool=new Map();CS.pages=0;CS.fail=false;
 const l=CHAT.items.filter(m=>!m.pending&&/^m-/.test(m.id));l.forEach(m=>CS.pool.set(m.id,csPick(m)));
 // whole hours, so many phones ask for the same page and get the edge copy
 const from=l.length?Math.min(...l.map(m=>m.t)):Date.now();CS.next='m-'+String(Math.ceil(from/36e5)*36e5+(l.length?0:36e5)).padStart(13,'0')}
async function csLoad(n){if(CS.busy||!CS.next)return;CS.busy=true;CS.fail=false;csPaint();
 try{for(let i=0;i<n&&CS.next;i++){const {r,j}=await request(CHAT_URL+'&before='+CS.next,{},12000);if(!r.ok||!j||!j.success||!Array.isArray(j.items))throw 0;
   for(const m of j.items)if(m&&/^m-\d{13}-[a-f0-9]{6}$/.test(m.id)&&!CS.pool.has(m.id))CS.pool.set(m.id,csPick(m));
   CS.next=/^m-\d{13}-[a-f0-9]{6}$/.test(j.next||'')?j.next:'';CS.pages++;if(view!=='csearch')break;csPaint()}}
 catch(e){CS.fail=true}CS.busy=false;csPaint()}
const csHit=(w,x)=>x===w||x.startsWith(w)||(w.length>2&&x.includes(w))||(w.length>2&&rgHit(w,x));
// one typed word with its other spellings and words of the same meaning ("বয়লার" finds "ব্রয়লার")
const csQs=()=>rgWords(CS.q).filter(w=>w.length>1).map(w=>[w,...(w.length>2?fdSame(w):[])]);
const csIn=(qs,x)=>qs.some((g)=>g.some((w,i)=>i?x===w||(w.length>3&&x.startsWith(w)):csHit(w,x)));
function csFind(qs){return [...CS.pool.values()].filter(m=>{const w=rgWords(m.text+' '+m.name+' '+m.dt);return qs.every(g=>w.some(x=>csIn([g],x)))}).sort((a,b)=>b.t-a.t)}
const csMark=(t,qs)=>String(t).split(/(\s+)/).map(p=>p.trim()&&rgWords(p).some(x=>csIn(qs,x))?`<mark>${esc(p)}</mark>`:esc(p)).join('');
const csLine=(m,qs,sub)=>`<div class="csm${sub?' sub':''}">${av(m.name,'cmav sm',m.mod?'':avKey(m))}<div><div class="csn"><b>${esc(m.name)}</b>${ptTag(PTL,m.pt,'ptag '+m.pt,m.mod)}<small>${chatDay(m.t)}, ${chatClock(m.t)}</small></div><p>${m.text?csMark(m.text,qs):'ছবি'}</p></div></div>`;
// a result with its whole talk: the question on top, every answer under it
function csRow(m,qs){const root=m.re&&CS.pool.get(m.re)||m,ans=[...CS.pool.values()].filter(x=>x.re===root.id).sort((a,b)=>a.t-b.t),on=CS.open===m.id,more=ans.length+(root!==m?1:0)-(m.re&&root!==m?1:0);
 return `<div class="card csc">${on?csLine(root,qs)+ans.map(x=>csLine(x,qs,true)).join(''):csLine(m,qs)}${more>0?`<button class="csb" data-act="csOpen" data-id="${m.id}">${on?'ছোট করুন':m.re&&root!==m?'পুরো আলাপ দেখুন':bn(ans.length)+' টি উত্তর দেখুন'}</button>`:''}</div>`}
function csHtml(){const qs=csQs();if(!qs.length)return `<div class="chat-empty">${img('chat')}<b>গত ৭ দিনের মেসেজে খুঁজুন</b></div>`;
 const l=csFind(qs),wait='<p class="cswait" aria-live="polite">খোঁজা হচ্ছে…</p>',fail='<button class="rtdot" data-act="csMore">↻ আবার আনুন</button>',older='<button class="dsmore" data-act="csMore">আরও পুরোনো মেসেজে খুঁজুন ›</button>';
 const foot=CS.busy?wait:CS.fail?fail:CS.next?older:'';
 if(!l.length)return foot&&foot!==older?foot:`<div class="card rgnone"><p>“${esc(CS.q.trim())}” নিয়ে ${CS.next?'এখনো ':'গত ৭ দিনে '}কোনো মেসেজ পাওয়া যায়নি।</p></div>${foot}`;
 return `<p class="cswait">${bn(l.length)} টি মেসেজ</p>${l.slice(0,CS.max).map(m=>csRow(m,qs)).join('')}${l.length>CS.max?'<button class="dsmore" data-act="csShow">আরও দেখুন ›</button>':foot}`}
const csPaint=()=>{if(view==='csearch')fill('#csres',csHtml())};
V.csearch=()=>`<header class="head fdhead"><button class="back" data-act="goBack" aria-label="পেছনে যান">${svg('back')}</button><div>${srchBox('csq',CS.q,'চ্যাটে কী খুঁজছেন')}</div></header><main><div id="csres" class="stack"></div></main>`;
PART.csearch=csPaint;PARENT.csearch='rchat';
LOAD.csearch=()=>{csStart();if(csQs().length&&!CS.pages)csLoad(6)};
let csT=0;
INPUT.csq=el=>{CS.q=el.value.slice(0,40);CS.open='';CS.max=30;const x=$('#csqx');if(x)x.hidden=!CS.q;clearTimeout(csT);csT=setTimeout(()=>{if(view!=='csearch')return;csPaint();scrollTo(0,0);if(csQs().length&&!CS.pages&&!CS.fail)csLoad(6)},CS.q?150:0)};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='csq')e.target.blur()});
Object.assign(A,{
 csGo(){CS.q='';CS.open='';CS.at=0;CS.max=30;go('csearch');const i=$('#csq');if(i)i.focus()},
 csOpen(e){CS.open=CS.open===e.dataset.id?'':e.dataset.id;csPaint()},
 csShow(){CS.max+=30;csPaint()},
 csMore(){csLoad(6)}
});
