// installable web app (only in the /app build)
let installEvt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(view==='home')render()});
addEventListener('appinstalled',()=>{installEvt=null;if(view==='home')render()});
const homeBase=V.home;
V.home=()=>{if(standalone())return homeBase();
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
 const card=`<div class="card"><h2>ফোনে অ্যাপ হিসেবে রাখুন</h2>${installEvt?'<button class="btn gold" data-act="install" style="margin-top:8px">ইনস্টল করুন</button>':`<p class="mut">${ios?'Safari-তে খুলে Share বোতাম চাপুন, তারপর "Add to Home Screen" বেছে নিন।':'ব্রাউজারের মেনু (⋮) থেকে "Install app" বা "Add to Home screen" বেছে নিন।'}</p>`}</div>`;
 return homeBase().replace(/<\/main>$/,card+'</main>')};
// the browser's install offer can arrive while the first screen is already up
A.install=async()=>{if(!installEvt)return;const e=installEvt;installEvt=null;e.prompt();await e.userChoice;render()};
// the Android APK loads the live page itself (MainActivity) and keeps its own offline copy: no service worker there
if(window.FNApp&&'serviceWorker' in navigator)navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});
if('serviceWorker' in navigator&&!window.FNApp)navigator.serviceWorker.register('/app/sw.js',{scope:'/app'}).catch(()=>{});
