// ---------- one search bar for the whole app (owner, 29 Dec 2026) ----------
// The bar sits in the Home header; a tap opens `find`, where results come while typing. Everything is searched on the phone, in what the app has already loaded, plus four
// lists it reads once when the screen opens (dealers, খামারি পোস্ট, ডিলার ও পাইকার পোস্ট, "কিনতে চাই"; the shared CDN copies, at most every 10 minutes). Nothing typed here is sent anywhere.
// An entry = {g group, ic icon, t title, s small line, h words of the title, b more text (one normalised string), r value on the right, f what a tap does, w extra weight}.
// New content: a new screen = a line in FD_PAGES; tools, books, diseases, guide chapters and videos are found by themselves.
SRC.fdir={u:DIR_URL+'&all=1',pick:j=>j.enabled===false?[]:list(j,'items').filter(x=>DIR_ID.test(x.id||'')&&DIR_TYPE[x.t]).map(x=>({id:x.id,n:txt(x.n,40),t:x.t,d:txt(x.d,60),pm:txt(x.pm,16),co:txt(x.co,40),c:x.c?1:0,m:x.m?1:0,v:x.v?1:0,nw:x.nw===1}))};
const fdPosts=j=>j.enabled===false?[]:cmRows(list(j,'items')).filter(m=>!m.re).map(m=>({id:m.id,t:m.t,n:m.name,x:m.text,d:m.dt}));
SRC.fcm={u:CM_URL,pick:fdPosts};SRC.ftp={u:CM_URL+'&b=t',pick:fdPosts};
SRC.fwt={u:WT_URL,pick:j=>j.enabled===false?[]:list(j,'items').filter(m=>WT_ID.test(m.id||'')&&!m.re&&!m.cl).map(m=>({id:m.id,t:ts(m.t),n:txt(m.name,30),x:txt(m.text,300),d:txt(m.dt,60),product:PRODUCTS.some(p=>p[0]===m.pr)?m.pr:'other',customName:txt(m.cn,40),q:Number(m.q)||0,u:UNITS[m.u]?m.u:'kg'}))};
for(const k of ['fdir','fcm','ftp','fwt'])NET[k]={data:null,state:'idle',at:0};
const FD={q:'',y:0,st:null,dy:null,res:[],open:{},n:0};
const FD_G={now:'সরাসরি উত্তর',price:'আজকের দর',mine:'আমার খামার',page:'অ্যাপের পাতা',dis:'রোগ ও লক্ষণ',tool:'খামার টুলস',guide:'পালন গাইড',book:'বই',vid:'ভিডিও',ad:'কেনা-বেচা',dir:'ডিলার ও পাইকার',talk:'খামারি পোস্ট',trade:'ডিলার ও পাইকার পোস্ট'};
const FD_W={now:9,price:1.6,mine:.8,page:1,dis:1,tool:.75,guide:.6,book:.5,vid:.4,ad:.5,dir:.6,talk:.2,trade:.25};
// words that mean the same thing, in Bengali, English and Banglish: whichever is typed, all are looked for
const FD_SYN=['ব্রয়লার বয়লার broiler boiler broilar','সোনালী শোনালি sonali shonali','কালার color colour','লেয়ার layer leyar','কক ককরেল cock kok cockerel','দেশি desi deshi','ফাওমি ফাউমি fayoumi faomi','হাঁস duck hash','কোয়েল quail koyel','বাচ্চা ডিওসি doc chick chicks baccha bacha bachcha','মুরগি murgi chicken hen','খাবার ফিড খাদ্য feed khabar','টিকা ভ্যাকসিন ভ্যাক্সিন vaccine tika','রোগ অসুখ অসুস্থ disease rog','ওষুধ ঔষধ মেডিসিন medicine osudh oshudh','ডিম egg eggs dim','পানি water pani','তাপ তাপমাত্রা temperature temp heat tap','ব্রুডিং ব্রুডার brooding brooder bruding','ওজন weight ojon','লাভ ক্ষতি লোকসান profit loss lav labh','বই পিডিএফ book books pdf boi','ভিডিও video videos','ডিলার dealer','পাইকার পাইকারি paikar','বিক্রি বিক্রয় বেচা sell sale bikri','কেনা কিনতে কিনব ক্রয় buy kinte kena','মৃত্যু মৃত্যুহার মারা মরা মরে মরছে death dead mara more','রানীক্ষেত নিউক্যাসল ranikhet newcastle','গামবোরো গাম্বোরো gumboro ibd','ককসিডিওসিস কক্সিডিওসিস আমাশয় coccidiosis amasha','করাইজা coryza','কলেরা cholera','পক্স বসন্ত pox','সিআরডি মাইকোপ্লাজমা crd mycoplasma','এফসিআর fcr','বাকি baki due','হিসাব hisab accounts','শেড ঘর shed','আলো light alo','লিটার তুষ litter','শীত শীতকাল শীতকালীন winter shit','গরম summer gorom','পাতলা ডায়রিয়া diarrhea patla','পায়খানা paykhana paikhana stool','জ্বর fever','শ্বাস নিঃশ্বাস breath shas','কাশি হাঁচি cough kashi','লাইভ live','চ্যাট chat','বার্তা মেসেজ message sms','লিডারবোর্ড leaderboard পয়েন্ট point','সেটিংস setting settings','প্রোফাইল profile','লগইন login','ফিডার পাত্র feeder','ভিটামিন vitamin','জায়গা space jayga','গাইড guide','টুলস টুল tools tool','ভেট ডাক্তার doctor vet daktar'].map(rgWords);
const FD_PRICE=new Set(rgWords('দর দাম রেট মূল্য রেটে দরে দামের রেটের price prices rate rates dor dam')),FD_SKIP=new Set(rgWords('কত কি কী কেন কিভাবে কীভাবে কেমনে করব করবো করা করে করতে করণীয় হলে হয় হবে হচ্ছে আজকের আজ আজকে এর জন্য থেকে কোন কোনটা কোথায় চাই লাগবে লাগে আমার আমি দেখাও দেখতে টা টি ও আর এই সব নাম তালিকা বাংলাদেশ er ki koto kivabe kibhabe ajker aj ajke amar kon the of in for how what today list bangladesh'));
// a word without its ending ("ফিডের" -> "ফিড"); only ever compared with whole words
const fdEnd=['রগুলো','গুলো','েরা','ের','কে','তে','টা','টি','য়','র','ে'].map(e=>rgn(e));
const fdSt=new Map(),fdStem=w=>{let v=fdSt.get(w);if(!v)fdSt.set(w,v=fdEnd.filter(e=>w.endsWith(e)&&w.length-e.length>1).map(e=>w.slice(0,-e.length)));return v};
const fdSame=q=>{const o=new Set(),st=fdStem(q);if(q.length>1)for(const g of FD_SYN)if(g.some(x=>x===q||st.includes(x)||(q.length>2&&(x.startsWith(q)||(x.length>3&&q.startsWith(x)&&q.length-x.length<=2)||rgNear(q,x)))))g.forEach(x=>o.add(x));o.delete(q);return [...o]};
const fdNorm=t=>' '+rgWords(bn(String(t||''))).join(' ')+' ';
const fdBn=o=>typeof o==='string'?(/[\u0980-\u09ff]/.test(o)?o.replace(/[*_~]/g,''):''):Array.isArray(o)?o.map(fdBn).join(' '):o&&typeof o==='object'?Object.values(o).map(fdBn).join(' '):'';
const fdE=(g,ic,t,s,words,f,x={})=>({g,ic,t,s,n:rgWords(bn(t)),h:rgWords(bn(words||'')),b:'',f,...x});
// put a text into a search box of another screen, as if it was typed there
const fdType=(id,v)=>{const i=$('#'+id);if(i){i.value=v;INPUT[id](i)}};
// open a long page at the part that was found
function fdAt(h){requestAnimationFrame(()=>{const e=[...document.querySelectorAll('#app main h2,#app main summary')].find(x=>x.textContent.trim()===h);if(!e)return;const d=e.closest('details');if(d)d.open=true;const top=($('.head')||{}).offsetHeight||60;scrollTo(0,Math.max(0,e.getBoundingClientRect().top+scrollY-top-14))})}
const fdPage=(ic,t,go,a,words,s='')=>[ic,t,go,a,words,s];
const FD_PAGES=[
 fdPage('drumstick','রেডি মুরগির দর','rates','ready','বাজার দর দাম রেট রেডি বড় মুরগি ব্রয়লার সোনালী কালার বার্ড price rate ready bazar'),
 fdPage('chick','বাচ্চার (DOC) দর','rates','doc','দাম রেট কোম্পানি ব্রয়লার সোনালী লেয়ার কক'),
 fdPage('feed','ফিডের দাম','feed',null,'খাবার বস্তা দর রেট স্টার্টার গ্রোয়ার'),
 fdPage('users','ইউজারদের দেওয়া সব দর','urates','ready','আজকের রেট'),
 fdPage('tag','রেট পাঠান','send','district','দর দিন জানান রেট দেওয়া rate send'),
 fdPage('clip','ব্যাচের হিসাব','batch',null,'আমার খামার খরচ মৃত্যু খাবার লেখা batch'),
 fdPage('chick','নতুন ব্যাচ যোগ করুন','new',null,'batch খামার শুরু'),
 fdPage('money','টাকার হিসাব','money','expense','খরচ বিক্রি বাকি শোধ আদায় taka'),
 fdPage('graph','রিপোর্ট','report',null,'ব্যাচ লাভ লোকসান report'),
 fdPage('graph','বিশ্লেষণ ও গ্রাফ','analysis',null,'ব্যাচ ওজন এফসিআর'),
 fdPage('tag','আজ বিক্রি করলে লাভ কত','sellnow',null,'ব্যাচ মুরগি বিক্রি'),
 fdPage('clip','বাকির খাতা','ledger',null,'পাওনা দেনা টাকা কে কত পাবে'),
 fdPage('syringe','টিকার রিমাইন্ডার','vaccine',null,'ব্যাচ তারিখ ভ্যাকসিন'),
 fdPage('alarm','রিমাইন্ডার','remind',null,'আজকের কাজ মনে করিয়ে দেওয়া অ্যালার্ম reminder alarm'),
 fdPage('steth','রোগ শনাক্তকরণ ও সমাধান','health',null,'অসুখ লক্ষণ চিকিৎসা ওষুধ ডাক্তার ছবি ভিডিও বিবরণ দিয়ে রোগ পরীক্ষা photo video'),
 fdPage('book','খামার পরিচালনা গাইড','guide',null,'পালন নিয়ম শেখা খামার guide'),
 fdPage('books','বই','books',null,'পড়ুন পিডিএফ গাইড'),
 fdPage('video','ভিডিও','vids',null,'ইউটিউব youtube'),
 fdPage('market','কেনা-বেচা','sell',null,'বিক্রি কেনা বিজ্ঞাপন মার্কেট বাজার market মুরগি ডিম'),
 fdPage('chick','বাচ্চা অর্ডার দিন','order',null,'বুকিং booking order কিনব নেব আমার অর্ডার ব্রয়লার সোনালী লেয়ার কালার ক্লাসিক হাইব্রিড'),
 fdPage('parcel','আমার অর্ডার','myord',null,'order অর্ডার ডেলিভারি ট্র্যাক কোথায় বাতিল'),
 fdPage('pill','মেডিসিন প্যাকেজ','medo',null,'ওষুধ ঔষধ ভিটামিন স্যালাইন ইলেকট্রোলাইট জীবাণুনাশক অর্ডার কিনব medicine package'),
 fdPage('chick','বাচ্চা বিক্রি','chicks',null,'বাচ্চার পোস্ট কেনা'),
 fdPage('phone','আমার আগ্রহ','ints',null,'কেনা পাইকার নম্বর আগ্রহী interested'),
 fdPage('cart','আমার বিজ্ঞাপন','myads',null,'পোস্ট বিক্রি'),
 fdPage('chat','কে কে অ্যাক্টিভ আছেন','people',null,'অনলাইন লাইভ চ্যাট active online'),
 fdPage('users','ফসল নেক্সা নেটওয়ার্ক','netw',null,'সবাই সদস্য খামারি ডিলার পাইকার ডাক্তার চিকিৎসক কোম্পানি network'),
 fdPage('handshake','ডিলার ও পাইকারের তালিকা','dir',null,'ব্যবসায়ী নম্বর যোগাযোগ'),
 fdPage('users','খামারি পোস্ট','comm',null,'আড্ডা পোস্ট আলোচনা প্রশ্ন কমিউনিটি community group'),
 fdPage('pt_paikar','ডিলার ও পাইকার পোস্ট','tpost',null,'ব্যবসায়ী পোস্ট কিনব বেচব dealer paikar post'),
 fdPage('chat','লাইভ চ্যাট','rchat',null,'কথা বলুন প্রশ্ন'),
 fdPage('chat','চ্যাটের মেসেজে খুঁজুন','csearch',null,'পুরোনো মেসেজ লাইভ চ্যাট search'),
 fdPage('mail','আমার বার্তা','inbox',null,'ব্যক্তিগত ইনবক্স inbox'),
 fdPage('trophy','লিডারবোর্ড','board',null,'সেরা রেটদাতা পয়েন্ট'),
 fdPage('phone','যোগাযোগ','contact',null,'ফোন নম্বর হোয়াটসঅ্যাপ whatsapp ফেসবুক facebook ইউটিউব youtube টেলিগ্রাম মতামত অভিযোগ সাহায্য help contact'),
 fdPage('cog','সেটিংস','backup',null,'নোটিফিকেশন notification ব্যাকআপ backup বড় লেখা')];
