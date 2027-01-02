// Live chat: what counts as a question, and today's price under a price question (owner, 1 Jan 2027). Everything happens on the phone.
// Nothing is shown by itself under a question any more, neither the price card nor the "অ্যাপেই দেখুন" links (owner, 2 Jan 2027: "very irritating"); true brings both back.
const SHOW_CHAT_AUTO=false;
const CA_W=s=>new Set(rgWords(s));
const CA_KOTO=/^(কত|কতো|কতটা|কতটুকু|কতটুক|কতদিন|কতগুলা|কতগুলো|কতক্ষন|koto|kto|koto)$/,CA_KI=/^(কি|কিরকম|কেমন|ki|kemon)$/;
const CA_HOW=CA_W('কিভাবে কীভাবে কিবাবে কেমনে কেমতে কোথায় কোতায় কোথা কেন kivabe kibhabe kothay keno');
const CA_DO=/^(কর(ব|বো|নিয়|তে|া|বেন)|খাওয়া(ব|বো|তে|নো)|দি(ব|বো|তে)|দেব|দেবো|ওসুধ|ঔসধ|রোগ|সমস্যা|কারন|লাগবে|korbo|korb|khawabo|dibo)/;
const CA_PRICE=CA_W('দর দরে দরটা দরের দাম দামে দামটা দামের রেট রেটে রেটটা রেটের মূল্য বাজার বাজারদর বাজারের rate rates price dam dor');
const CA_END=CA_W('ভাই ভাইয়া ভাইরা আপু স্যার সবাই প্লিজ জানান জানাবেন বলেন বলুন বলবেন দেন দিন দিবেন চাই দরকার আজ আজকে আজকের আজকার bhai vai please plz bolen janaben');
const caWords=s=>rgWords(s);
// one sentence without "?" is a question only when it clearly asks something ("দাম কত", "কী করব", "কিভাবে"), not when a word like "কি" merely occurs
function caAsks(s){const w=caWords(s);if(!w.length||w.length>40)return false;const num=/[0-9০-৯]/.test(s),price=w.some(x=>CA_PRICE.has(x));
 if(/(^|\s)(কত|কতো)\s+(যে|না|কষ্ট|মানুষ|লোক)(\s|$)/.test(s)||/জানি\s*না/.test(s))return false;
 const k=w.findIndex(x=>CA_KOTO.test(x));
 if(k>=0&&(price||w.length-k<=4||/^(টাকা|কেজি|দিন|পিস|গ্রাম|ডিগ্রি|taka|kg)/.test(w[k+1]||'')))return true;
 if(w.some((x,i)=>CA_HOW.has(x)&&w.length>1&&!/^(জানি|যেন)$/.test(w[i+1]||'')))return true;
 const i=w.findIndex(x=>CA_KI.test(x));
 if(i>=0&&(price||CA_DO.test(w[i+1]||'')))return true;
 if(/(জানতে|শুনতে)\s*চাই|(বলতে|জানাতে|দিতে)\s*(পারবেন|পারেন)(\s+কি)?\s*$/.test(s))return true;
 // "আজকের সোনালি মুরগির রেট": a bird and a price word at the end, no number
 const e=[...w];while(e.length&&CA_END.has(e[e.length-1]))e.pop();
 return price&&!num&&w.length<=8&&CA_PRICE.has(e[e.length-1])&&!!caBird(w)}
