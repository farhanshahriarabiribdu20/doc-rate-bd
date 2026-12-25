// Pure helpers + reference tables for the farm tools. Reference figures are typical/approximate
// (broiler catalogue-style targets); real results depend on breed, season and management.

export const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);

// ---- Broiler reference by age (days): body weight kg, cumulative FCR, feed g/bird/day ----
export const BROILER_REF = [
  { day: 7, weight: 0.19, fcr: 0.9 },
  { day: 14, weight: 0.49, fcr: 1.1 },
  { day: 21, weight: 0.95, fcr: 1.25 },
  { day: 28, weight: 1.55, fcr: 1.4 },
  { day: 35, weight: 2.2, fcr: 1.55 },
  { day: 42, weight: 2.85, fcr: 1.7 }
];

// feed per bird per day (g) for each week of age, by bird type (approximate field figures; the last value repeats after the table ends)
export const BROILER_DAILY_G = [20, 55, 95, 135, 170, 200];
export const DAILY_G = {
  broiler: BROILER_DAILY_G,
  color: [14, 30, 48, 66, 82, 96, 104, 110],
  sonali: [10, 19, 31, 40, 50, 57, 64],
  layer: [14, 19, 24, 28, 35, 39, 42, 46, 51, 54, 60, 64, 69, 72, 74, 77, 80, 84, 89, 94], // Hy-Line Brown guide 2018 to week 17, then a typical rise
  // Desi (improved/backyard-type kept on feed): slow growth, 16 weeks. Fayoumi: small egg-type, rearing 0-20 weeks.
  desi: [7, 12, 17, 22, 27, 32, 37, 41, 45, 48, 51, 54, 57, 60, 62, 64],
  fayoumi: [7, 11, 15, 19, 23, 27, 31, 34, 37, 40, 43, 46, 49, 52, 55, 57, 60, 63, 66, 69]
};

/** The bird types the tools know, with a Bengali label and the age (days) a flock is usually kept / reared to. */
export const BIRD_TYPES = {
  broiler: { label: 'ব্রয়লার', short: '🐔 ব্রয়লার', cycle: 42, saleDay: 32 },
  color: { label: 'কালার বার্ড', short: '🐓 কালার বার্ড', cycle: 49, saleDay: 35 },
  sonali: { label: 'সোনালী', short: '🐥 সোনালী', cycle: 70, saleDay: 63 },
  layer: { label: 'লেয়ার (বাচ্চা থেকে ২০ সপ্তাহ)', short: '🥚 লেয়ার', cycle: 140, saleDay: 140 },
  desi: { label: 'দেশি মুরগি', short: '🐔 দেশি', cycle: 112, saleDay: 90 },
  fayoumi: { label: 'ফাওমি (বাচ্চা থেকে ২০ সপ্তাহ)', short: '🐓 ফাওমি', cycle: 140, saleDay: 126 }
};
export const typeKey = (t) => (DAILY_G[t] ? t : 'broiler');
// How long the light stays on (hours) for egg-type pullets, same rows as BROODING. Open sheds cannot go below daylight, so 12 (dark houses: 10).
export const LAYER_LIGHT = [23, 20, 18, 16, 12];
const dailyG = (type, day) => {
  const t = DAILY_G[typeKey(type)];
  return t[Math.min(t.length - 1, Math.floor((day - 1) / 7))];
};

export const refFcrAt = (day, type = 'broiler') => {
  if (typeKey(type) !== 'broiler') {
    const i = idealAt(type, day);
    return i.w > 0 ? i.f / i.w : 0;
  }
  const d = Math.max(1, n(day));
  if (d <= BROILER_REF[0].day) return BROILER_REF[0].fcr;
  for (let i = 1; i < BROILER_REF.length; i++) {
    const a = BROILER_REF[i - 1];
    const b = BROILER_REF[i];
    if (d <= b.day) return a.fcr + ((b.fcr - a.fcr) * (d - a.day)) / (b.day - a.day);
  }
  return BROILER_REF[BROILER_REF.length - 1].fcr;
};

