// বাজার দর: the rate pictures the website admin uploads (same list as fosholnexa.com).
// Viewing and zoom are open to everyone; downloading asks for the YouTube + Facebook follow, like the website.
const RKEY='fn_gallery_v1', FOLLOW_KEY='fn_follow_ok'; // same follow key as the website
const YT='https://www.youtube.com/channel/UC5ywVjrq4J0ySx-bkalhqRg', FB='https://www.facebook.com/profile.php?id=61582752186760';
const okUrl=u=>typeof u==='string'&&/^https?:\/\/[^\s"'<>()\\]+$/.test(u);
const clean=a=>(Array.isArray(a)?a:[]).filter(i=>i&&/^[\w-]+$/.test(i.id)&&okUrl(i.url)).map(i=>({id:i.id,url:i.url,caption:String(i.caption||''),target:['doc','ready','all'].includes(i.target)?i.target:'all',createdAt:Number(i.createdAt)||0}));
let rs={images:null,state:'idle',checked:0}, links={yt:YT,fb:FB}, shot=null, big=false, gate=null;
try{const c=JSON.parse(localStorage.getItem(RKEY));if(c){rs.images=clean(c.images);if(okUrl(c.links?.yt)&&okUrl(c.links?.fb))links=c.links}}catch(e){}
async function getJSON(u){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),12000);
 try{const r=await fetch(u,{signal:ctl.signal,cache:'no-cache'});const j=await r.json();if(!r.ok||!j||!j.success||j.readError)throw 0;return j}finally{clearTimeout(t)}}
