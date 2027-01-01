// ---------- দেশ ও রাজ্য (owner, 1 Jan 2027: people from every country can join) ----------
// GEO = src/data/geo.js [code, name, phone code, regions]; Bangladesh = the 64 districts. A person's place stays ONE text, `dt`:
// "ঢাকা" (Bangladesh, as always), "পশ্চিমবঙ্গ, ভারত", or only the country when it has no regions. Every screen that shows `dt` needs nothing extra.
const GEOBY=Object.fromEntries(GEO.map(g=>[g[1],g]));
const geoSplit=dt=>{const s=String(dt||'');if(DISTRICTS.includes(s))return ['বাংলাদেশ',s];if(GEOBY[s])return [s,''];const i=s.lastIndexOf(', '),c=s.slice(i+2);return i>0&&GEOBY[c]&&GEOBY[c][3].split('|').includes(s.slice(0,i))?[c,s.slice(0,i)]:['','']};
const geoOk=dt=>!!geoSplit(dt)[0],geoJoin=(c,r)=>c==='বাংলাদেশ'?(DISTRICTS.includes(r)?r:''):!GEOBY[c]?'':!GEOBY[c][3]?c:GEOBY[c][3].split('|').includes(r)?r+', '+c:'';
const bdOnly=dt=>DISTRICTS.includes(dt)?dt:''; // chick orders and sale ads: only inside Bangladesh
const geoFirst=30; // the countries with regions in Bengali, on top of the list
const geoCountries=sel=>{const o=c=>`<option ${c===sel?'selected':''}>${c}</option>`;return o('বাংলাদেশ')+GEO.slice(0,geoFirst).map(g=>o(g[1])).join('')+`<optgroup label="আরও দেশ">${GEO.slice(geoFirst).map(g=>o(g[1])).join('')}</optgroup>`};
const geoRegions=(c,sel)=>c==='বাংলাদেশ'?districtOptions(sel,'জেলা বেছে নিন'):`<option value="">রাজ্য বা প্রদেশ বেছে নিন</option>`+(GEOBY[c]?GEOBY[c][3].split('|'):[]).map(r=>`<option value="${esc(r)}" ${r===sel?'selected':''}>${esc(r)}</option>`).join('');
// a district list with the person's own place abroad on top
const ownPlace=dt=>geoOk(dt)&&!bdOnly(dt)?`<option value="${esc(dt)}" selected>${esc(dt)}</option>`:'';
