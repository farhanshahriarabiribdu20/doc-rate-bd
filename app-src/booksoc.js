// ---------- বইয়ের লাইক, কমেন্ট, শেয়ার (owner, 27 Dec 2026: "so that people share it and the app spreads") ----------
// Likes and comments = piccom.js / api/_piccom.js with the book's id (b-…). Share works without the server. Every share carries the Play Store link.
const PLAYLINK='https://play.google.com/store/apps/details?id=com.fosholnexa.khamari';
const BSI={wa:'<svg viewBox="0 0 24 24"><path d="M4 20l1.200-4.100A8 8 0 1 1 8.300 18.900zM9 8.500c-.5 3 3 6.500 6.300 6.300l.7-1.900-2-1-1 .9c-1-.5-1.700-1.300-2.200-2.200l.9-1-.9-2z"/></svg>',
 fb:'<svg viewBox="0 0 24 24"><path d="M14 21v-7h3l.5-3.500H14V8.300c0-1 .4-1.800 1.900-1.800h1.800V3.300C17.300 3.200 16.400 3 15.400 3 12.700 3 11 4.700 11 7.700v2.800H8V14h3v7z"/></svg>',
 pic:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.500" cy="9.500" r="1.600"/><path d="M4 18l5.500-5 4 3.500 2.500-2 4 3.500"/></svg>',
 copy:'<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="13" rx="2.500"/><path d="M16 8V5.500A2.500 2.500 0 0 0 13.500 3h-7A2.500 2.500 0 0 0 4 5.500v9A2.500 2.500 0 0 0 6.500 17H8"/></svg>'};
// Every built-in book gets its own id for likes, comments and readers from its key, so they work without an entry in the admin's list and stay when one is added.
// The server's list of these ids (api/_ownBooks.js) is written by build.py with the same rule. The first three books keep the ids of their admin entries.
Object.keys(BKS).forEach(k=>{if(!['broiler30','winter','broiler'].includes(k))BKS[k].soc=`b-${k.padEnd(6,'0')}-000001`;BKS[k].t0=Date.parse(BKS[k].at||'')||0});
// a book is marked for a week (other things two days): the list is short and people come back to it slowly
const bkNew=t=>t>0&&Date.now()-t<7*864e5?' <em class="newb">নতুন</em>':'';
const bkOf=(id,k)=>{const o=id&&Object.keys(BKS).find(x=>BKS[x].soc===id);if(o){id='';k=o}const b=(NET.books.data||[]).find(x=>id?x.id===id:bkKey(x.title)===k);if(!b){const p=pbOf(id);if(p)return {id,title:p.title,cover:p.cover||p.smp[0]||'',sub:'নমুনা পৃষ্ঠা দেখুন ফসল নেক্সায়',link:PBAPK?PLAYLINK:pbLink(id),txt:`📕 ${p.title}\n\nবইয়ের নমুনা পৃষ্ঠা দেখুন:\n${PBAPK?PLAYLINK:pbLink(id)}`}}return b||(BKS[k]?{id:'',title:BKS[k].t,cover:BKS[k].cov==='logo'?'':IMG[BKS[k].cov]||''}:null)};
const bkShBtn=(id,k)=>`<button data-act="bkShare" data-id="${id}" data-k="${k||''}" aria-label="শেয়ার">${CMI.share}<span>শেয়ার</span></button>`;
function bkBarIn(id,sh){const p=PC.on&&PC.pics[id],on=!!pcLikes()[id];
 return `<div class="pcbar bksocb">${p?`<button class="${on?'on':''}" data-act="pcLike" data-id="${id}" aria-pressed="${on}" aria-label="লাইক">${CMI.like}<span>লাইক</span>${p.lk?`<i>${bn(p.lk)}</i>`:''}</button><button data-act="pcOpen" data-id="${id}" aria-label="কমেন্ট">${CMI.cmt}<span>কমেন্ট</span>${p.items.length?`<i>${bn(p.items.length)}</i>`:''}</button>`:''}${sh||bkShBtn(id)}</div>`}