async function loadRates(force){
 if(rs.state==='loading'||(!force&&rs.checked&&Date.now()-rs.checked<60000))return;
 rs.state='loading';rs.checked=Date.now();redraw();
 // the follow links the admin may have changed in Settings; defaults stay if this fails
 getJSON('/api/site-data').then(j=>{const s=j.data?.settings||{};links={yt:okUrl(s.youtubeUrl)?s.youtubeUrl:YT,fb:okUrl(s.followFbUrl)?s.followFbUrl:FB};store()}).catch(()=>{});
 try{const j=await getJSON('/api/gallery');if(!Array.isArray(j.images))throw 0;rs.images=clean(j.images);rs.state='ok';store()}catch(e){rs.state='fail'}
 redraw();
}
function store(){try{localStorage.setItem(RKEY,JSON.stringify({images:rs.images||[],links}))}catch(e){}}
function redraw(){if(view==='rates'&&!shot){const y=scrollY;render();scrollTo(0,y)}}
const dayOf=ms=>new Date(ms+6*36e5).toISOString().slice(0,10); // Dhaka date
const uploaded=ms=>{if(!ms)return '';const age=Math.round((Date.parse(dayOf(Date.now()))-Date.parse(dayOf(ms)))/864e5);return `<div class="mut">আপলোড: ${dt(dayOf(ms))}</div>${age>=2?`<div class="testbar warn"><b>${bn(age)} দিন আগে আপলোড করা।</b> ছবিতে লেখা তারিখ দেখে নিন।</div>`:''}`};
const title=i=>esc(i.caption||'রেট চার্ট');
V.rates=()=>{const t=arg==='doc'?'doc':'ready', all=rs.images, list=(all||[]).filter(i=>i.target==='all'||i.target===t);
 const status=rs.state==='loading'?'<p class="mut">নতুন ছবি আনা হচ্ছে…</p>':rs.state==='fail'?`<div class="testbar"><b>নতুন দর আনা যায়নি।</b> ${all?.length?'আগে আনা তালিকা নিচে দেখানো হচ্ছে।':'ইন্টারনেট দেখে আবার চেষ্টা করুন।'}</div>`:'';
 return head('বাজার দর','tag')+`<main><div class="chips">${[['ready','মুরগি ও ডিম'],['doc','একদিনের বাচ্চা']].map(x=>`<button class="small ${t===x[0]?'on':''}" data-go="rates" data-arg="${x[0]}">${x[1]}</button>`).join('')}</div>${status}
${list.map(i=>`<div class="card shot"><button data-act="openShot" data-id="${i.id}" aria-label="${title(i)} বড় করে দেখুন"><img class="rimg" crossorigin="anonymous" src="${esc(i.url)}" alt="${title(i)}" loading="lazy"><span>🔍 বড় করে দেখুন</span></button><b>${title(i)}</b>${uploaded(i.createdAt)}<button class="btn" data-act="download" data-id="${i.id}">⬇ ডাউনলোড</button></div>`).join('')||(rs.state!=='loading'&&all?'<div class="card">এখনো কোনো রেটের ছবি দেওয়া হয়নি।</div>':'')}
<button class="btn line" data-act="refresh">দর আবার আনুন</button><a class="btn link" href="${siteUrl(t)}">ইউজারের দেওয়া দর দেখুন বা দর পাঠান</a><p class="mut"><a href="https://fosholnexa.com" target="_blank" rel="noopener">fosholnexa.com</a></p></main>`};
// full-screen viewer and follow step live outside #app so a re-render does not close them
const layer=document.createElement('div');document.body.appendChild(layer);
const find=id=>(rs.images||[]).find(i=>i.id===id);
function paint(){
 let h='';
 if(shot)h+=`<div class="viewer" role="dialog" aria-modal="true" aria-label="${title(shot)}"><div class="vbar"><button class="small" data-act="closeShot">✕ বন্ধ</button><button class="small" data-act="zoom">${big?'ছোট করুন':'🔍 বড় করুন'}</button><button class="small" data-act="download" data-id="${shot.id}">⬇ ডাউনলোড</button></div><div class="vbody"><img class="rimg ${big?'big':''}" crossorigin="anonymous" src="${esc(shot.url)}" alt="${title(shot)}" data-act="zoom"></div></div>`;
 if(gate){const done=gate.yt&&gate.fb;
  h+=`<div class="sheet" role="dialog" aria-modal="true" aria-label="ডাউনলোডের আগে ফলো"><div class="card"><h2>ছবিটি ডাউনলোড করুন</h2><p>আগে YouTube চ্যানেল সাবস্ক্রাইব, তারপর Facebook পেজ ফলো করুন।</p>
<a class="btn red link" href="${esc(links.yt)}" target="_blank" rel="noopener" data-follow="yt">${gate.yt?'✔':'১.'} YouTube সাবস্ক্রাইব করুন</a>
${gate.yt?`<a class="btn link" style="background:#1457b8" href="${esc(links.fb)}" target="_blank" rel="noopener" data-follow="fb">${gate.fb?'✔':'২.'} Facebook পেজ ফলো করুন</a>`:'<button class="btn line" disabled>🔒 ২. আগে YouTube সাবস্ক্রাইব করুন</button>'}
<label class="tick"><input type="checkbox" id="agree" ${done?'':'disabled'} ${gate.ok?'checked':''}> আমি সাবস্ক্রাইব ও ফলো করেছি।</label>
${done&&gate.ok?'<button class="btn gold" data-act="gateDone">⬇ ডাউনলোড করুন</button>':''}<button class="btn line" data-act="gateClose">বাতিল</button></div></div>`}
 layer.innerHTML=h;document.body.style.overflow=h?'hidden':'';
}
async function savePicture(i){
 try{const r=await fetch(i.url);if(!r.ok)throw 0;const blob=await r.blob(),u=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=u;a.download=`fosholnexa-${i.id}.${({'image/png':'png','image/webp':'webp'})[blob.type]||'jpg'}`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('ডাউনলোড শুরু হয়েছে')
 }catch(e){if(!window.open(i.url,'_blank','noopener'))toast('ডাউনলোড করা যায়নি, ইন্টারনেট দেখে আবার চেষ্টা করুন')}
}
const followed=()=>{try{return localStorage.getItem(FOLLOW_KEY)==='1'}catch(e){return false}};
Object.assign(A,{
 openShot(e){shot=find(e.dataset.id)||null;big=false;paint()},
 closeShot(){shot=null;paint()},
 zoom(){big=!big;paint()},
 download(e){const i=find(e.dataset.id);if(!i)return;if(followed())savePicture(i);else{gate={img:i};paint()}},
 gateClose(){gate=null;paint()},
 gateDone(){if(!(gate&&gate.yt&&gate.fb&&gate.ok))return;const i=gate.img;try{localStorage.setItem(FOLLOW_KEY,'1')}catch(e){}gate=null;paint();savePicture(i)}
});
// follow links open normally; we only note the tap and unlock the next step
document.addEventListener('click',e=>{const a=e.target.closest('[data-follow]');if(a&&gate){gate[a.dataset.follow]=true;setTimeout(paint,100)}});
document.addEventListener('change',e=>{if(e.target.id==='agree'&&gate){gate.ok=e.target.checked;paint()}});
// if a picture host refuses the cross-origin (cacheable) request, show it the plain way
document.addEventListener('error',e=>{const m=e.target;if(m.classList?.contains('rimg')&&m.hasAttribute('crossorigin')){const s=m.src;m.removeAttribute('crossorigin');m.src='';m.src=s}},true);
