// ---------- iPhone / iPad (owner, 1 Jan 2027): the same web app, put on the home screen from Safari. Free; no App Store build. ----------
// `:root.ios` is set in the page's head (build.py). Nothing here runs on Android or in the APK.
const IOS=document.documentElement.classList.contains('ios');
const iosApp=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
// inside Facebook, Messenger or Instagram neither "Add to Home Screen" nor the Google login works: first Safari
const iosIn=()=>/FBAN|FBAV|FB_IAB|Instagram|Messenger|Line\//i.test(navigator.userAgent);
const IOS_V=(()=>{const m=/(?:CPU (?:iPhone )?OS |Version\/)(\d+)/.exec(navigator.userAgent);return m?Number(m[1]):0})();
const ISV=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ISH=ISV('<path d="M12 15V3.500"/><path d="M8 7l4-4 4 4"/><path d="M8 10.500H6.500A1.500 1.500 0 0 0 5 12v7.500A1.500 1.500 0 0 0 6.500 21h11a1.500 1.500 0 0 0 1.500-1.500V12a1.500 1.500 0 0 0-1.500-1.500H16"/>'),IPLUS=ISV('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'),IDOT=ISV('<circle cx="5.500" cy="12" r="1.200"/><circle cx="12" cy="12" r="1.200"/><circle cx="18.500" cy="12" r="1.200"/>'),IOK=ISV('<path d="M5 12.500l4.500 4.500L19 7.500"/>');
function iosGuide(){iosX();const s=iosIn()
  ?[[IDOT,'উপরের বা নিচের <b>•••</b> বোতামে চাপ দিন'],[ISH,'<b>Open in external browser</b> বা <b>Open in Safari</b> বেছে নিন'],[IPLUS,'Safari-তে অ্যাপ খুললে এই বোতামে আবার চাপ দিন']]
  :[[ISH,`Safari-র <b>Share</b> বোতামে চাপ দিন${IOS_V>=26?'। না দেখলে আগে <b>•••</b> বোতামে চাপ দিন':''}`],[IPLUS,'নিচে নেমে <b>Add to Home Screen</b> বেছে নিন'],[IOK,'উপরে <b>Add</b> চাপুন, তারপর হোম স্ক্রিনের আইকন থেকে অ্যাপ খুলুন']];
 const d=document.createElement('div');d.id='iosbox';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','আইফোনে অ্যাপ বসান');
 d.innerHTML=`<div class="iosdim" data-act="iosX"></div><div class="ioscard"><div class="ioshd"><img src="${IMG.logo}" alt=""><h3>আইফোনে অ্যাপ বসান</h3><button data-act="iosX" aria-label="বন্ধ করুন">${IC_X}</button></div><ol>${s.map((x,i)=>`<li><i>${bn(i+1)}</i><span class="iosic">${x[0]}</span><p>${x[1]}</p></li>`).join('')}</ol></div>`;
 document.body.appendChild(d)}
function iosX(){const d=document.getElementById('iosbox');if(d)d.remove()}
A.iosGuide=()=>{if(typeof drawerClose==='function'&&document.getElementById('drawer'))drawerClose();iosGuide()};A.iosX=iosX;
if(IOS&&!iosApp()){DR_ITEMS.push(['phone','#e1effa','আইফোনে অ্যাপ বসান',{act:'iosGuide'},DR_ALL,3]);
 // the website's "আইফোনে অ্যাপ বসান" button opens /app#ios
}
if(location.hash==='#ios'){history.replaceState(null,'',location.pathname);if(IOS&&!iosApp())setTimeout(iosGuide,400)}
