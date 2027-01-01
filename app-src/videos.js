// ---------- the channel's videos, by topic, played inside the app (owner, 29 Dec 2026) ----------
// List: GET /api/gallery?vids=1 (api/_videos.js; new uploads come by themselves). The player is YouTube's own frame: nothing may be laid over it, no autoplay of the next one
// (mobile data), never autoplay=1 or playVideo (YouTube counts a view only when its own play button was pressed), and it must stop when the app goes to the background (YouTube's rule). In the APK the frame loads inside the page, links out of it open outside.
const VDT=[['chick','বাচ্চা ও ব্রুডিং'],['grow','খাবার ও ওজন'],['dis','রোগ ও মৃত্যু'],['winter','শীতের যত্ন'],['market','বাজার ও দাম'],['farm','খামার পরিচালনা']];
const VDN=Object.fromEntries(VDT);
SRC.vids={u:'/api/gallery?vids=1',keep:'fn_app_vids',pick:j=>list(j,'videos').filter(v=>/^[\w-]{11}$/.test(v.i)&&VDN[v.c]).map(v=>({i:v.i,t:txt(v.t),d:ts(v.d),c:v.c,s:v.s?1:0}))};NET.vids={data:null,state:'idle',at:0};
const VD={c:'all',y:0,n:12};
const vdAll=()=>NET.vids.data||[];
const vdSeen=()=>{const l=store('fn_vid_seen',[]);return Array.isArray(l)?l:[]};
const VD_PLAY='<i class="vdplay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l11-6.500z" fill="currentColor"/></svg></i>';
const vdImg=v=>`<span class="vdth">${`<img src="https://i.ytimg.com/vi/${v.i}/mqdefault.jpg" alt="" loading="lazy" onerror="this.remove()">`}${VD_PLAY}</span>`;
const vdDay=v=>v.d?longDay(new Date(v.d+216e5).toISOString().slice(0,10)):'';
const vdRow=(v,seen)=>`<button class="vdrow" data-act="vdOpen" data-id="${v.i}">${vdImg(v)}<span class="vdtx"><b>${esc(v.t)}</b><small>${vdDay(v)}${seen.includes(v.i)?' · <em>✓ দেখেছেন</em>':''}</small></span></button>`;
// Home: the newest ones side by side
function vdHome(){const l=vdAll().slice(0,8);return l.length?`<div class="card vdhome"><div class="lrow cardhead"><span><b>${img('video')}ভিডিও</b></span><button class="see" data-go="vids">সব দেখুন ›</button></div><div class="vdstrip">${l.map(v=>`<button data-act="vdOpen" data-id="${v.i}">${vdImg(v)}<b>${esc(v.t)}</b></button>`).join('')}</div></div>`:''}
V.vids=()=>head('ভিডিও','video','home')+`<main><div class="chips vdchips">${[['all','সব'],...VDT].map(x=>`<button class="small ${VD.c===x[0]?'on':''}" data-act="vdTopic" data-id="${x[0]}">${x[1]}</button>`).join('')}</div><div id="vdlist" class="stack"></div><a class="btn line link" href="${esc(follows().yt)}" target="_blank" rel="noopener">ইউটিউব চ্যানেল সাবস্ক্রাইব করুন</a></main>`;
PART.vids=()=>{const seen=vdSeen(),l=vdAll().filter(v=>VD.c==='all'||v.c===VD.c);
 if(!vdAll().length)return fill('#vdlist',status('vids','ভিডিও')||'<div class="card">এখনো কোনো ভিডিও নেই।</div>');
 if(VD.c!=='all'||VD.n>12)return fill('#vdlist',l.length?`<div class="card vdcard">${l.slice(0,VD.n).map(v=>vdRow(v,seen)).join('')}</div>${l.length>VD.n?'<button class="btn line" data-act="vdMore">আরও ভিডিও</button>':''}`:'<div class="card">এই বিষয়ে এখনো ভিডিও নেই।</div>');
 // "সব": the newest three, then every topic with its newest three
 const sec=(t,k,a,n)=>a.length?`<div class="card vdcard"><div class="lrow cardhead"><span><b>${t}</b></span>${n>3?`<button class="see" data-act="vdTopic" data-id="${k}">সব ${bn(n)}টি ›</button>`:''}</div>${a.map(v=>vdRow(v,seen)).join('')}</div>`:'';
 const top=l.slice(0,3);fill('#vdlist',sec('নতুন ভিডিও','new',top,0)+VDT.map(([k,t])=>{const a=l.filter(v=>v.c===k);return sec(t,k,a.slice(0,3),a.length)}).join(''))};
