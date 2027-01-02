if(window.FNApp)document.documentElement.classList.add('apk'); // the APK already pads the system bars itself, so no extra safe-area inset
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
 // pull down on any screen = always refresh it: rate screens force a re-read (CDN copy), other screens re-run their loader
 function fnPull(){if(view==='rchat'||view==='dmw'||view==='vid'||document.querySelector('#askbox,.vclose'))return;
  // pull = refresh the whole app: every source this phone has already loaded is read again (still the CDN copies, no cache skipping), then the open screen reloads
  if(typeof dropFailed==='function')dropFailed();
  const ks=new Set(typeof WATCH==='object'&&WATCH[view]?WATCH[view]():[]);
  if(typeof NET==='object')Object.keys(NET).forEach(k=>{if(NET[k]&&NET[k].at&&typeof SRC==='object'&&SRC[k])ks.add(k)});
  ks.forEach(k=>need(k,{force:true,quiet:true}));
  if(typeof WATCH==='object'&&WATCH[view])return;
  if(typeof LOAD==='object'&&LOAD[view])LOAD[view]();else{const y=scrollY;render();scrollTo(0,y)}}
 // pull to refresh on rate screens (reuses fnResume, i.e. the CDN-cached reads)
 let y0=null,pull=0,busy=false;const ptr=document.createElement('div');ptr.id='ptr';
 ptr.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/></svg>';document.body.appendChild(ptr);
 const ptrAt=(p,o)=>{ptr.style.transform=`translate(-50%,${p}px)`;ptr.style.opacity=o};
 addEventListener('touchstart',e=>{y0=(!busy&&scrollY<=0&&e.touches.length===1)?e.touches[0].clientY:null;pull=0},{passive:true});
 addEventListener('touchmove',e=>{if(y0===null)return;pull=Math.max(0,e.touches[0].clientY-y0);if(pull>0&&scrollY<=0){const p=Math.min(pull,110)*.62;ptr.classList.remove('back');ptr.firstChild.style.transform=`rotate(${pull*3.2}deg)`;ptrAt(p+8,Math.min(1,pull/60))}},{passive:true});
 addEventListener('touchend',()=>{if(y0!==null&&pull>80){buzz(15);busy=true;try{fnPull()}catch(e){}ptr.classList.add('spin');ptrAt(64,1);setTimeout(()=>{ptr.classList.remove('spin');ptr.classList.add('back');ptrAt(-48,0);busy=false},1100)}else{ptr.classList.add('back');ptrAt(-48,0)}y0=null;pull=0});
})();

// Yes / No confirm dialog (red = dangerous yes, green = stay). askYesNo(key, {title,text,yes,no,danger}, retry): "yes" sets confirmKey=key and runs retry().
window.askYesNo=(key,o,retry)=>{
 const old=document.getElementById('askbox');if(old)old.remove();
 const d=document.createElement('div');d.id='askbox';d.setAttribute('role','alertdialog');d.setAttribute('aria-modal','true');
 const esc2=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 d.innerHTML=`<div class="askcard"><div class="askic ${o.danger?'dn':''}">${img(o.danger?'alert':'check')}</div><h3>${esc2(o.title)}</h3><p>${esc2(o.text)}</p><div class="askbtns"><button class="askno" data-ask="no">${esc2(o.no||'না, থাক')}</button><button class="askyes ${o.danger?'dn':''}" data-ask="yes">${esc2(o.yes||'হ্যাঁ')}</button></div></div>`;
 document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('on'));
 const close=()=>{d.classList.remove('on');setTimeout(()=>d.remove(),180)};
 d.addEventListener('click',e=>{const b=e.target.closest('[data-ask]');if(!b&&e.target!==d)return;e.stopPropagation();close();if(b&&b.dataset.ask==='yes'){confirmKey=key;try{const r=retry();if(r&&r.catch)r.catch(()=>{})}catch(err){console.error(err)}}else confirmKey=null},true);
 const nob=d.querySelector('.askno');if(nob)nob.focus();
};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const d=document.getElementById('askbox');if(d){d.remove();confirmKey=null}}});

// the round help button hides while the page scrolls, so it never sits on top of a price (owner, 6 Dec 2026)
{let tm=0;addEventListener('scroll',()=>{document.body.classList.add('scrolling');clearTimeout(tm);tm=setTimeout(()=>document.body.classList.remove('scrolling'),700)},{passive:true})}

// Instant notifications for everybody (owner, 11 Dec 2026: users should come back to the app when a rate, a market ad or a chat message arrives).
// Once per phone, a few seconds after the app is open and the person is signed in: turns on chat + rate/news + market messages
// (the phone itself still asks the notification permission). Only the Android app has these; older APKs lack the methods (guarded).
setTimeout(()=>{try{
 if(!window.FNApp||!FNApp.notifState||!FNApp.setChat)return;
 const uid=localStorage.getItem('fn_app_uid');if(!uid||document.body.classList.contains('gated'))return;
 if(localStorage.getItem('fn_notif_auto')||noteOff())return;
 localStorage.setItem('fn_notif_auto','1');
 if(FNApp.notifState()==='on')return;
 FNApp.setChat(uid,true);
}catch(e){}},6000);