/** Cumulative feed (kg) one bird eats up to and including `day`. */
export const cumulativeFeedKg = (day, type = 'broiler') => {
  let g = 0;
  for (let d = 1; d <= Math.floor(n(day)); d++) g += dailyG(type, d);
  return g / 1000;
};

/** FCR from total feed and live weight sold/present. */
export const fcrOf = (feedKg, totalWeightKg) => (n(totalWeightKg) > 0 ? n(feedKg) / n(totalWeightKg) : 0);

/** Feed plan: kg and 50kg bags needed per week for `chicks` birds up to `targetDay`. */
export const feedPlan = (chicks, targetDay, type = 'broiler') => {
  const rows = [];
  let total = 0;
  const days = Math.max(0, Math.floor(n(targetDay)));
  for (let w = 0; w * 7 < days; w++) {
    const daysInWeek = Math.min(7, days - w * 7);
    const g = dailyG(type, w * 7 + 1);
    const kg = (n(chicks) * g * daysInWeek) / 1000;
    total += kg;
    rows.push({ week: w + 1, perDayKg: (n(chicks) * g) / 1000, kg, bags: kg / 50 });
  }
  return { rows, totalKg: total, totalBags: total / 50 };
};

// ---- Shed space ----
export const SPACE_PER_BIRD_SQFT = { broiler: 1.0, color: 1.25, sonali: 1.5, desi: 2.0, fayoumi: 1.5, layer: 2.0, breeder: 3.0 };

export function shedCapacity({ lengthFt, widthFt, type, summer }) {
  const area = n(lengthFt) * n(widthFt);
  const per = (SPACE_PER_BIRD_SQFT[type] || 1) * (summer ? 1.2 : 1); // give more room in summer
  const birds = per > 0 ? Math.floor(area / per) : 0;
  return {
    area,
    perBirdSqft: per,
    birds,
    feeders: Math.ceil(birds / 40), // hanging/tray feeders
    bellDrinkers: Math.ceil(birds / 80),
    nipples: Math.ceil(birds / 10),
    brooderAreaSqft: Math.round(birds * 0.3) // first-week brooding area
  };
}

// ---- Vaccine schedule (common practice in Bangladesh; confirm with a vet / company) ----
export const VACCINES = {
  broiler: [
    { day: 1, name: 'মারেক্স (হ্যাচারিতে)', note: 'সাধারণত হ্যাচারিতে দেওয়া থাকে' },
    { day: 4, name: 'রাণীক্ষেত (BCRDV) বা রাণীক্ষেত + আইবি', note: 'চোখে/নাকে ড্রপ' },
    { day: 10, name: 'গামবোরো (IBD) ১ম ডোজ', note: 'পানিতে' },
    { day: 17, name: 'গামবোরো (IBD) বুস্টার', note: 'পানিতে' },
    { day: 21, name: 'রাণীক্ষেত (ল্যাসোটা) বুস্টার', note: 'পানিতে' }
  ],
  sonali: [
    { day: 1, name: 'মারেক্স (হ্যাচারিতে)', note: 'সাধারণত হ্যাচারিতে দেওয়া থাকে' },
    { day: 5, name: 'রাণীক্ষেত (BCRDV) বা রাণীক্ষেত + আইবি', note: 'চোখে/নাকে ড্রপ' },
    { day: 11, name: 'গামবোরো (IBD) ১ম ডোজ', note: 'পানিতে' },
    { day: 18, name: 'গামবোরো (IBD) বুস্টার', note: 'পানিতে' },
    { day: 22, name: 'রাণীক্ষেত (ল্যাসোটা) বুস্টার', note: 'পানিতে' },
    { day: 35, name: 'ফাউল পক্স', note: 'উইং-ওয়েব' },
    { day: 42, name: 'রাণীক্ষেত (ল্যাসোটা)', note: 'পানিতে' }
  ],
  layer: [
    { day: 1, name: 'মারেক্স (হ্যাচারিতে)', note: 'সাধারণত হ্যাচারিতে দেওয়া থাকে' },
    { day: 5, name: 'রাণীক্ষেত (BCRDV) বা রাণীক্ষেত + আইবি', note: 'চোখে/নাকে ড্রপ' },
    { day: 11, name: 'গামবোরো (IBD) ১ম ডোজ', note: 'পানিতে' },
    { day: 18, name: 'গামবোরো (IBD) বুস্টার', note: 'পানিতে' },
    { day: 22, name: 'রাণীক্ষেত (ল্যাসোটা) বুস্টার', note: 'পানিতে' },
    { day: 35, name: 'ফাউল পক্স', note: 'উইং-ওয়েব' },
    { day: 56, name: 'রাণীক্ষেত (RDV) বা রাণীক্ষেত + আইবি', note: 'ইনজেকশন/পানিতে' },
    { day: 84, name: 'কলেরা / করাইজা', note: 'পশুচিকিৎসকের পরামর্শে' },
    { day: 112, name: 'রাণীক্ষেত + আইবি + ইডিএস (কিল্ড)', note: 'ডিম পাড়ার আগে, ইনজেকশন' }
  ]
};

