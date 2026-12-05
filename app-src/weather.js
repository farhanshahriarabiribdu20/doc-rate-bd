// Weather card on Home: switched off (owner, 5 Dec 2026: not needed). true brings the card and the Open-Meteo calls back.
const SHOW_WX=false;
// ---------- আজকের আবহাওয়া ও খামার পরামর্শ (হোমে) ----------
// Free Open-Meteo forecast (no key, no account) asked straight from the phone for the farmer's district: nothing goes through our
// server, nothing is stored on it. The answer is kept 45 minutes in the phone (fn_wx). The advice is plain farm care, no drug names.
const WX_GEO={'ঢাকা':[23.81,90.41],'গাজীপুর':[23.99,90.42],'নারায়ণগঞ্জ':[23.62,90.50],'নরসিংদী':[23.92,90.72],'টাঙ্গাইল':[24.25,89.92],'কিশোরগঞ্জ':[24.43,90.78],'মানিকগঞ্জ':[23.86,90.00],'মুন্সীগঞ্জ':[23.55,90.53],'ফরিদপুর':[23.61,89.84],'গোপালগঞ্জ':[23.00,89.83],'মাদারীপুর':[23.17,90.20],'শরীয়তপুর':[23.21,90.35],'রাজবাড়ী':[23.76,89.64],
'চট্টগ্রাম':[22.36,91.78],'কুমিল্লা':[23.46,91.18],'নোয়াখালী':[22.87,91.10],'ফেনী':[23.02,91.40],'চাঁদপুর':[23.23,90.65],'ব্রাহ্মণবাড়িয়া':[23.96,91.11],'কক্সবাজার':[21.43,92.01],'লক্ষ্মীপুর':[22.94,90.84],'রাঙ্গামাটি':[22.65,92.17],'বান্দরবান':[22.19,92.22],'খাগড়াছড়ি':[23.12,91.98],
'রাজশাহী':[24.37,88.60],'বগুড়া':[24.85,89.37],'পাবনা':[24.00,89.23],'নাটোর':[24.41,88.99],'নওগাঁ':[24.80,88.93],'সিরাজগঞ্জ':[24.45,89.70],'জয়পুরহাট':[25.10,89.02],'চাঁপাইনবাবগঞ্জ':[24.60,88.28],
'রংপুর':[25.75,89.25],'দিনাজপুর':[25.63,88.64],'গাইবান্ধা':[25.33,89.54],'কুড়িগ্রাম':[25.81,89.64],'নীলফামারী':[25.93,88.85],'ঠাকুরগাঁও':[26.03,88.46],'লালমনিরহাট':[25.99,89.45],'পঞ্চগড়':[26.34,88.55],
'খুলনা':[22.82,89.55],'যশোর':[23.17,89.21],'ঝিনাইদহ':[23.54,89.17],'কুষ্টিয়া':[23.90,89.12],'সাতক্ষীরা':[22.72,89.07],'বাগেরহাট':[22.66,89.79],'মাগুরা':[23.49,89.42],'নড়াইল':[23.17,89.50],'চুয়াডাঙ্গা':[23.64,88.85],'মেহেরপুর':[23.76,88.63],
'সিলেট':[24.90,91.87],'মৌলভীবাজার':[24.48,91.77],'হবিগঞ্জ':[24.38,91.42],'সুনামগঞ্জ':[25.07,91.40],
'ময়মনসিংহ':[24.75,90.41],'জামালপুর':[24.92,89.94],'নেত্রকোনা':[24.87,90.73],'শেরপুর':[25.02,90.02],
'বরিশাল':[22.70,90.37],'পটুয়াখালী':[22.36,90.33],'ভোলা':[22.69,90.65],'পিরোজপুর':[22.58,89.97],'ঝালকাঠি':[22.64,90.20],'বরগুনা':[22.16,90.13]};
const WX={busy:false,fail:false};
const wxStore=()=>{try{return JSON.parse(localStorage.getItem('fn_wx')||'null')}catch(e){return null}};
const wxFresh=(dist,ms)=>{const c=wxStore();return c&&c.dist===dist&&c.d&&Date.now()-c.t<ms?c.d:null};
// rules: the worst one first, at most two lines; level 0 fine, 1 take care, 2 danger
function wxAdvice(d){const r=[],hot=Math.max(d.max,d.feel);
 if(hot>=38)r.push([2,'🥵 প্রচণ্ড গরম: ঠান্ডা পানি সব সময় রাখুন, দুপুরে খাবার বন্ধ রেখে সকাল-সন্ধ্যায় দিন, ঘরে বাতাস বাড়ান, ঘনত্ব কমান।']);
 else if(hot>=34)r.push([1,'☀️ গরম পড়বে: পানির পাত্র বাড়ান, সকাল ও সন্ধ্যায় খাবার দিন, ঘরে বাতাস চলাচল রাখুন।']);
 if(d.min<=10)r.push([2,'🥶 খুব ঠান্ডা: বাচ্চাদের গরম রাখুন, রাতে পর্দা দিন, ঘরে সরাসরি ঠান্ডা বাতাস ঢুকতে দেবেন না।']);
 else if(d.min<=15)r.push([1,'🧥 রাতে ঠান্ডা: ছোট বাচ্চাদের ঘর গরম রাখুন, রাতে পর্দা দিন।']);
 if(d.rain>=60||d.mm>=10)r.push([1,'🌧️ বৃষ্টি হবে: ঘরের চারপাশে পানি জমতে দেবেন না, ভেজা লিটার বদলান, খাবার ঢেকে রাখুন।']);
 else if(d.hum>=88&&d.temp>=28)r.push([1,'💧 খুব ভ্যাপসা: লিটার শুকনো রাখুন, ঘরে বাতাস চলাচল বাড়ান।']);
 r.sort((a,b)=>b[0]-a[0]);
 return r.length?{lv:r[0][0],lines:r.slice(0,2).map(x=>x[1])}:{lv:0,lines:['✅ আবহাওয়া স্বাভাবিক, খামারে বাড়তি সতর্কতা লাগছে না।']}}