// words of a bird in any usual spelling; the longest forms allow endings ("সোনালীর", "কালারের")
const CA_B={broiler:caWords('ব্রয়লার বয়লার ব্রইলার বইলার ব্রয়লার broiler boiler'),sonali:caWords('সোনালী শোনালি সোনালিকা sonali shonali হাইব্রিড ক্লাসিক'),color:caWords('কালার কালাব color colour kalar'),layer:caWords('লেয়ার লিয়ার layer leyar'),cock:caWords('কক ককের ককরেল cock kok')};
const CA_DOC=caWords('বাচ্চা বাচ্ছা ডিওসি doc chick chicks bacca baccha'),CA_EGG=caWords('ডিম ডিমের ডিমগুলা egg eggs dim'),CA_HEN=caWords('মুরগি মুরগির মুরগী রেডি murgi ready');
// other goods and other questions (feed, medicine, cost, tomorrow's market): today's bird price would be a wrong answer
const CA_NOT=caWords('ফিড ফিডের খাদ্য খাবার বস্তা বস্তার ওষুধ ঔষধ মেডিসিন ভ্যাকসিন ভ্যাক্সিন টিকা খরচ লাভ লস লোকসান মেশিন খাঁচা লিটার তুষ ব্রুডার ডিলার হাঁস হাঁসের কোয়েল দেশি দেশী ফাওমি টার্কি কবুতর গরু ছাগল মাছ ধান ভুট্টা গতকাল গতকালের কালকে কালকের আগামীকাল আগামী সামনে পরশু বাড়বে কমবে বাড়তে কমতে বাড়ছে কমছে যাবে হবে হতে feed kalke khoroch');
const caHas=(w,l)=>w.some(x=>l.some(y=>x===y||(y.length>=4&&x.startsWith(y)&&x.length-y.length<=3)||(y.length>=5&&rgNear(x,y))));
function caBird(w){return Object.keys(CA_B).find(k=>caHas(w,CA_B[k]))||(caHas(w,CA_DOC)||caHas(w,CA_EGG)||caHas(w,CA_HEN)?'all':'')}
// what a message wants to know: {kind:'ready'|'chick'|'egg', bird, d: district}, or null when it is not about today's price of a bird
function caRate(m){if(!m.q||m.re||m.rc)return null;const w=caWords(m.text);
 if(w.length>30||w.some(x=>CA_NOT.includes(x)))return null;
 const koto=w.some(x=>CA_KOTO.test(x)),price=w.some(x=>CA_PRICE.has(x))||(koto&&w.some(x=>/^(টাকা|টাকায়|টেকা|চলে|চলছে|চলতেছে|যাচ্ছে|করে|taka|cholche)$/.test(x.replace(/[\u09bc]/g,''))));
 // "সোনালী কত?": nothing but the bird, "কত" and small words
 const bare=koto&&w.length<=6&&w.every(x=>CA_KOTO.test(x)||CA_END.has(x)||caBird([x]))&&!!caBird(w);
 if(!price&&!bare)return null;
 const bird=caBird(w);if(!bird&&w.length>6)return null;
 const t=DISTRICTS.find(d=>{const h=rgWords(d)[0];return w.some(x=>x===h||(h.length>=4&&x.startsWith(h)&&x.length-h.length<=2)||rgNear(x,h))});
 return {kind:caHas(w,CA_DOC)?'chick':caHas(w,CA_EGG)?'egg':'ready',bird:bird==='all'?'':bird,d:t||(DISTRICTS.includes(m.dt)?m.dt:''),age:chatDayKey(m.t)===chatDayKey(Date.now())?0:1}}
const CA_Q={broiler:'broiler',sonali:'sonali',color:'colorBird'},CA_H={broiler:['broilerL','broilerS'],sonali:['hybrid','classic','original'],color:['color'],cock:['brown'],layer:['layerR','layerW']},CA_NM={broiler:'ব্রয়লার',sonali:'সোনালী',color:'কালার বার্ড',layer:'লেয়ার',cock:'কক'};
const caNeeds=a=>a.kind==='chick'?['chick']:['quick','reports'];
// rows of TODAY's prices only, [[label, price, unit, people]]; never an older one
function caRows(a){const now=dhakaDay(),o=[];
 if(a.kind==='chick'){const c=NET.chick.data;if(c&&!docOff()&&c.d===now)for(const k of CK)if((!a.bird||a.bird===k[0])&&c.r[k[0]])o.push([k[1],c.r[k[0]],'পিস']);return o}
 const q=NET.quick.data,egg=a.kind==='egg',fs=egg?['eggBrown','eggWhite']:a.bird?[CA_Q[a.bird]].filter(Boolean):['broiler','sonali','colorBird'],u=egg?'পিস':'কেজি',adm=new Set();
 if(q&&q.d===now)for(const k of fs)if(q.r[k]){o.push([FIELD[k]+'|সারা দেশ',q.r[k],u]);adm.add(k)}
 if(!egg&&!adm.size){const h=((q||{}).h||{})[now]||{},ks=a.bird?CA_H[a.bird]:['broilerL','hybrid','color'];for(const k of ks)if(h[k]){o.push([(RGB.find(b=>b[0]===k)||['',''])[1]+'|সারা দেশ',h[k],u]);adm.add(k)}}
 const rep=todaysReports(),ds=a.d?summary(rep[a.d]):{},al=adm.size?{}:summary(Object.values(rep).flat());
 for(const k of fs){if(ds[k])o.push([FIELD[k]+'|'+a.d,ds[k].v,u,ds[k].n]);if(al[k]&&al[k].n>=3)o.push([FIELD[k]+'|সারা দেশ',al[k].v,u,al[k].n])}
 return o}
