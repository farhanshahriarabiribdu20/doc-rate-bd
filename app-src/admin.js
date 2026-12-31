// ---------- অ্যাডমিন প্যানেল (শুধু অনুমোদিত জিমেইলে; api/_adminGoogle.js) ----------
// The website's admin panel in a frame over the app (/fn-admin.html). The mark fn_adm only decides whether the button is drawn; the server checks the Google
// profile itself every time the panel opens. The frame stays a minute after closing, because edits still waiting are published when the panel closes.
const ADM={f:null,t:0};
const admOn=()=>{try{return !!(PF.local&&localStorage.getItem('fn_adm')===PF.local.id)}catch(e){return false}};
function admSet(on){const was=admOn();try{if(on&&PF.local)localStorage.setItem('fn_adm',PF.local.id);else localStorage.removeItem('fn_adm')}catch(e){}
 if(!on)admDrop();if(was!==admOn()&&view==='profile'&&PF.mode==='menu'&&!PF.busy)render()}
function admDrop(){clearTimeout(ADM.t);if(ADM.f){ADM.f.remove();ADM.f=null}document.body.classList.remove('admopen')}
const admCard=()=>admOn()?`<button class="card admbtn" data-act="admOpen">${img('cog')}<b>অ্যাডমিন প্যানেল</b><span class="chev">›</span></button>`:'';
A.admOpen=(e,tab)=>{if(!admOn())return;clearTimeout(ADM.t);const h=tab==='orders'?'#orders'+Date.now():''; // a new number each time, or the frame would not notice
 if(ADM.f){ADM.f.hidden=false;try{ADM.f.contentWindow.fnAdminOpen();if(h)ADM.f.contentWindow.location.hash=h}catch(x){admDrop();return A.admOpen(e,tab)}}
 else{const f=document.createElement('iframe');f.id='admFrame';f.title='অ্যাডমিন প্যানেল';f.src='/fn-admin.html'+h;document.body.appendChild(f);ADM.f=f}
 document.body.classList.add('admopen')};
// called by the panel's ✕ (App.jsx) and by the back button
window.fnAdminClosed=()=>{if(!ADM.f)return;ADM.f.hidden=true;document.body.classList.remove('admopen');clearTimeout(ADM.t);ADM.t=setTimeout(admDrop,60000)};
function admBack(){if(!ADM.f||ADM.f.hidden)return false;let done=false;try{done=ADM.f.contentWindow.fnAdminBack()}catch(e){}if(!done)window.fnAdminClosed();return true}