function wxCard(){const dist=myDistrict();
 if(!dist||!WX_GEO[dist])return `<div class="card wxc"><b>🌤️ আজকের আবহাওয়া ও খামার পরামর্শ</b><label for="wxd" class="mut" style="margin:6px 0 0;display:block">আপনার জেলা বেছে নিন</label><select id="wxd" data-change="wxdist">${districtOptions('','জেলা বেছে নিন')}</select></div>`;
 const d=wxFresh(dist,12*3600*1000);
 if(!d)return `<div class="card wxc"><b>🌤️ ${esc(dist)}</b><p class="mut" style="margin:4px 0 0">${WX.fail?'আবহাওয়া এখন আনা গেল না।':'আবহাওয়া আনা হচ্ছে…'}</p></div>`;
 const a=wxAdvice(d),n=x=>bn(Math.round(x));
 return `<div class="card wxc wl${a.lv}"><div class="wxh"><span><b>🌤️ ${esc(dist)}</b> <small>আজ</small></span><span class="wxt">${n(d.temp)}°</span></div>
 <div class="wxs"><span>সর্বোচ্চ ${n(d.max)}°</span><span>সর্বনিম্ন ${n(d.min)}°</span><span>বৃষ্টির সম্ভাবনা ${n(d.rain)}%</span><span>আর্দ্রতা ${n(d.hum)}%</span></div>
 <ul>${a.lines.map(x=>`<li>${x}</li>`).join('')}</ul></div>`}
const paintWx=()=>{if(view==='home')fill('#wxBox',wxCard())};
async function wxLoad(){if(!SHOW_WX)return;const dist=myDistrict();if(!dist||!WX_GEO[dist]||WX.busy||wxFresh(dist,45*60000))return;WX.busy=true;WX.fail=false;
 try{const [la,lo]=WX_GEO[dist],u=`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,relative_humidity_2m,apparent_temperature&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum&timezone=Asia%2FDhaka&forecast_days=1`;
  const r=await fetch(u,{signal:window.AbortSignal&&AbortSignal.timeout?AbortSignal.timeout(10000):undefined});if(!r.ok)throw 0;const j=await r.json(),c=j.current,y=j.daily;
  if(!c||!y||!Number.isFinite(c.temperature_2m))throw 0;
  const d={temp:c.temperature_2m,feel:Number(c.apparent_temperature)||c.temperature_2m,hum:Number(c.relative_humidity_2m)||0,max:y.temperature_2m_max[0],min:y.temperature_2m_min[0],rain:Number(y.precipitation_probability_max[0])||0,mm:Number(y.precipitation_sum[0])||0};
  try{localStorage.setItem('fn_wx',JSON.stringify({dist,t:Date.now(),d}))}catch(e){}
 }catch(e){WX.fail=!wxFresh(dist,12*3600*1000)}
 finally{WX.busy=false;paintWx()}}
{const prev=PART.home;PART.home=()=>{prev&&prev();wxLoad()}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='home')wxLoad()});
CHANGE.wxdist=el=>{if(el.value&&WX_GEO[el.value]){setDistrict(el.value);fill('#wxBox',wxCard());wxLoad()}};
