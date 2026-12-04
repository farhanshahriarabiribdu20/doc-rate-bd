// ---------- পাশের মেনু (ড্রয়ার): প্রোফাইল + ধরন অনুযায়ী তালিকা ----------
// Opens from the ☰ button at the top left (Home hero and the header of every bottom-bar tab; deeper screens keep their back arrow). The header shows the profile (initial, name, type); the list depends on the profile
// type (owner's table, 5 Dec 2026). Without a profile everybody sees the full list. The bottom bar stays the five tabs for everybody, so nothing is hidden.
const DR_ALL=['farmer','dealer','paikar','company'];
const DR_ITEMS=[
 ['🏠','#fde7e3','হোম',{go:'home'},DR_ALL],
 ['💬','#e1effa','রেট চ্যাট',{go:'rchat'},DR_ALL],
 ['👥','#e6f4e1','কমিউনিটি (প্রশ্ন ও ছবি)',{go:'comm'},DR_ALL],
 ['👤','#ede4f5','আমার প্রোফাইল',{act:'pfOpen'},DR_ALL],
 ['🐔','#e4f3e4','আমার খামার (ব্যাচ ও হিসাব)',{go:'batch'},['farmer']],
 ['📈','#fdeede','বাচ্চার (DOC) দর',{go:'rates',arg:'doc'},['farmer','dealer','company']],
 ['🍗','#fdf0d9','রেডি মুরগি ও ডিমের দর',{go:'rates',arg:'ready'},['farmer','paikar']],
 ['📒','#e4ecf5','বাকির খাতা',{go:'ledger'},['farmer','dealer','paikar']],
 ['🩺','#fbe3e3','রোগ ও চিকিৎসা',{go:'health'},['farmer']],
 ['🏪','#dff1ec','মুরগি কেনাবেচা',{go:'sell'},['farmer','dealer','paikar']],
 ['📚','#f3ecdf','বই',{go:'books'},DR_ALL],
 ['⚙️','#ececec','সেটিংস ও ব্যাকআপ',{go:'backup'},DR_ALL]];
const drType=()=>(typeof PF==='object'&&PF.local&&PF.local.type)||'';
function drawerHtml(){const l=typeof PF==='object'?PF.local:null,t=drType(),nm=l?l.name:'',lab=l?(PF_LAB[t]||''):'';
 const items=DR_ITEMS.filter(i=>!t||i[4].includes(t)).map(i=>`<button class="dr-item" ${i[3].act?`data-act="${i[3].act}"`:`data-go="${i[3].go}"${i[3].arg?` data-arg="${i[3].arg}"`:''}`}><span class="dr-ic" style="background:${i[1]}">${i[0]}</span><span>${i[2]}</span></button>`).join('');
 return `<div class="dr-back" data-act="menuClose"></div><aside class="dr-panel" role="dialog" aria-label="মেনু"><button class="dr-head" data-act="pfOpen"><span class="dr-av">${l?esc([...nm][0]||'?').toUpperCase():'?'}</span><b>${l?esc(nm):'প্রোফাইল খুলুন'}</b><small>${l?esc(lab):'নাম, নম্বর ও পিন দিয়ে ফোন বদলালেও হিসাব ফেরত পাবেন'}</small></button><div class="dr-list">${items}${l?`<div class="dr-sep"></div><button class="dr-item dr-out" data-act="menuLogout"><span class="dr-ic" style="background:#f6e3e3">🚪</span><span>${confirmKey==='drOut'?'নিশ্চিত? আবার চাপুন':'লগআউট'}</span></button>`:''}</div></aside>`}
function drawerEl(){let d=$('#drawer');if(!d){d=document.createElement('div');d.id='drawer';d.hidden=true;document.body.appendChild(d)}return d}
function drawerPaint(){const d=drawerEl();d.innerHTML=drawerHtml()}
const drawerClose=()=>{const d=$('#drawer');if(d&&!d.hidden){d.classList.remove('open');document.body.classList.remove('dr-lock');setTimeout(()=>{if(!d.classList.contains('open'))d.hidden=true},220)}};
document.addEventListener('click',e=>{if(e.target.closest('#drawer .dr-item,#drawer .dr-head')&&!e.target.closest('[data-act="menuLogout"]'))drawerClose()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')drawerClose()});
Object.assign(A,{
 menuOpen(){confirmKey=null;drawerPaint();const d=drawerEl();d.hidden=false;document.body.classList.add('dr-lock');requestAnimationFrame(()=>d.classList.add('open'))},
 menuClose(){drawerClose()},
 menuLogout(){if(confirmKey!=='drOut'){confirmKey='drOut';drawerPaint();return}confirmKey=null;pfSave(null);PF.mode='menu';PF.state='idle';drawerClose();render();toast('এই ফোন থেকে বের হয়েছেন। হিসাব ফোনে থেকে গেছে।')}
});