const bkSoc=(id,k)=>(id=k&&BKS[k]&&BKS[k].soc||id)&&/^b-[a-z0-9]{6,12}-[a-f0-9]{6}$/.test(id)?`<div class="pcslot bksoc" data-pcs="${id}">${bkBarIn(id)}</div>`:`<div class="bksoc"><div class="pcbar bksocb">${bkShBtn(id||'',k)}</div></div>`;
// at the end of an opened book
const bkSocRead=()=>{const b=bkOf('',arg);return `<div class="card bksoccard">${bkSoc(b?b.id:'',arg)}</div>`};
LOAD.read=()=>pcLoad();
const bkShText=b=>b.txt||`📗 ${b.title}\n\nবইটি বিনামূল্যে পড়ুন ফসল নেক্সা অ্যাপে। সাথে পাবেন মুরগির আজকের বাজারদর, রোগের লক্ষণ আর ব্যাচের হিসাব।\n\nঅ্যাপ নামান:\n${PLAYLINK}`;
let bkSh=null,bkShBusy=false;
function bkShareX(){bkSh=null;const s=document.getElementById('bkShare');if(s)s.remove();document.body.classList.remove('pcopen')}
// a picture to post: cover, title and where to get the app
async function bkPoster(b){try{for(const w of[500,700])await document.fonts.load(w+" 40px 'Noto Sans Bengali'",'বই')}catch(e){}
 const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),font=(w,n)=>x.font=`${w} ${n}px 'Noto Sans Bengali',sans-serif`;
 const load=(src,cors)=>new Promise(r=>{if(!src)return r(null);const i=new Image();if(cors)i.crossOrigin='anonymous';const t=setTimeout(()=>r(null),8000);i.onload=()=>{clearTimeout(t);r(i)};i.onerror=()=>{clearTimeout(t);r(null)};i.src=src});
 const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#0a3d19');g.addColorStop(1,'#1b7a2f');x.fillStyle=g;x.fillRect(0,0,W,H);x.textAlign='center';
 const cv=await load(b.cover,!/^data:/.test(b.cover||''))||await load(IMG.books),k=Math.min(660/cv.width,760/cv.height),w=cv.width*k,h=cv.height*k,y0=70+(760-h)/2;
 x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=40;x.shadowOffsetY=14;x.drawImage(cv,(W-w)/2,y0,w,h);x.restore();
 x.fillStyle='#fff';font(700,58);const lines=[];let l='';for(const t of b.title.split(/\s+/)){const n=l?l+' '+t:t;if(x.measureText(n).width>W-130&&l){lines.push(l);l=t}else l=n}if(l)lines.push(l);
 let y=930;lines.slice(0,2).forEach((t,i)=>{x.fillText(i===1&&lines.length>2?t+'…':t,W/2,y,W-110);y+=78});
 font(500,42);x.fillStyle='#cfe9d5';x.fillText(b.sub||'বিনামূল্যে পড়ুন ফসল নেক্সা অ্যাপে',W/2,y+4,W-110);
 x.fillStyle='#ffc928';x.fillRect(0,H-190,W,190);x.fillStyle='#0a3d19';font(700,50);x.fillText('Play Store-এ লিখুন: FosholNexa',W/2,H-104,W-90);font(500,36);x.fillText('fosholnexa.com',W/2,H-46);return c}
// the share sheet: a book, or anything with {title, txt, poster(), file} (question of the day)
function bkShOpen(b){bkShareX();bkSh=b;const s=document.createElement('div');s.id='bkShare';
  const it=(k,c,i,t)=>`<button data-act="bkShGo" data-id="${k}"><i style="background:${c}">${BSI[i]}</i><span>${t}</span></button>`;
  s.innerHTML=`<div class="pcback" data-act="bkShareX"></div><div class="pcpanel bkshp" role="dialog" aria-modal="true" aria-label="শেয়ার করুন"><div class="pctop"><b>শেয়ার করুন</b><button class="pcx" data-act="bkShareX" aria-label="বন্ধ করুন">${IC_X}</button></div><p class="bksht">${esc(b.title)}</p><div class="bkshg">${it('wa','#1fa855','wa','WhatsApp')}${it('fb','#1877f2','fb','Facebook')}${it('pic','#b7791f','pic','ছবি পাঠান')}${it('copy','#4b5f52','copy','লিংক কপি')}</div></div>`;
  document.body.appendChild(s);document.body.classList.add('pcopen')}
Object.assign(A,{
 bkShare(e){const b=bkOf(e.dataset.id,e.dataset.k);if(b)bkShOpen(b)},
 bkShareX(){bkShareX()},
 async bkShGo(e){const b=bkSh,k=e.dataset.id;if(!b||bkShBusy)return;
  if(k==='wa'){openExt('https://wa.me/?text='+encodeURIComponent(bkShText(b)));return bkShareX()}
  if(k==='fb'){openExt('https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(b.link||PLAYLINK));return bkShareX()}
  if(k==='copy'){chatCopyStr(bkShText(b));return bkShareX()}
  bkShBusy=true;e.disabled=true;
  try{const c=b.poster?await b.poster():await bkPoster(b),name=b.file||'fosholnexa-boi.png';
   if(window.FNApp&&typeof FNApp.shareImage==='function'){FNApp.shareImage(name,c.toDataURL('image/png').split(',')[1]);return bkShareX()}
   const blob=await new Promise(r=>c.toBlob(r,'image/png')),file=new File([blob],name,{type:'image/png'});
   if(navigator.canShare&&navigator.canShare({files:[file]})){try{await navigator.share({files:[file],text:bkShText(b)});return bkShareX()}catch(x){if(x.name==='AbortError')return}}
   download(blob,name);toast('ছবিটি ডাউনলোড হয়েছে');bkShareX()
  }catch(x){toast('ছবি বানানো যায়নি, আবার চেষ্টা করুন')}finally{bkShBusy=false;e.disabled=false}}
});
