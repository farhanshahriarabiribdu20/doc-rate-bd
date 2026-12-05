// installable web app (only in the /app build)
let installEvt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(view==='home')render()});
addEventListener('appinstalled',()=>{installEvt=null;if(view==='home')render()});
// the "ফোনে অ্যাপ হিসেবে রাখুন" card at the bottom of Home was removed (owner, 5 Dec 2026: nothing below the online count)
// the browser's install offer can arrive while the first screen is already up
A.install=async()=>{if(!installEvt)return;const e=installEvt;installEvt=null;e.prompt();await e.userChoice;render()};
// the Android APK loads the live page itself (MainActivity) and keeps its own offline copy: no service worker there
if(window.FNApp&&'serviceWorker' in navigator)navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});
if('serviceWorker' in navigator&&!window.FNApp)navigator.serviceWorker.register('/app/sw.js',{scope:'/app'}).catch(()=>{});