VACCINES.color = VACCINES.sonali;
// kept longer than Sonali: the government's RDV injection at about 2 months, then every 6 months
VACCINES.desi = [...VACCINES.sonali, { day: 60, name: 'রাণীক্ষেত (RDV)', note: 'রানের মাংসে ইনজেকশন, এরপর ৬ মাস পরপর' }];
VACCINES.fayoumi = VACCINES.desi;

export const addDays = (iso, days) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d;
};
export const isoToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
export const daysBetween = (fromIso, toIso) =>
  Math.round((new Date(`${toIso}T00:00:00`) - new Date(`${fromIso}T00:00:00`)) / 86400000);

/** Vaccine rows with calendar date and days-from-today; `day` is the age in days where day 1 = hatch/arrival date. */
export function vaccineRows(hatchIso, type, todayIso = isoToday()) {
  return (VACCINES[type] || []).map((v) => {
    const date = addDays(hatchIso, v.day - 1);
    const iso = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return { ...v, date, iso, inDays: daysBetween(todayIso, iso) };
  });
}

// ---- Brooding guide: temperature by age ----
export const BROODING = [
  { from: 0, to: 7, tempC: [32, 35], humidity: '60-70%', lightH: 23 },
  { from: 8, to: 14, tempC: [29, 32], humidity: '55-65%', lightH: 20 },
  { from: 15, to: 21, tempC: [26, 29], humidity: '50-60%', lightH: 18 },
  { from: 22, to: 28, tempC: [23, 26], humidity: '50-60%', lightH: 18 },
  { from: 29, to: 99, tempC: [21, 23], humidity: '50-60%', lightH: 18 }
];
const withTemp = (l) => BROODING.map((r, i) => ({ ...r, tempC: l[i] }));
// Broiler: Ross pocket guide (air temperature at chick height, 60-70% humidity). Egg types: Hy-Line Brown guide. Others: the usual field range above.
const BROODING_BROILER = withTemp([[29, 32], [26, 28], [23, 25], [21, 23], [20, 22]]);
const BROODING_EGG = withTemp([[33, 35], [31, 33], [29, 31], [26, 28], [21, 25]]);
export const broodingFor = (type) => (type === 'broiler' ? BROODING_BROILER : type === 'layer' || type === 'fayoumi' ? BROODING_EGG : BROODING);
export const brooderFor = (age, type) => { const t = broodingFor(type); return t.find((b) => n(age) >= b.from && n(age) <= b.to) || t[t.length - 1]; };
export const cToF = (c) => Math.round((c * 9) / 5 + 32);