const fdBird=k=>BIRD_KW[k]||GB_LAB[k]||'';
// the bird of the farmer's own batch, else the one last read in the guide: used when no bird is typed
const fdMyBird=()=>{const b=batch();return b&&GB_LAB[VAC_TYPE[b.bird]]&&b.bird!=='কক'?VAC_TYPE[b.bird]:gbK};
const fdSetBird=k=>{gbK=k;try{localStorage.setItem('fn_guide_bird',k)}catch(e){}};
// ---- what is built into the app: made once
function fdStatic(){const o=[];
 for(const [ic,t,g,a,w,s] of FD_PAGES)if(g!=='medo'||medAny())o.push(fdE('page',ic,t,s,w,()=>go(g,a)));
 o.push(fdE('page','user','আমার প্রোফাইল','','অ্যাকাউন্ট নাম মোবাইল নম্বর লগইন লগআউট',()=>A.pfOpen()));
 o.push(fdE('page','tool','খামার টুলস','','ক্যালকুলেটর হিসাব calculator',()=>A.openTools()));
 o.push(fdE('page','market','বিক্রির বিজ্ঞাপন দিন','','মুরগি ডিম বেচতে চাই পোস্ট',()=>{sell.tab='sell';go('sell');A.newAd({dataset:{id:'sell'}})}));
 o.push(fdE('page','cart','কিনতে চাই পোস্ট দিন','','মুরগি ডিম বাচ্চা কিনব',()=>{sell.tab='buy';go('sell')}));
 for(const p of PRODUCTS)if(p[0]!=='doc'&&p[0]!=='other')o.push(fdE('page',p[2],p[3]+': কেনা-বেচা','','বিক্রি কেনা বিজ্ঞাপন',()=>{sell.tab='sell';sell.filter=p[0];sell.district='';sell.q='';go('sell')},{w:-.6}));
 for(const [id,t,s] of FD_TOOLS)o.push(fdE('tool',(GB_TOOL[id]||['tool'])[0],t,'','টুলস',()=>{nmMark('tools');location.href='/app/tools.html?b='+fdMyBird()+'#'+id},{b:fdNorm(s)}));
 for(const x of medM())if(x.p)o.push(fdE('page','pill',medName(x),`মেডিসিন · ৳${fmt(x.p)}`,[x.co,x.w,(MEDK.find(k=>k[0]===x.k)||[])[1],'ওষুধ মেডিসিন'].join(' '),()=>go('mdet',x.id)));
 for(const d of DIS.DISEASES)o.push(fdE('dis','steth',d.name,d.alt,d.alt+' রোগ',()=>go('one','r:'+d.id),{b:fdNorm([...Object.keys(d.sx).map(k=>DIS.SYMPTOM_LABEL[k]),d.what,d.types.map(k=>GB_LAB[k]||'').join(' '),(d.meds||[]).join(' ')].join(' '))}));
 for(const g of DIS.SYMPTOM_GROUPS)for(const [k,l] of g.items)o.push(fdE('dis','steth',l,'লক্ষণ মিলিয়ে দেখুন','লক্ষণ',()=>{health.sel=new Set([k]);health.ai=null;hqReset();health.aiSel=[];health.shown=false;health.open='';go('health')},{w:-.25}));
 for(const k of Object.keys(GB_LAB))for(const c of gbChapters(k)){const kw={line:'প্রতিদিন রুটিন বয়স দিন সপ্তাহ',feed:'দিনে কত খাবার বস্তা',weight:'বয়স অনুযায়ী গড় ওজন',brood:'তাপমাত্রা আলো আর্দ্রতা',vac:'টিকার তালিকা সূচি '+FARM.VACCINES[k].map(v=>v.name).join(' ')}[c[0]]||'';
  o.push(fdE('guide',c[1],`${GB_LAB[k]}: ${c[2].startsWith(GB_N(k))?'পরিচিতি':c[2]}`,'',fdBird(k)+' গাইড '+kw,()=>{fdSetBird(k);go('topic',c[0])},{k,w:.2}));
  for(const [h,ps] of c[3])o.push(fdE('guide',c[1],h,`${GB_LAB[k]} › ${c[2]}`,fdBird(k),()=>{fdSetBird(k);go('topic',c[0]);fdAt(h)},{k,b:fdNorm(fdBn(ps)+' '+c[2])}))}
 for(const k of Object.keys(BKS)){const b=BKS[k],rd=()=>A.readBook({dataset:{k,id:(((NET.books.data||[]).find(x=>bkKey(x.title)===k))||{}).id||''}});
  o.push(fdE('book','books',b.t,'',`বই ${b.tag||''}`,rd,{b:fdNorm(b.sub),w:.2}));
  if(b.ch)b.ch.forEach((c,i)=>o.push(fdE('book','books',c[1],b.t,'',()=>{countOwn(b.soc);go('readc',k+'-'+i)},{b:fdNorm(fdBn(c[2])+' '+b.t)})));
  else b.secs.forEach(([h,ps])=>o.push(fdE('book','books',h,b.t,'',()=>{rd();fdAt(h)},{b:fdNorm(fdBn(ps)+' '+b.t)})))}
 return o}
