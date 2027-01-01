// Live chat: what counts as a question, and today's price under a price question (owner, 1 Jan 2027). Everything happens on the phone.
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
function caCard(m){const a=caRate(m);if(!a||a.age||m.pending)return '';const r=caRows(a),off=a.kind==='chick'&&docOff();
 if(!r.length&&!off&&caNeeds(a).some(k=>NET[k].state!=='ok'))return ''; // not read (yet): say nothing, never "no price"
 const t=a.kind==='chick'?(a.bird?CA_NM[a.bird]+' ':'')+'বাচ্চা':a.kind==='egg'?'ডিম':a.bird?CA_NM[a.bird]+' (রেডি)':'রেডি মুরগি';
 return `<div class="caBox"><div class="caHd">আজকের দর · ${t}</div>${r.length?r.map(x=>`<div class="caRw"><span>${esc(x[0].split('|')[0])}${x[0].includes('|')?`<small>${esc(x[0].split('|')[1])}${x[3]?' · '+bn(x[3])+' জনের দেওয়া':''}</small>`:''}</span><b>৳${fmt(Math.round(x[1]*100)/100)}<small>/${x[2]}</small></b></div>`).join(''):`<div class="caNo">${off?'আজ বাচ্চার দর নেই':'আজকের দর এখনো আসেনি'}</div>`}${r.length&&a.kind!=='egg'?`<button class="caGo" data-act="caGo" data-id="${a.kind==='chick'?'doc':'ready'}">সব দর দেখুন ›</button>`:''}</div>`}
A.caGo=e=>go('rates',e.dataset.id);
// a price question is settled when today's price stands under it; one of an earlier day needs no answer any more
const caDone=m=>{const a=caRate(m);return !!a&&(a.age>0||caRows(a).length>0)};
// the prices are read only when today's list holds such a question, again after 3 minutes (edge copies, no writes)
let caAt=0;
function caLoad(){const ks=new Set(CHAT.items.flatMap(m=>{const a=caRate(m);return a&&!a.age?caNeeds(a):[]}));if(!ks.size)return;
 const old=Date.now()-caAt>180000;if(old)caAt=Date.now();ks.forEach(k=>{const n=NET[k];if(!n.at||(n.state==='fail'&&Date.now()-n.at>30000)||(old&&Date.now()-n.at>60000))need(k,{force:true,quiet:true})})}
