// ---------- Google profile picture beside every name (api/_avatar.js, ?av=1) ----------
// av(name,cls,key) draws the coloured first letter; the picture lies on top of it when it is known, so a missing or broken picture just leaves the letter.
// key = the person's public id ("p-…") or, for older rows, "d-<phone mark>" (then only if the name is the same). Unknown keys on the screen are asked for together, once, and remembered.
const AV_URL='/api/rate-submissions?av=1',AVT={m:{},q:new Set(),t:0};
try{const o=JSON.parse(localStorage.getItem('fn_av')||'{}');for(const k in o)if(Array.isArray(o[k])&&Date.now()-o[k][2]<72e5)AVT.m[k]=o[k]}catch(e){}
const avOk=u=>/^https:\/\/lh[3-6]\.googleusercontent\.com\/a-?\/[\w\-\/.=]{5,320}$/i.test(u||'');
const avKey=o=>!o?'':/^p-[a-f0-9]{16}$/.test(o.pid||'')?o.pid:/^[a-f0-9]{8}$/.test(o.who||'')?'d-'+o.who:'';
const avImg=u=>`<img class="avimg" src="${esc(u)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`;
const avGet=(k,n)=>{const e=AVT.m[k];return e&&avOk(e[0])&&(k[0]==='p'||e[1]===String(n||'').trim())?avImg(e[0]):''};
const avHue=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))%360;return h};
function av(n,cls,k){const h=avHue(n);if(k){const e=AVT.m[k];if(!e||Date.now()-e[2]>(e[0]?72e5:6e5)){AVT.q.add(k);clearTimeout(AVT.t);AVT.t=setTimeout(avAsk,80)}}
 return `<span class="avp ${cls}" ${k?`data-av="${k}" data-avn="${esc(String(n||'').trim())}"`:''} style="background:hsl(${h} 70% 89%);color:hsl(${h} 60% 28%)">${esc(([...String(n||'?').trim()][0]||'?').toUpperCase())}${k?avGet(k,n):''}</span>`}
const avKeep=()=>{const l=Object.entries(AVT.m).sort((a,b)=>b[1][2]-a[1][2]).slice(0,400);AVT.m=Object.fromEntries(l);try{localStorage.setItem('fn_av',JSON.stringify(AVT.m))}catch(e){}};
function avPaint(){document.querySelectorAll('[data-av]').forEach(s=>{const h=avGet(s.dataset.av,s.dataset.avn),i=s.querySelector('.avimg');if(!h){if(i)i.remove();return}if(!i)s.insertAdjacentHTML('beforeend',h)})}
async function avAsk(){const all=[...AVT.q].sort();AVT.q.clear();for(let i=0;i<all.length;i+=40){const ks=all.slice(i,i+40);
  try{const {r,j}=await request(AV_URL+'&k='+ks.join(','),{},10000);if(!r.ok||!j||!j.success)continue;const p=j.pics||{};for(const k of ks)AVT.m[k]=[Array.isArray(p[k])&&avOk(p[k][0])?p[k][0]:'',Array.isArray(p[k])?txt(p[k][1],40):'',Date.now()]}catch(e){}}
 avKeep();avPaint()}
// this phone's own picture goes to the server once (again only when the picture, the profile or the choice changed)
const avOffNow=()=>{try{return localStorage.getItem('fn_av_off')==='1'}catch(e){return false}};
async function avSend(on){const l=PF.local,u=gpic(l);if(!l||!u)return false;const sig=l.id+'|'+l.name+'|'+u;try{if(on!==1&&localStorage.getItem('fn_av_sent')===sig)return true}catch(e){}
 try{const r=await postJSON(AV_URL,{action:'set',id:l.id,auth:l.auth,pic:u,dev:chatDev(),...(on===1?{on:1}:{})},12000);if(!r.ok||!r.i)return false;
  localStorage.setItem('fn_av_sent',sig);if(r.off)localStorage.setItem('fn_av_off','1');else{localStorage.removeItem('fn_av_off');const t=Date.now();AVT.m[r.i]=[r.u,'',t];if(r.w)AVT.m['d-'+r.w]=[r.u,l.name,t];avKeep();avPaint()}return true}catch(e){return false}}
Object.assign(A,{async pfPic(){const l=PF.local;if(!l||PF.busy)return;PF.busy=true;const was=avOffNow();let ok=false;
  try{if(was)ok=await avSend(1);else{const r=await postJSON(AV_URL,{action:'off',id:l.id,auth:l.auth},12000);ok=!!r.ok;if(ok){localStorage.setItem('fn_av_off','1');AVT.m[r.i]=['','',Date.now()];const d='d-'+chatWho();if(AVT.m[d])AVT.m[d]=['','',Date.now()];avKeep()}}}catch(e){}
  PF.busy=false;toast(ok?(was?'আপনার ছবি সবাই দেখবে ✅':'আপনার ছবি আর কেউ দেখবে না'):'এখন হলো না, আবার চেষ্টা করুন');if(view==='profile')render()}});
setTimeout(avSend,4000);