// ---- what changes: prices, batches, ads, people, posts, videos
function fdLive(){const o=[],s=NET.site.data,add=(...a)=>o.push(fdE(...a)),span=v=>{const lo=Math.min(...v),hi=Math.max(...v);return '৳'+fmt(lo)+(hi>lo?'–'+fmt(hi):'')},nd=d=>d===dhakaDay()?'আজকের':d?longDay(d).replace(/ \S+$/,'')+' তারিখের':'';
 // the admin's chick price box
 const c=NET.chick.data,cn={broiler:'ব্রয়লার',color:'কালার বার্ড',sonali:'সোনালী',layer:'লেয়ার',cock:'কক'};
 if(c&&c.d&&!docOff()&&Date.parse(dhakaDay())-Date.parse(c.d)<3*864e5)for(const k in c.r)add('price',{color:'chick_color',cock:'chick_cock'}[k]||'chick_'+k,cn[k]+' বাচ্চা',nd(c.d)+' গড় দর',fdBird(k)+' '+BIRD_KW.doc,()=>go('rates','doc'),{r:'৳'+fmt(c.r[k]),u:'/পিস',w:.6});
 // the companies' chick prices, for the whole country or a zone that was typed
 if(s&&!docOff()){const raw=SITE.applyUserDocRates(s.docRates,liveNow()?.doc,s.updatedAt),by={};
  for(const x of raw){const b=SITE.bnRate(x),g=dsGroup(x),v=pos(SITE.rateForRegion(x,'all'));if(!v)continue;(by[g]=by[g]||[]).push(v);
   add('price','chick',b.company,`${b.breed} বাচ্চা · ${nd(s.reportDate)}`,[x.companyEn,b.breed,x.breed,DS_GROUPS.find(y=>y[0]===g)[2],BIRD_KW.doc,'কোম্পানি'].join(' '),z=>{docZone=z?z.id:'';go('rates','doc');fdType('dsq',b.company)},{r:'৳'+fmt(v),u:'/পিস',z:z=>pos(SITE.rateForRegion(x,z.id))})}
  for(const [g,n,w] of DS_GROUPS)if(by[g])add('price','chick',n+' বাচ্চা, সব কোম্পানি',`${bn(by[g].length)}টি দর · ${nd(s.reportDate)}`,w+' '+BIRD_KW.doc,()=>{DS.next=g==='cockerel'?'':g;docZone='';go('rates','doc')},{r:span(by[g]),u:'/পিস',w:.4})}
 // ready birds and eggs: today's only, never an old price
 const q=NET.quick.data;if(q&&q.d===dhakaDay())for(const k in q.r)add('price',isEgg(k)?'egg':{sonali:'sonali',colorBird:'colorbird'}[k]||'broiler',FIELD[k]+(isEgg(k)?'':' (রেডি)'),'আজকের গড় দর',`${isEgg(k)?'':'রেডি বড় মুরগি ready '+fdBird(k==='colorBird'?'color':k)}`,()=>go('rates','ready'),{r:'৳'+fmt(q.r[k]),u:isEgg(k)?'/পিস':'/কেজি',w:.7});
 const rs=[...Object.entries(todaysReports()).flatMap(([d,a])=>a.map(r=>[d,r.f])),...(NET.ufeed.data||[]).filter(e=>e.kind==='ready'&&dhakaDay(e.t)===dhakaDay()).map(e=>[e.label,e.values])],m={};
 for(const [d,f] of rs)for(const k in f||{}){const v=pos(f[k]);if(!v||!FIELD[k])continue;for(const w of ['',d])(m[k+'|'+w]=m[k+'|'+w]||[]).push(v)}
 for(const x in m){const [k,d]=x.split('|'),e=isEgg(k),n=FIELD[k];add('price',e?'egg':/^sonali/.test(k)?'sonali':k==='colorBird'?'colorbird':'broiler',d?`${d}: ${n}`:n+(e?'':' (রেডি)'),`আজ ${bn(m[x].length)} জনের দেওয়া`,`${e?'':'রেডি বড় মুরগি ready '+BIRD_KW[/^broiler/.test(k)?'broiler':/^sonali/.test(k)?'sonali':'color']} ${d?rgDist(d).join(' '):''}`,()=>{if(e)return go('urates','ready');go('rates','ready');fdType('rgq',d||rgBird(k)[0])},{r:span(m[x]),u:e?'/পিস':'/কেজি',w:d?.1:.5})}
 for(const f of NET.feed.data?.list||[])add('price','feed',f.product,[f.company,f.type,f.weight].filter(Boolean).join(' · '),f.company+' '+f.type+' ফিড',()=>{feedFilter.q=f.product;feedFilter.company=feedFilter.type='';go('feed')},{r:'৳'+fmt(f.price),u:'/বস্তা'});
 // the farmer's own accounts
 for(const b of db.batches){const st=stats(b);add('mine','clip',b.name,`${b.bird} · ${bn(st.age)} দিন · জীবিত ${bn(st.live)}`,b.bird+' ব্যাচ',()=>{db.cur=b.id;save();go('batch')})}
 for(const side of ['pay','get']){const by=new Map();for(const b of db.batches)for(const p of parties(b,side))if(p.due>0&&p.name)by.set(p.name,(by.get(p.name)||0)+p.due);for(const [n,d] of by)add('mine','money',n,side==='pay'?'বাকি, আপনি দেবেন':'বাকি, আপনি পাবেন','বাকি',()=>go('ledger',side),{r:'৳'+fmt(d)})}
 for(const r of db.reminders.filter(r=>!r.done))add('mine','alarm',r.title,dt(r.date)+(r.batch?' · '+r.batch:''),'রিমাইন্ডার',()=>go('remind'),{w:-.3});
 // videos, books that are a PDF
 for(const v of vdAll())add('vid','video',v.t,VDN[v.c],'ভিডিও',()=>A.vdOpen({dataset:{id:v.i}}),{b:fdNorm(VDN[v.c]),v:v.i});
 for(const b of pbAll())add('book','books',b.title,b.author,'বই পেইড',()=>go('pbook',b.id),{b:fdNorm(b.desc)});
 for(const b of NET.books.data||[])if(!bkKey(b.title))add('book','books',b.title,b.author,'বই',()=>go('books'),{b:fdNorm(b.desc)});
 // ads, "কিনতে চাই", people, posts
 for(const it of [...NET.market.data||[],...NET.wanted.data||[]].filter(x=>!reported().includes(x.id))){const ch=it.product==='doc'&&it.kind!=='buy',n=ch?chName(it):prodName(it);
  add('ad',ch?'chick':prodOf(it)[2],n,[it.kind==='buy'?'কিনতে চাই':'বিক্রি হবে',it.district,it.sellerName].filter(Boolean).join(' · '),`${prodOf(it)[3]} ${it.cc} ${it.sellerName} ${it.location} ${rgDist(it.district).join(' ')} ${it.kind==='buy'?'কিনতে চাই':'বিক্রি বিজ্ঞাপন'}`,()=>go('one','a:'+it.id),{b:fdNorm(it.details),r:!it.ez&&pos(it.price)?'৳'+fmt(it.price):''})}
 for(const w of NET.fwt.data||[])add('ad',prodOf(w)[2],prodName(w),['কিনতে চাই',w.d,w.n].filter(Boolean).join(' · '),`${w.n} ${rgDist(w.d).join(' ')} কিনতে চাই`,()=>{sell.tab='buy';sell.filter='all';sell.district='';sell.q='';go('sell');fdWait('wt-'+w.id)},{b:fdNorm(w.x)});
 for(const x of NET.fdir.data||[])add('dir','handshake',x.n,[DIR_TYPE[x.t].split(' /')[0],x.co,x.d].filter(Boolean).join(' · '),`${DIR_TYPE[x.t]} ${x.co} ${rgDist(x.d).join(' ')}`,()=>go('one','d:'+x.id));
 for(const [l,g,ic,v] of [[NET.fcm.data,'talk','users','comm'],[NET.ftp.data,'trade','pt_paikar','tpost']])for(const p of l||[])add(g,ic,p.x.replace(/\s+/g,' ').slice(0,70)||'পোস্ট',[p.n,p.d].filter(Boolean).join(' · '),'',()=>{CM.was=v==='tpost'?'t':'p';CM.flt='all';go(v);fdWait('cm-'+p.id,()=>{if(CM.open!==p.id)A.cmGoto({dataset:{id:p.id}})})},{n:rgWords(p.n+' '+rgDist(p.d).join(' ')),b:fdNorm(p.x)});
 return o}