LOAD.vids=()=>{const y=navSkip?VD.y:0;VD.y=0;need('vids');if(y)scrollTo(0,y)}; // back from a video: the same place in the list
// full screen inside the app from v30 (older ones have no screen for it)
const vdFull=()=>!window.FNApp||typeof FNApp.videoWide==='function';
V.vid=()=>{const v=vdAll().find(x=>x.i===arg);if(!v)return head('ভিডিও','video','vids')+`<main><div class="card">ভিডিওটি পাওয়া যায়নি।</div><button class="btn" data-go="vids">সব ভিডিও দেখুন</button></main>`;
 if(window.FNApp&&vdFull())FNApp.videoWide(!v.s);
 const seen=vdSeen(),same=vdAll().filter(x=>x.c===v.c&&x.i!==v.i),more=[...same.filter(x=>!seen.includes(x.i)),...same.filter(x=>seen.includes(x.i))].slice(0,10);
 return head('ভিডিও','video','vids')+`<main><div class="card vdplayer"><div class="vdfr${v.s?' s':''}"><iframe id="vdf" title="${esc(v.t)}" src="https://www.youtube.com/embed/${v.i}?playsinline=1&rel=0&enablejsapi=1&hl=bn${vdFull()?'':'&fs=0'}&origin=${encodeURIComponent(location.origin)}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><h2>${esc(v.t)}</h2><p class="mut">${VDN[v.c]} · ${vdDay(v)}</p><div id="vderr"></div><div class="grid2"><button class="btn gold" data-act="vdShare" data-id="${v.i}">শেয়ার করুন</button><a class="btn line link" href="https://youtu.be/${v.i}" target="_blank" rel="noopener">ইউটিউবে দেখুন</a></div></div>${more.length?`<div class="card vdcard"><div class="lrow cardhead"><span><b>${VDN[v.c]}: আরও ভিডিও</b></span></div>${more.map(x=>vdRow(x,seen)).join('')}</div>`:''}</main>`};
const vdSay=o=>{const f=document.getElementById('vdf');if(f&&f.contentWindow)try{f.contentWindow.postMessage(JSON.stringify(o),'https://www.youtube.com')}catch(e){}};
const vdStop=()=>vdSay({event:'command',func:'pauseVideo',args:[]});
PART.vid=()=>{const f=document.getElementById('vdf');if(f)f.onload=()=>vdSay({event:'listening',id:'vdf',channel:'widget'})};
LOAD.vid=()=>{if(!vdAll().length)need('vids').then(()=>{if(view==='vid'&&!document.getElementById('vdf'))render()})};
// the player reports errors (video removed, not allowed outside YouTube, ...): one button that opens it on YouTube
addEventListener('message',e=>{if(e.origin!=='https://www.youtube.com'||view!=='vid')return;let d;try{d=JSON.parse(e.data)}catch(x){return}
 if(d&&d.event==='onError')fill('#vderr',`<div class="testbar"><span>ভিডিওটি এখানে চালানো যাচ্ছে না।</span><button class="small" data-act="vdOut" data-id="${esc(arg)}">ইউটিউবে খুলুন</button></div>`)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)vdStop()});
{let was=false;setInterval(()=>{const a=!!window.fnAway;if(a&&!was)vdStop();was=a},700)} // the APK says fnAway when it leaves the screen; its page is not always "hidden" then
Object.assign(A,{
 vdTopic(e){VD.c=e.dataset.id;VD.n=12;if(VD.c==='all')VD.y=0;render();scrollTo(0,0)},
 vdMore(){VD.n+=20;PART.vids()},
 vdOpen(e){const id=e.dataset.id;if(view==='vids')VD.y=scrollY;const s=vdSeen();go('vid',id);if(!s.includes(id))keep('fn_vid_seen',[id,...s].slice(0,300))},
 vdOut(e){openExt('https://youtu.be/'+e.dataset.id)},
 vdShare(e){const v=vdAll().find(x=>x.i===e.dataset.id);if(!v)return;return shareText(`🎬 ${v.t}\n\nhttps://youtu.be/${v.i}\n\nএমন আরও ভিডিও, মুরগির দর ও খামারের হিসাব ফসল নেক্সা অ্যাপে, একদম ফ্রি:\n${PLAYLINK}`)}
});
PARENT.vids='home';PARENT.vid='vids';
{const p=PART.home;PART.home=()=>{p&&p();const b=document.getElementById('homeVid');if(b){const h=vdHome();if(b._h!==h){b._h=h;b.innerHTML=h}}}}
{const p=LOAD.home;LOAD.home=()=>{p&&p();need('vids',{quiet:true})}}