// ---- Profit + sensitivity ----
export function batchProfit({ chicks, chickPrice, feedBagPrice, feedPerBirdKg, medPerBird, mortalityPct, weightKg, salePerKg }) {
  const c = n(chicks);
  const invest = c * n(chickPrice) + c * n(feedPerBirdKg) * (n(feedBagPrice) / 50) + c * n(medPerBird);
  const alive = c * (1 - n(mortalityPct) / 100);
  const kg = alive * n(weightKg);
  const revenue = kg * n(salePerKg);
  return { invest, kg, revenue, profit: revenue - invest, breakEvenPerKg: kg > 0 ? invest / kg : 0 };
}

// ---- Layer ----
export function layerDaily({ birds, henDayPct, eggPrice, feedG, feedBagPrice, otherPerBird }) {
  const eggs = (n(birds) * n(henDayPct)) / 100;
  const revenue = eggs * n(eggPrice);
  const feedCost = ((n(birds) * n(feedG)) / 1000) * (n(feedBagPrice) / 50);
  const other = n(birds) * n(otherPerBird);
  const cost = feedCost + other;
  return { eggs, revenue, feedCost, other, cost, profit: revenue - cost, costPerEgg: eggs > 0 ? cost / eggs : 0 };
}

// ---- Feed mix ----
// protein %, energy kcal ME/kg (typical values)
export const INGREDIENTS = {
  maize: { name: 'ভুট্টা', cp: 8.5, me: 3350 },
  sbm: { name: 'সয়াবিন মিল', cp: 44, me: 2300 },
  ricePolish: { name: 'রাইস পলিশ', cp: 12, me: 2800 },
  riceBran: { name: 'চালের কুঁড়া', cp: 12.5, me: 2400 },
  fishMeal: { name: 'ফিশ মিল', cp: 55, me: 2800 },
  mbm: { name: 'মিট-বোন মিল', cp: 45, me: 2400 },
  concentrate: { name: 'প্রোটিন কনসেনট্রেট', cp: 50, me: 2600 },
  oil: { name: 'সয়াবিন তেল', cp: 0, me: 8800 },
  dcp: { name: 'ডিসিপি', cp: 0, me: 0 },
  limestone: { name: 'পাথর গুঁড়া (লাইমস্টোন)', cp: 0, me: 0 },
  salt: { name: 'লবণ', cp: 0, me: 0 },
  premix: { name: 'প্রিমিক্স', cp: 0, me: 0 }
};

export const FEED_TARGETS = {
  starter: { label: 'স্টার্টার (১–১০ দিন)', cp: [21, 23], me: [2950, 3050] },
  grower: { label: 'গ্রোয়ার (১১–২৪ দিন)', cp: [19, 21], me: [3050, 3150] },
  finisher: { label: 'ফিনিশার (২৫+ দিন)', cp: [17, 19], me: [3150, 3250] }
};

// Typical protein (%) and energy (kcal ME/kg) ranges by bird type. Approximate: use the company's feed chart when you have one.
export const FEED_TARGETS_BY = {
  broiler: FEED_TARGETS,
  sonali: {
    starter: { label: 'স্টার্টার (১–২১ দিন)', cp: [20, 22], me: [2900, 3000] },
    grower: { label: 'গ্রোয়ার (৪–৮ সপ্তাহ)', cp: [18, 20], me: [2900, 3050] },
    finisher: { label: 'ফিনিশার (৯ সপ্তাহ+)', cp: [16, 18], me: [3000, 3100] }
  },
  layer: {
    starter: { label: 'স্টার্টার (০–৬ সপ্তাহ)', cp: [19, 21], me: [2850, 2950] },
    grower: { label: 'গ্রোয়ার (৭–১৮ সপ্তাহ)', cp: [15, 17], me: [2700, 2800] },
    laying: { label: 'ডিম পাড়া (১৯ সপ্তাহ+)', cp: [16, 18], me: [2650, 2800] }
  }
};
FEED_TARGETS_BY.color = FEED_TARGETS_BY.sonali;
FEED_TARGETS_BY.desi = FEED_TARGETS_BY.sonali;
FEED_TARGETS_BY.fayoumi = FEED_TARGETS_BY.layer;