function caCard(m){if(!SHOW_CHAT_AUTO)return '';const a=caRate(m);if(!a||a.age||m.pending)return '';const r=caRows(a),off=a.kind==='chick'&&docOff();
 if(!r.length&&!off)return ''; // no price of today: nothing at all (owner, 2 Jan 2027: the "not yet" box was irritating)
 const t=a.kind==='chick'?(a.bird?CA_NM[a.bird]+' ':'')+'বাচ্চা':a.kind==='egg'?'ডিম':a.bird?CA_NM[a.bird]+' (রেডি)':'রেডি মুরগি';
 return `<div class="caBox"><div class="caHd">আজকের দর · ${t}</div>${r.length?r.map(x=>`<div class="caRw"><span>${esc(x[0].split('|')[0])}${x[0].includes('|')?`<small>${esc(x[0].split('|')[1])}${x[3]?' · '+bn(x[3])+' জনের দেওয়া':''}</small>`:''}</span><b>৳${fmt(Math.round(x[1]*100)/100)}<small>/${x[2]}</small></b></div>`).join(''):'<div class="caNo">আজ বাচ্চার দর নেই</div>'}${r.length&&a.kind!=='egg'?`<button class="caGo" data-act="caGo" data-id="${a.kind==='chick'?'doc':'ready'}">সব দর দেখুন ›</button>`:''}</div>`}
A.caGo=e=>go('rates',e.dataset.id);
// a price question is settled when today's price stands under it; one of an earlier day needs no answer any more
const caDone=m=>{const a=caRate(m);return !!a&&(a.age>0||SHOW_CHAT_AUTO&&caRows(a).length>0)};
// the prices are read only when today's list holds such a question, again after 3 minutes (edge copies, no writes)
let caAt=0;
function caLoad(){if(!SHOW_CHAT_AUTO)return;const ks=new Set(CHAT.items.flatMap(m=>{const a=caRate(m);return a&&!a.age?caNeeds(a):[]}));if(!ks.size)return;
 const old=Date.now()-caAt>180000;if(old)caAt=Date.now();ks.forEach(k=>{const n=NET[k];if(!n.at||(n.state==='fail'&&Date.now()-n.at>30000)||(old&&Date.now()-n.at>60000))need(k,{force:true,quiet:true})})}