// a post on a screen that is still loading: go to it when it is there
function fdWait(id,then,n=0){const v=view;setTimeout(()=>{if(view!==v||n>30)return;const e=document.getElementById(id);if(!e)return fdWait(id,then,n+1);if(then)then();const y=document.getElementById(id);if(y)scrollTo(0,Math.max(0,y.getBoundingClientRect().top+scrollY-(($('.head')||{}).offsetHeight||60)-12))},n?250:60)}
// how well one typed word fits an entry: 0 = not at all
function fdFit(e,w){let m=0;for(const [l,a] of [[e.n,0],[e.h,.4]])for(const x of l){const v=x===w.q||w.t.includes(x)||fdStem(x).includes(w.q)?3:x.startsWith(w.q)?2.3:rgHit(w.q,x)?1.9:0;if(v&&v-a>m)m=v-a}if(m)return m;
 for(const y of w.s){if(e.n.includes(y))return 1.9;if(e.h.includes(y))m=1.7}if(m)return m;
 if(w.q.length>2&&e.b){if(e.b.includes(' '+w.q))return .7;if(w.s.some(y=>y.length>2&&e.b.includes(' '+y)))return .45}return 0}
// "২১ দিনের ওজন": the figures of that age from the guide's own tables
function fdAge(k,d){const c=FARM.BIRD_TYPES[k];if(!(d>=1&&d<=GP[k].end))return null;const t=d<=35?gpRow(k,d).tempC:null;
 return fdE('now','scale',`${GB_LAB[k]}, ${bn(d)} দিন বয়সে`,`গড় ওজন ${gbKg(FARM.idealAt(k,d).w)} · দিনে খাবার ${gpR(gpFeed(k,d))} গ্রাম${t?` · তাপ ${bn(t[0])}–${bn(t[1])}°`:''}`,'',()=>{fdSetBird(k);go('topic','line');const w=Math.ceil(d/7);requestAnimationFrame(()=>{const s=[...document.querySelectorAll('#app main summary')].find(x=>x.textContent.startsWith(`সপ্তাহ ${bn(w)} `));if(s)fdAt(s.textContent.trim())})})}
