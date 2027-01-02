function gpic(l){try{const u=localStorage.getItem('fn_gpic')||'';return l&&String(l.id||'').startsWith('g-')&&/^https:\/\/[a-z0-9-]+\.googleusercontent\.com\//i.test(u)?u:''}catch(e){return ''}}
// ---------- পাশের মেনু (ড্রয়ার): প্রোফাইল + ধরন অনুযায়ী তালিকা ----------
// Opens from the ☰ button at the top left (Home hero and the header of every bottom-bar tab; deeper screens keep their back arrow). The header shows the profile (initial, name, type); the list depends on the profile
// type (owner's table, 5 Dec 2026). Without a profile everybody sees the full list. The bottom bar stays the five tabs for everybody, so nothing is hidden.
const DR_ALL=['farmer','dealer','paikar','company','vet','visitor'];
const DR_ITEMS=[
 ['home','#fde7e3','হোম',{go:'home'},DR_ALL,0],
 ['user','#ede4f5','আমার প্রোফাইল',{act:'pfOpen'},DR_ALL,0],
 ['mail','#fdeede','আমার বার্তা',{go:'inbox'},DR_ALL,0],
 ['chat','#e1effa','লাইভ চ্যাট',{go:'rchat'},DR_ALL,0],
 ['users','#e6f4e1','খামারি পোস্ট',{go:'comm'},DR_ALL,0],
 ['pt_paikar','#fdeede','ডিলার ও পাইকার পোস্ট',{go:'tpost'},DR_ALL,0],
 ['users','#e1effa','ফসল নেক্সা নেটওয়ার্ক',{go:'netw'},DR_ALL,0],
 ['handshake','#e6f4e1','ডিলার ও পাইকার তালিকা',{go:'dir'},DR_ALL,2],
 ['trophy','#fff3cf','লিডারবোর্ড',{go:'board'},DR_ALL,0],
 ['broiler','#e4f3e4','আমার খামার (ব্যাচ ও হিসাব)',{go:'batch'},['farmer'],1],
 ['graph','#fdeede','বাচ্চার (DOC) দর',{go:'rates',arg:'doc'},['farmer','dealer','company','visitor'],2],
 ['drumstick','#fdf0d9','রেডি মুরগির দর',{go:'rates',arg:'ready'},['farmer','paikar','visitor'],2],
 ['clip','#e4ecf5','বাকির খাতা',{go:'ledger'},['farmer','dealer','paikar'],1],
 ['steth','#fbe3e3','রোগ শনাক্তকরণ ও সমাধান',{go:'health'},['farmer','vet'],1],
 ['parcel','#f7eadb','আমার অর্ডার',{go:'myord'},DR_ALL,2],
 ['pill','#fde7ef','মেডিসিন',{go:'medo'},DR_ALL,2],
 ['chick','#fff3cf','বাচ্চা অর্ডার দিন',{go:'order'},DR_ALL,2],
 ['chick','#fff3cf','বাচ্চা বিক্রি',{go:'chicks'},DR_ALL,2],
 ['market','#dff1ec','কেনা-বেচা',{go:'sell'},['farmer','dealer','paikar','vet','visitor'],2],
 ['cart','#fff3cf','আমার বিজ্ঞাপন',{go:'myads'},DR_ALL,2],
 ['phone','#e6f4e1','আমার আগ্রহ',{go:'ints'},DR_ALL,2],
 ['book','#e1effa','খামার পরিচালনা গাইড',{go:'guide'},DR_ALL,1],
 ['video','#fbe3e3','ভিডিও',{go:'vids'},DR_ALL,3],
 ['books','#f3ecdf','বই',{go:'books'},DR_ALL,3],
 ['cog','#ececec','সেটিংস',{go:'backup'},DR_ALL,3]];
const drType=()=>(typeof PF==='object'&&PF.local&&PF.local.type)||'';
const DR_SEC=['মূল','আমার খামার','বাজার','আরও'];
const DRH_U='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.8-4 3.800-6 7.500-6s6.700 2 7.500 6"/></svg>';
const DRH_V='<svg class="v" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.500 12.300l3.100 3.100 5.900-6.300"/></svg>';
function drawerHtml(){const l=typeof PF==='object'?PF.local:null,t=drType(),nm=l?l.name:'',lab=l?(PF_LAB[t]||''):'',g=!!(l&&/^g-/.test(l.id||''));
 const vis=DR_ITEMS.filter(i=>(i[3].go!=='medo'||medAny())&&(!t||i[4].includes(t)));
 const it=i=>`<button class="dr-item${i[3].go&&i[3].go===view&&!i[3].arg?' on':''}" ${i[3].act?`data-act="${i[3].act}"`:`data-go="${i[3].go}"${i[3].arg?` data-arg="${i[3].arg}"`:''}`}><span class="dr-ic" style="background:${i[1]}">${img(i[0])}</span><span class="dr-tx">${i[2]}${i[3].go==='inbox'&&typeof DM==='object'&&DM.unread?` <b class="dmn">${bn(DM.unread)}</b>`:''}</span></button>`;
 const secs=DR_SEC.map((n,k)=>{const a=vis.filter(i=>i[5]===k);return a.length?`<div class="dr-sec">${n}</div><div class="dr-grp">${a.map(it).join('')}</div>`:''}).join('');
 const out=l?`<div class="dr-gout"><button class="dr-logout" data-act="menuLogout"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg><span>লগআউট</span></button></div>`:'';
 return `<div class="dr-back" data-act="menuClose"></div><aside class="dr-panel" role="dialog" aria-label="মেনু"><div class="drh" style="background-image:linear-gradient(160deg,rgba(6,48,22,.9),rgba(16,96,42,.94)),url(${IMG.farm})"><div class="drh-acts">${typeof notifCan==='function'&&notifCan()?`<button class="drh-ib" id="drBell" data-act="notifBell" aria-label="নোটিফিকেশন" aria-pressed="${notifIsOn()}">${notifIsOn()?IC_BELL:IC_BELL_OFF}</button>`:''}<button class="drh-ib" data-act="menuClose" aria-label="বন্ধ করুন">${IC_X}</button></div><button class="drh-me" data-act="pfOpen"><span class="dr-av">${l?(gpic(l)?`<img src="${esc(gpic(l))}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:'')+esc([...nm][0]||'?').toUpperCase():img('user')}</span><span class="drh-nm"><b>${l?esc(nm):'স্বাগতম'}</b>${l&&admOn()?ADMB:''}</span>${l?`<span class="drh-inf"><i>${DRH_U}${esc(lab)}</i>${g?`<i>${DRH_V}Google যাচাইকৃত</i>`:''}</span>`:'<span class="drh-cta">লগ ইন করুন ›</span>'}</button></div><div class="dr-list">${secs}${out}<p class="dr-foot">FosholNexa BD · fosholnexa.com<br><a href="/terms.html" target="_blank" rel="noopener">শর্তাবলী</a> · <a href="/privacy.html" target="_blank" rel="noopener">গোপনীয়তা নীতি</a></p></div></aside>`}
function drawerEl(){let d=$('#drawer');if(!d){d=document.createElement('div');d.id='drawer';d.hidden=true;document.body.appendChild(d)}return d}
function drawerPaint(){const d=drawerEl();d.innerHTML=drawerHtml();if(typeof paintNew==='function')paintNew()}
const drawerClose=()=>{const d=$('#drawer');if(d&&!d.hidden){d.classList.remove('open');document.body.classList.remove('dr-lock');setTimeout(()=>{if(!d.classList.contains('open'))d.hidden=true},220)}};
document.addEventListener('click',e=>{if(e.target.closest('#drawer .dr-item,#drawer .drh-me')&&!e.target.closest('[data-act="menuLogout"]'))drawerClose()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')drawerClose()});
Object.assign(A,{
 menuOpen(){confirmKey=null;drawerPaint();if(typeof CPUSH_OK==='function'&&CPUSH_OK()&&!cpush.ready&&typeof cpushState==='function')cpushState();const d=drawerEl();d.hidden=false;document.body.classList.add('dr-lock');requestAnimationFrame(()=>d.classList.add('open'))},
 menuClose(){drawerClose()},
 async menuLogout(){if(confirmKey!=='drOut'){askYesNo('drOut',{title:'লগআউট করবেন?',text:'এই ফোন থেকে প্রোফাইল বের হবে। আপনার হিসাব ফোনেই থাকবে।',yes:'হ্যাঁ, লগআউট',no:'না, থাকুন',danger:1},()=>A.menuLogout());return}confirmKey=null;drawerClose();await pfFlush();pfSave(null);PF.mode='menu';PF.state='idle';render();toast('এই ফোন থেকে বের হয়েছেন। হিসাব ফোনে থেকে গেছে।')}
});

// one small round help button instead of two labelled buttons that sat on top of the content (owner, 5 Dec 2026: professional look)
Object.assign(A,{fabToggle(){const f=$('#fabs');if(!f)return;const o=f.classList.toggle('open');const b=f.querySelector('.fab-main');if(b)b.setAttribute('aria-expanded',o?'true':'false')}});
document.addEventListener('click',e=>{const f=$('#fabs');if(f&&f.classList.contains('open')&&!e.target.closest('[data-act="fabToggle"]'))f.classList.remove('open')},true);