export function feedMix(rows) {
  const total = rows.reduce((s, r) => s + n(r.pct), 0);
  let cp = 0;
  let me = 0;
  let cost = 0;
  rows.forEach((r) => {
    const ing = INGREDIENTS[r.key];
    if (!ing) return;
    cp += (n(r.pct) * ing.cp) / 100;
    me += (n(r.pct) * ing.me) / 100;
    cost += (n(r.pct) * n(r.price)) / 100;
  });
  return { total, cp, me, costPerKg: cost, costPerBag: cost * 50 };
}

// ---- Mortality loss ----
/** deaths: array of { day, count }. Cost of a dead bird = chick + feed eaten until then + medicine. */
export function mortalityLoss({ chicks, chickPrice, feedPricePerKg, medPerBird, deaths, type = 'broiler' }) {
  const cycle = (BIRD_TYPES[typeKey(type)] || BIRD_TYPES.broiler).cycle;
  let dead = 0;
  let loss = 0;
  (deaths || []).forEach((d) => {
    const c = n(d.count);
    dead += c;
    const per = n(chickPrice) + cumulativeFeedKg(d.day, type) * n(feedPricePerKg) + n(medPerBird) * Math.min(1, n(d.day) / cycle);
    loss += c * per;
  });
  const mortalityPct = n(chicks) > 0 ? (dead / n(chicks)) * 100 : 0;
  const survivors = Math.max(0, n(chicks) - dead);
  return { dead, loss, mortalityPct, lossPerSurvivor: survivors > 0 ? loss / survivors : 0 };
}

// ---- Weight check: ideal body weight and cumulative feed per bird (kg) by age, approximate ----
// Checked 26 Dec 2026: layer = Hy-Line Brown guide; Sonali = Bangladesh farm reports (800-860 g at 58-61 days); Fayoumi = PMC8043353 + LRRD 17(2); desi = BLRI (about 1.07 kg at 16 weeks).
// Broiler: catalogue-style (Ross/Cobb) targets, same as BROILER_REF. Sonali: typical Bangladesh field figures.
export const GROWTH_REF = {
  broiler: [
    { day: 0, w: 0.042, f: 0 }, { day: 7, w: 0.19, f: 0.17 }, { day: 14, w: 0.49, f: 0.54 }, { day: 21, w: 0.95, f: 1.19 },
    { day: 28, w: 1.55, f: 2.17 }, { day: 35, w: 2.2, f: 3.41 }, { day: 42, w: 2.85, f: 4.85 }
  ],
  sonali: [
    { day: 0, w: 0.035, f: 0 }, { day: 7, w: 0.075, f: 0.07 }, { day: 14, w: 0.16, f: 0.2 }, { day: 21, w: 0.26, f: 0.42 },
    { day: 28, w: 0.38, f: 0.7 }, { day: 35, w: 0.48, f: 1.05 }, { day: 42, w: 0.58, f: 1.45 }, { day: 49, w: 0.68, f: 1.9 },
    { day: 56, w: 0.77, f: 2.35 }, { day: 63, w: 0.86, f: 2.8 }, { day: 70, w: 0.95, f: 3.25 }
  ],
  // Colour birds (Tiger/Kuroiler-type): weight is a typical field figure, feed follows DAILY_G.color
  color: [
    { day: 0, w: 0.038 }, { day: 7, w: 0.1 }, { day: 14, w: 0.25 }, { day: 21, w: 0.46 }, { day: 28, w: 0.7 },
    { day: 35, w: 0.98 }, { day: 42, w: 1.3 }, { day: 49, w: 1.58 }
  ],
  // Layer pullets, rearing 0-20 weeks (brown egg type; white types run a little lighter)
  layer: [
    { day: 0, w: 0.04 }, { day: 7, w: 0.07 }, { day: 14, w: 0.125 }, { day: 21, w: 0.19 }, { day: 28, w: 0.265 }, { day: 42, w: 0.46 },
    { day: 56, w: 0.67 }, { day: 70, w: 0.89 }, { day: 84, w: 1.08 }, { day: 98, w: 1.23 }, { day: 112, w: 1.37 }, { day: 126, w: 1.5 }, { day: 140, w: 1.6 }
  ],
  // Desi, 0-16 weeks (typical field figures for improved desi on feed; pure backyard birds grow slower)
  desi: [
    { day: 0, w: 0.03 }, { day: 7, w: 0.055 }, { day: 14, w: 0.1 }, { day: 21, w: 0.155 }, { day: 28, w: 0.21 }, { day: 42, w: 0.33 },
    { day: 56, w: 0.47 }, { day: 70, w: 0.63 }, { day: 84, w: 0.79 }, { day: 98, w: 0.93 }, { day: 112, w: 1.05 }
  ],
  // Fayoumi pullets, 0-20 weeks (small egg-type, lighter than brown layers)
  fayoumi: [
    { day: 0, w: 0.03 }, { day: 7, w: 0.055 }, { day: 14, w: 0.1 }, { day: 21, w: 0.15 }, { day: 28, w: 0.2 }, { day: 42, w: 0.33 },
    { day: 56, w: 0.45 }, { day: 70, w: 0.57 }, { day: 84, w: 0.7 }, { day: 98, w: 0.82 }, { day: 112, w: 0.92 }, { day: 126, w: 1.01 }, { day: 140, w: 1.1 }
  ]
};
// feed per bird for the colour and layer tables comes from the weekly figures above
['color', 'layer', 'desi', 'fayoumi'].forEach((k) => GROWTH_REF[k].forEach((r) => { r.f = cumulativeFeedKg(r.day, k); }));