function fdRun(text){if(!FD.st)FD.st=fdStatic();if(!FD.dy)FD.dy=fdLive();
 let raw=rgWords(bn(en(text))),age=null;const am=/([০-৯]+)\s*(দিন|সপ্তাহ|din|day|week|soptaho)/.exec(bn(en(text)).toLowerCase());
 if(am){const n=Number(en(am[1]));age=/^(সপ্তাহ|week|sop)/.test(am[2])?n*7:n;const num=rgWords(am[1])[0];raw=raw.filter(w=>w!==num&&!w.startsWith(num)&&!/^(দিন|সপ্তাহ|সপ্তাহ|din|day|week|soptaho|বয়স|বয়স)/.test(w)&&!rgWords('দিন সপ্তাহ বয়স').some(x=>w.startsWith(x)))}
 const price=raw.some(w=>FD_PRICE.has(w));let ws=raw.filter(w=>!FD_PRICE.has(w)&&!FD_SKIP.has(w));const plain=rgWords('মুরগি মুরগির murgi murgir');if(ws.some(w=>!plain.includes(w)))ws=ws.filter(w=>!plain.includes(w));
 const all=price&&!ws.length;if(!ws.length&&!age)ws=raw.filter(w=>!FD_SKIP.has(w));if(!ws.length&&!age)ws=raw;
 const q=ws.map(w=>({q:w,t:fdStem(w),s:fdSame(w)})),bird=Object.keys(GB_LAB).find(k=>q.some(w=>rgWords(fdBird(k)).filter(x=>!['bird','মুরগি'].includes(x)).some(x=>x===w.q||w.t.includes(x)||w.s.includes(x)))),k0=bird||fdMyBird();
 // a trade zone typed with a chick question: the companies' prices of that zone
 const zi=q.findIndex(w=>w.q.length>2&&ZONES.some(z=>rgDist(z.bn).some(x=>rgHit(w.q,x)))),zone=zi>=0?ZONES.find(z=>rgDist(z.bn).some(x=>rgHit(q[zi].q,x))):null,out=[];
 for(const e of [...FD.st,...FD.dy]){if(e.k&&e.k!==k0)continue;let sum=0,hit=0,z=null;
  for(let i=0;i<q.length;i++){const f=fdFit(e,q[i]);if(f){sum+=f;hit++}else if(i===zi&&e.z&&q.length>1){z=zone;sum+=1.5;hit++}}
  if(all&&e.g==='price'&&(e.w||0)>=.4){hit=q.length;sum=hit}if(!hit||(q.length&&!sum))continue;let r=e.r,sm=e.s;if(z){const v=e.z(z);if(!v)continue;r='৳'+fmt(v);sm=`${z.bn} · ${e.s}`}
  out.push({...e,r,s:sm,all:hit===q.length,hit,z:z,p:sum/q.length+FD_W[e.g]+(e.w||0)+(price&&e.g==='price'?3:0)})}
 let l=out.filter(e=>e.all);if(!l.length&&q.length>1){const mx=Math.max(0,...out.map(e=>e.hit));l=mx>=q.length/2?out.filter(e=>e.hit===mx):[]}
 const a=age?fdAge(k0,age):null;if(a)l.unshift({...a,p:99});
 return l.sort((x,y)=>y.p-x.p)}