// ---- help that is already in the app, under a question that is not about today's price (owner, 1 Jan 2027): the signs to compare, the disease, the
// guide chapter or the book. Only links; nothing is claimed in the chat itself. Each rule: [key, one of these words, and one of these, ...]; "=" = the exact word
const CH_R=l=>l.map(([k,...g])=>[k,...g.map(s=>s.split(' ').map(x=>x[0]==='='?'='+rgn(x.slice(1)):rgn(x)))]);
const CH_POO='পায়খানা পাইখানা পায়খানায় হাগে হাগা ড্রপিং',CH_DIE='মরে মরছ মরতে =মরা =মারা মৃত্যু';
const CH_SX=CH_R([['cough','হাঁচি হাচি কাশি কাশে সর্দি'],['rattle','ঘড়ঘড় গড়গড় ঘরঘর গরগর'],['gasp','শ্বাসকষ্ট স্বাসকষ্ট হাঁপা হাপা'],['face_swell','চোখ মুখ মাথা','ফোলা ফুলে ফুলা ফুলছে ফুলি'],['green','সবুজ',CH_POO+' পাতলা চুনা'],['bloody','রক্ত',CH_POO],['white_watery','সাদা চুনের',CH_POO],['yellow','হলুদ হলদে পাতলা',CH_POO],['worms_seen','কৃমি'],['lethargy','ঝিমা ঝিমু ঝিমে ঝিমো =ঝিম মনমরা'],['less_feed','খায় খাচ্ছে খাইতেছে খেতে খাইতে','=না নাই কম'],['legs','=পা =পায়ে =পায়ের','অচল দাঁড়াতে দাড়াতে প্যারালাইসিস অবশ'],['limp','খোঁড়া খুঁড়ি লেংড়া ল্যাংড়া'],['neck','ঘাড়','বাঁকা বাকা বেঁকে ঘুরে ঘোরে মোচড়'],['tremor','কাঁপে কাঁপছে কাঁপা'],['pecking','ঠোকরা ঠোকর ঠুকরা'],['purple','ঝুঁটি ঝুটি','কালো কালচে নীল বেগুনি'],['joint','জয়েন্ট গিরা গিঁট','ফোলা ফুলে ফুলা'],['pox','বসন্ত পক্স গুটি'],['belly','পেট পেটে','ফোলা ফুলে ফুলা পানি'],['navel','নাভি'],['feather_poor','পালক','উঠে ঝরে পড়ে'],['eggs_drop','ডিম','=কম কমে কমছে'],['thin_shell','খোসা','পাতলা নরম'],['sudden',CH_DIE,'হঠাৎ একসাথে একসঙ্গে'],['midday',CH_DIE,'দুপুরে গরমে'],['death_rising',CH_DIE]]);
const CH_DIS=CH_R([['nd','রানীক্ষেত রানিক্ষেত নিউক্যাসল'],['gumboro','গামবোরো গাম্বোরো গামবুরো গাম্বুরো'],['crd','সিআরডি crd'],['cocci','ককসি কক্সি আমাশয় আমাশা'],['cholera','কলেরা'],['coryza','কোরাইজা করাইজা'],['marek','মারেক'],['typhoid','টাইফয়েড সালমোনেলা পুলোরাম'],['ai','বার্ডফ্লু =ফ্লু'],['ib','ব্রঙ্কাইটিস ব্রংকাইটিস'],['ecoli','ইকোলাই ইকলাই'],['heat','স্ট্রোক হিটস্ট্রোক'],['rickets','রিকেটস']]);
// [chapter or book, words...]; the first that fits wins
const CH_TOP=CH_R([['pg:order','বাচ্চা','পাব পাওয়া লাগবে কিনব কিনতে =নিব =নেব'],['pg:feed','ফিড ফিডের খাদ্য বস্তা','=দাম দামের =দর =রেট'],['bk:feeder','ফিডার'],['gd:vac','টিকা ভ্যাকসিন ভ্যাক্সিন ভেকসিন ভাকসিন vaccine'],['bk:color60','কালার','ওষুধ ঔষধ মেডিসিন কোর্স'],['bk:wtemp','শীত','তাপ তাপমাত্রা টেম্পারেচার'],['bk:winter','শীত ঠান্ডা কুয়াশা','বাচ্চা ব্রুডিং ব্রুডার'],['gd:brood','ব্রুডিং ব্রুডার ব্রডিং ব্রোডিং তাপমাত্রা টেম্পারেচার =তাপ brooding'],['gd:weight','ওজন'],['gd:egg','ডিম','পাড়ে পাড়বে পাড়া পারবে =দেয় =দিবে =দেবে'],['gd:sell','লাভ খরচ লোকসান =লস'],['gd:shed','শেড জায়গা বর্গফুট স্কয়ার'],['gd:chick','বাচ্চা','চিনব চেনা বাছাই ভালো ভাল'],['gd:care','লিটার তুষ পরিচর্যা যত্ন'],['gd:feed','ফিড খাবার খাদ্য'],['gd:water','=পানি পানির']]);
const chFit=(w,r)=>r.slice(1).every(g=>w.some(x=>g.some(y=>y[0]==='='?x===y.slice(1):x.startsWith(y))));
function chSigns(text,w=caWords(text)){
 let sx=CH_SX.filter(r=>chFit(w,r)).map(r=>r[0]);if(sx.some(k=>['green','bloody','white_watery'].includes(k)))sx=sx.filter(k=>k!=='yellow');if(sx.some(k=>k==='sudden'||k==='midday'))sx=sx.filter(k=>k!=='death_rising');
 if(w.some(x=>/^পানি(র)?$/.test(x))&&!w.some(x=>/^(খাবার|ফিড|খাদ)/.test(x)))sx=sx.filter(k=>k!=='less_feed');if(w.some(x=>CA_PRICE.has(x)))sx=sx.filter(k=>k!=='eggs_drop');
 return sx.filter(k=>DIS.SYMPTOM_LABEL[k])}
