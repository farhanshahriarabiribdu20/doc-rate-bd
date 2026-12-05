// Pro polish: offline banner, pull-to-refresh, haptic tick, page transition, empty-state helper. Looks/behaviour only: no writes.
const buzz=ms=>{try{if(window.FNApp&&typeof FNApp.vibrate==='function')FNApp.vibrate(ms);else if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}};
window.empty=(ic,msg,btn)=>`<div class="emptyst">${img(ic||'inbox')}<p>${msg}</p>${btn||''}</div>`;
(function(){
 // offline banner
 const bar=document.createElement('div');bar.id='offbar';bar.setAttribute('role','status');
 bar.innerHTML=img('wifioff')+'<span>ইন্টারনেট নেই। আগে আনা তথ্য দেখানো হচ্ছে।</span>';document.body.appendChild(bar);
 const upd=()=>{const off=navigator.onLine===false;document.body.classList.toggle('offline',off)};
 addEventListener('offline',upd);addEventListener('online',()=>{upd();try{if(typeof fnResume==='function')fnResume()}catch(e){}});upd();
 // light haptic on buttons
 document.addEventListener('click',e=>{if(e.target.closest('button,.tile,.dr-item'))buzz(8)},{passive:true});
 // pull to refresh on rate screens (reuses fnResume, i.e. the CDN-cached reads)
 let y0=null,pull=0;const ptr=document.createElement('div');ptr.id='ptr';ptr.innerHTML='↻';document.body.appendChild(ptr);
 addEventListener('touchstart',e=>{y0=(scrollY<=0&&e.touches.length===1)?e.touches[0].clientY:null;pull=0},{passive:true});
 addEventListener('touchmove',e=>{if(y0===null)return;pull=Math.max(0,e.touches[0].clientY-y0);if(pull>0&&scrollY<=0){const p=Math.min(pull,90);ptr.style.transform=`translate(-50%,${p-40}px) rotate(${p*4}deg)`;ptr.style.opacity=Math.min(1,p/70)}},{passive:true});
 addEventListener('touchend',()=>{if(y0!==null&&pull>80){buzz(15);try{if(typeof fnResume==='function')fnResume()}catch(e){}ptr.classList.add('spin');setTimeout(()=>ptr.classList.remove('spin'),900)}ptr.style.opacity=0;ptr.style.transform='translate(-50%,-40px)';y0=null;pull=0});
})();