const FD_TRY=['ব্রয়লার বাচ্চার দর','রেডি সোনালীর দর','রানীক্ষেত','২১ দিনের ওজন','ব্রুডিং তাপমাত্রা','টিকার তালিকা','ফিডের দাম','পাতলা পায়খানা','ডিলার','শীতের যত্ন'];
const fdOld=()=>{const l=store('fn_find_recent',[]);return Array.isArray(l)?l.filter(x=>typeof x==='string').slice(0,6):[]};
const fdChips=l=>`<div class="fdchips">${l.map(x=>`<button data-act="fdTry" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
const fdRow=(e,i)=>`<button class="fdrow" data-act="fdGo" data-i="${i}">${e.v?`<span class="vdth fdvt"><img src="https://i.ytimg.com/vi/${e.v}/mqdefault.jpg" alt="" loading="lazy" onerror="this.remove()"></span>`:img(IMG[e.ic]?e.ic:'tag')}<span><b>${esc(e.t)}</b>${e.s?`<small>${esc(e.s)}</small>`:''}</span>${e.r?`<strong>${e.r}${e.u?`<em>${e.u}</em>`:''}</strong>`:'<i class="chev">›</i>'}</button>`;
function fdHtml(){FD.res=[];const q=FD.q.trim();
 if(!q){const o=fdOld();return (o.length?`<div class="fdh"><b>আগে খুঁজেছেন</b><button data-act="fdWipe">মুছুন</button></div>${fdChips(o)}`:'')+`<div class="fdh"><b>এগুলো খুঁজে দেখুন</b></div>${fdChips(FD_TRY)}`}
 const l=fdRun(q),by=new Map();for(const e of l)(by.get(e.g)||by.set(e.g,[]).get(e.g)).push(e);
 if(!l.length)return NET.site.state==='loading'&&!NET.site.data?status('site','ফলাফল'):`<div class="card rgnone"><p>“${esc(q)}” নিয়ে কিছু পাওয়া যায়নি।</p><button class="btn gold" data-go="comm">খামারি পোস্টে জিজ্ঞেস করুন</button></div>${fdChips(FD_TRY)}`;
 return [...by].map(([g,a],n)=>{const max=FD.open[g]?60:n<2?5:3;return `<section class="card fdgrp"><h2>${FD_G[g]}</h2>${a.slice(0,max).map(e=>fdRow(e,FD.res.push(e)-1)).join('')}${a.length>max&&!FD.open[g]?`<button class="dsmore" data-act="fdMore" data-g="${g}">আরও ${bn(Math.min(a.length,60)-max)}টি দেখুন ›</button>`:''}</section>`}).join('')}