/** Ideal weight (kg) and cumulative feed per bird (kg) at `day`, straight-line between the table points. */
export function idealAt(type, day) {
  const t = GROWTH_REF[type] || GROWTH_REF.broiler;
  const d = Math.min(Math.max(0, n(day)), t[t.length - 1].day);
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1];
    const b = t[i];
    if (d <= b.day) {
      const k = (d - a.day) / (b.day - a.day);
      return { w: a.w + (b.w - a.w) * k, f: a.f + (b.f - a.f) * k };
    }
  }
  const last = t[t.length - 1];
  return { w: last.w, f: last.f };
}

/** Compare the flock with the ideal. weightG = average weight of a few birds (g); feedKg = all feed eaten so far; birds = alive now. */
export function weightCheck({ type, day, weightG, feedKg, birds }) {
  const ideal = idealAt(type, day);
  const w = n(weightG) / 1000;
  const perBird = n(birds) > 0 ? n(feedKg) / n(birds) : 0;
  const wDiffPct = ideal.w > 0 && w > 0 ? ((w - ideal.w) / ideal.w) * 100 : 0;
  const fDiffPct = ideal.f > 0 && perBird > 0 ? ((perBird - ideal.f) / ideal.f) * 100 : 0;
  const fcr = w > 0 && perBird > 0 ? perBird / w : 0;
  const idealFcr = ideal.w > 0 ? ideal.f / ideal.w : 0;
  let status = 'ok';
  if (w > 0) {
    if (wDiffPct <= -10) status = perBird > 0 && fDiffPct >= -5 ? 'low-waste' : 'low-underfed';
    else if (wDiffPct <= -5) status = 'slightly-low';
    else if (perBird > 0 && fDiffPct >= 10 && wDiffPct < 5) status = 'feed-waste';
    else if (wDiffPct >= 5) status = 'good';
  }
  return { ideal, w, perBird, wDiffPct, fDiffPct, fcr, idealFcr, status };
}