const CH_MEMO=new Map();
function chLinks(text){const key=text;if(CH_MEMO.has(key))return CH_MEMO.get(key);const w=caWords(text),o=[];
 const sx=chSigns(text,w).slice(0,5);
 const b=caBird(w);let k=b==='cock'?'sonali':GB_LAB[b]?b:caHas(w,caWords('দেশি'))?'desi':caHas(w,caWords('ফাওমি ফাউমি'))?'fayoumi':'';
 const ds=CH_DIS.filter(r=>chFit(w,r)&&DIS.DISEASES.some(d=>d.id===r[0])).map(r=>r[0]),vac=CH_TOP.find(r=>r[0]==='gd:vac');
 if(chFit(w,vac))o.push('gd:vac');
 for(const d of ds.slice(0,1))o.push('ds:'+d);
 if(sx.length&&!o.length)o.push('sx:'+sx.join(','));
 const am=/([০-৯]+)\s*দিন/.exec(bn(en(text))),age=am?Number(en(am[1])):0,bk=k||fdMyBird();
 if(!o.length&&age&&w.some(x=>/^(ওজন|খাবার|ফিড)/.test(x)&&!x.startsWith('ফিডার'))&&fdAge(bk,age))o.push('ag:'+age);
 if(!o.length)for(const r of CH_TOP)if(chFit(w,r)){if(r[0]==='gd:egg'&&!gbChapters(bk).some(c=>c[0]==='egg'))k='layer';o.push(r[0]);break}
 const out={l:o.slice(0,2),k};if(CH_MEMO.size>300)CH_MEMO.clear();CH_MEMO.set(key,out);return out}
function chLink(x,k){const [t,v]=[x.slice(0,2),x.slice(3)],b=k||fdMyBird();
 if(t==='sx')return ['steth','লক্ষণ মিলিয়ে রোগ দেখুন',v.split(',').map(s=>DIS.SYMPTOM_LABEL[s]).join(', ')];
 if(t==='ds'){const d=DIS.DISEASES.find(y=>y.id===v);return d&&['steth',d.name,'লক্ষণ ও করণীয়']}
 if(t==='ag'){const e=fdAge(b,Number(v));return e&&['scale',e.t,e.s]}
 if(t==='pg')return v==='order'?['chick','বাচ্চা অর্ডার দিন','']:['feed','ফিডের দাম',''];
 if(t==='bk')return BKS[v]&&['books',BKS[v].t,'বই'];
 const c=gbChapters(b).find(y=>y[0]===v);return c&&[c[1],`${GB_LAB[b]}: ${c[2]}`,'পালন গাইড']}
function chHelp(m){if(!SHOW_CHAT_AUTO||m.pending||m.re||m.rc||m.mod||caRate(m))return '';const {l,k}=chLinks(m.text),r=l.map(x=>[x,chLink(x,k)]).filter(x=>x[1]);
 return r.length?`<div class="caBox chBox"><div class="caHd">অ্যাপেই দেখুন</div>${r.map(([x,y])=>`<button class="chRw" data-act="chOpen" data-x="${esc(x)}" data-k="${k}">${img(IMG[y[0]]?y[0]:'book')}<span><b>${esc(y[1])}</b>${y[2]?`<small>${esc(y[2])}</small>`:''}</span><i class="chev">›</i></button>`).join('')}</div>`:''}
A.chOpen=e=>{const x=e.dataset.x,t=x.slice(0,2),v=x.slice(3),k=GB_LAB[e.dataset.k]?e.dataset.k:'',b=k||fdMyBird();
 if(t==='sx'){const i=k?HBIRDS.findIndex(y=>y[1]===k):-1;if(i>=0)health.bird=i;health.sel=new Set(v.split(','));health.ai=null;hqReset();health.aiSel=[];health.shown=false;health.open='';return go('health')}
 if(t==='ds')return go('one','r:'+v);if(t==='pg')return go(v);
 if(t==='ag'){const a=fdAge(b,Number(v));return a&&a.f()}
 if(t==='bk')return A.readBook({dataset:{k:v,id:(((NET.books.data||[]).find(y=>bkKey(y.title)===v))||{}).id||''}});
 if(k)fdSetBird(k);else fdSetBird(b);go('topic',v)};