const fdPaint=()=>fill('#fdres',fdHtml());
const FD_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.800-3.800"/></svg>';
const fdBar=()=>`<button class="fdbar" data-act="fdOpen">${FD_ICON}<span>দর, রোগ, টিকা, বই, ডিলার… যা খুশি খুঁজুন</span></button>`;
V.find=()=>`<header class="head fdhead"><button class="back" data-act="goBack" aria-label="পেছনে যান">${svg('back')}</button><div>${srchBox('fdq',FD.q,'কী খুঁজছেন লিখুন')}</div></header><main><div id="fdres" class="stack"></div></main>`;
let fdT=0;
PART.find=()=>{FD.dy=null;clearTimeout(fdT);if(!$('#fdres').childElementCount)return fdPaint();if(FD.q.trim())fdT=setTimeout(()=>{if(view==='find')fdPaint()},250)};
LOAD.find=()=>{const y=navSkip?FD.y:0;for(const k of ['chick','site','live','reports','quick','ufeed','feed','books','vids','market','wanted'])need(k,{quiet:true});for(const k of ['fdir','fcm','ftp','fwt'])if(!NET[k].data||Date.now()-NET[k].at>6e5)need(k,{quiet:true});if(y)scrollTo(0,y);else setTimeout(()=>{if(!FD.st)FD.st=fdStatic()},500)};
INPUT.fdq=el=>{FD.q=el.value.slice(0,40);FD.open={};const x=$('#fdqx');if(x)x.hidden=!FD.q;clearTimeout(fdT);fdT=setTimeout(()=>{if(view==='find'){fdPaint();scrollTo(0,0)}},FD.q?110:0)};
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='fdq')e.target.blur()});
Object.assign(A,{
 fdOpen(){FD.q='';FD.open={};FD.y=0;go('find');const i=$('#fdq');if(i)i.focus()},
 fdTry(e){const i=$('#fdq');FD.q=e.dataset.q;FD.open={};if(i){i.value=FD.q;i.blur()}const x=$('#fdqx');if(x)x.hidden=false;fdPaint();scrollTo(0,0)},
 fdMore(e){FD.open[e.dataset.g]=1;fdPaint()},
 fdWipe(){keep('fn_find_recent',[]);fdPaint()},
 fdGo(e){const x=FD.res[Number(e.dataset.i)];if(!x)return;FD.y=scrollY;const q=FD.q.trim();if(q.length>1)keep('fn_find_recent',[q,...fdOld().filter(y=>y!==q)].slice(0,6));return x.f(x.z)}
});
// ---- one found thing on a screen of its own: r: a disease, a: an ad, d: a dealer / paikar
const fdOne=()=>{const [t,...r]=String(arg||'').split(':'),id=r.join(':');return [t,t==='r'?DIS.DISEASES.find(x=>x.id===id):t==='a'?[...NET.market.data||[],...NET.wanted.data||[]].find(x=>x.id===id):(NET.fdir.data||[]).find(x=>x.id===id)]};
V.one=()=>{const [t,x]=fdOne();return head(t==='r'?(x?x.name:'রোগ'):t==='a'?'বিজ্ঞাপন':'ডিলার ও পাইকার',t==='r'?'steth':t==='a'?'market':'handshake','find')+'<main><div id="fdone" class="stack"></div></main>'};
PART.one=()=>{const [t,x]=fdOne(),ch=t==='a'&&x&&x.product==='doc'&&x.kind!=='buy';if(!x)return fill('#fdone',empty('inbox','এটি আর নেই'));
 if(t==='d'&&!DIR.items.some(y=>y.id===x.id))DIR.items=[...DIR.items,x]; // "মেসেজ" looks there
 fill('#fdone',t==='r'?`<div class="card"><small>${x.alt}</small>${x.danger?' <em class="newb">দ্রুত ছড়ায়</em>':''}<p><b>লক্ষণ:</b> ${Object.keys(x.sx).map(k=>DIS.SYMPTOM_LABEL[k]).join(', ')}</p>${disBody(x)}</div><button class="btn" data-go="health">লক্ষণ মিলিয়ে দেখুন</button><div class="card warn dis-note">${DIS.DISCLAIMER}</div>`
  :t==='d'?dirCard(x)+listrow('dir','handshake','সব ডিলার ও পাইকার দেখুন'):(ch?chCard(x):adPost(x))+(ch?listrow('chicks','chick','সব বাচ্চার পোস্ট দেখুন'):listrow('sell','market','সব বিজ্ঞাপন দেখুন')));
 if(t==='a')pcLoad()};
PARENT.find='home';PARENT.one='home';
