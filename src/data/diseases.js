// Rough guide to common poultry problems in Bangladesh: symptoms -> likely causes, what to do now, how to prevent.
// A guide only (no dosing, no drug names to use by guess): a vet has to confirm. Everything here is free text for the page.

export const SYMPTOM_GROUPS = [
  { title: '🫁 শ্বাস ও নাক-চোখ', items: [
    ['cough', 'হাঁচি-কাশি'], ['gasp', 'হাঁপানো, মুখ খুলে শ্বাস'], ['rattle', 'শ্বাসে ঘড়ঘড় শব্দ'],
    ['nasal', 'নাক-চোখ দিয়ে পানি বা ফেনা'], ['face_swell', 'মুখ বা চোখ ফোলা'], ['smelly', 'নাক-চোখ থেকে দুর্গন্ধযুক্ত ঘন তরল']] },
  { title: '💩 পায়খানা', items: [
    ['green', 'সবুজ পায়খানা'], ['white_watery', 'সাদা পানির মতো পায়খানা'], ['bloody', 'রক্ত মেশানো পায়খানা'],
    ['yellow', 'হলদে বা সবুজাভ পাতলা পায়খানা'], ['wet_litter', 'লিটার ভেজা থাকে']] },
  { title: '🐔 আচরণ', items: [
    ['lethargy', 'ঝিমানো, মনমরা'], ['ruffled', 'পালক ফুলিয়ে জড়সড়'], ['huddle', 'একসাথে জড়ো হয়ে থাকে'],
    ['less_feed', 'খাবার কম খায়'], ['more_water', 'পানি বেশি খায়'], ['legs', 'পা অচল, দাঁড়াতে পারে না'], ['neck', 'ঘাড় বাঁকা বা ঘুরে পড়ে']] },
  { title: '🔍 শরীরে চোখে পড়ে', items: [
    ['purple', 'ঝুঁটি বা গলার ঝুলি বেগুনি-কালচে'], ['joint', 'পায়ের জয়েন্ট ফোলা'], ['pox', 'ঝুঁটি বা মুখে গুটি, ঘা'],
    ['belly', 'পেট ফোলা, পানি জমা'], ['thin', 'রোগা, ওজন বাড়ছে না'], ['vent', 'পায়ুর আশপাশ ভেজা বা ঠোকরায়'],
    ['navel', 'বাচ্চার নাভি ফোলা বা ভেজা'], ['eye', 'চোখের মণি ধূসর বা ছোট']] },
  { title: '🥚 ডিম ও মৃত্যু', items: [
    ['eggs_drop', 'ডিম হঠাৎ কমে গেছে'], ['thin_shell', 'ডিমের খোসা পাতলা, বাঁকা বা ফ্যাকাশে'],
    ['sudden', 'হঠাৎ একসাথে অনেক মুরগি মরছে'], ['midday', 'গরম দুপুরে মরছে']] }
];

export const SYMPTOM_LABEL = Object.fromEntries(SYMPTOM_GROUPS.flatMap((g) => g.items));

// sx = symptom -> weight (3 = the typical sign, 2 = common, 1 = sometimes). age = usual age range in days. types = which birds.
export const DISEASES = [
  { id: 'nd', name: 'রানীক্ষেত', alt: 'Newcastle disease (ND)', danger: true, age: [1, 700], types: ['broiler', 'sonali', 'layer'],
    what: 'ভাইরাসজনিত, খুব দ্রুত ছড়ায়। চিকিৎসা নেই, টিকাই প্রধান উপায়।',
    sx: { green: 3, lethargy: 2, neck: 3, legs: 2, cough: 2, gasp: 2, sudden: 3, eggs_drop: 2, white_watery: 1 },
    todo: ['অসুস্থ মুরগি আলাদা করুন, শেডে বাইরের লোক ও গাড়ি ঢোকা বন্ধ রাখুন।', 'দ্রুত পশুচিকিৎসক বা কোম্পানির টেকনিক্যাল অফিসারকে দেখান, মরা মুরগির নমুনা পরীক্ষা করান।', 'পরিষ্কার পানি ও আরামদায়ক তাপমাত্রা রাখুন, ভিড় কমান।', 'মরা মুরগি গর্ত করে পুঁতুন, খোলা জায়গায় ফেলবেন না।'],
    prevent: 'সময়মতো রানীক্ষেত টিকা (বুস্টারসহ), খামারে জীবাণুনাশক ও বাইরের লোক বন্ধ। "টিকা সূচি" টুল দেখুন।' },
  { id: 'ai', name: 'বার্ড ফ্লু (এভিয়ান ইনফ্লুয়েঞ্জা)', alt: 'Avian Influenza (AI)', danger: true, age: [1, 700], types: ['broiler', 'sonali', 'layer'],
    what: 'ভাইরাসজনিত, একসাথে অনেক মুরগি মারা যেতে পারে। মানুষেও ছড়ানোর ঝুঁকি আছে।',
    sx: { sudden: 3, purple: 3, face_swell: 2, gasp: 2, eggs_drop: 2, lethargy: 2, green: 1, less_feed: 1 },
    todo: ['সন্দেহ হলে নিজে খালি হাতে মরা মুরগি ধরবেন না, গ্লাভস ও মাস্ক পরুন।', 'এখনই উপজেলা প্রাণিসম্পদ অফিসে জানান।', 'মুরগি, ডিম বা খাঁচা অন্য খামারে নেবেন না, বিক্রিও করবেন না।', 'কাজের পর সাবান দিয়ে হাত ধুয়ে নিন, জুতা ও কাপড় জীবাণুমুক্ত করুন।'],
    prevent: 'বন্য পাখি ও হাঁস খামারে ঢুকতে না দেওয়া, বাইরের লোক ও গাড়ি বন্ধ, ঢোকার মুখে জীবাণুনাশক।' },
  { id: 'gumboro', name: 'গামবোরো', alt: 'Infectious Bursal Disease (IBD)', danger: false, age: [14, 56], types: ['broiler', 'sonali', 'layer'],
    what: 'ভাইরাসজনিত, সাধারণত ৩ থেকে ৬ সপ্তাহ বয়সে বেশি হয়। এন্টিবায়োটিকে কাজ হয় না।',
    sx: { white_watery: 3, lethargy: 2, ruffled: 2, vent: 3, more_water: 2, sudden: 1, less_feed: 1 },
    todo: ['পরিষ্কার পানি ও ইলেকট্রোলাইটের মতো সহায়ক যত্ন দিন (ডাক্তারের পরামর্শে)।', 'শেড আরামদায়ক রাখুন, ভিড় ও চাপ কমান।', 'ডাক্তারকে দেখান, দ্বিতীয় সংক্রমণ ঠেকাতে তিনি ব্যবস্থা নেবেন।'],
    prevent: 'গামবোরো টিকা ঠিক সময়ে (সূচি পশুচিকিৎসক বা কোম্পানির পরামর্শে), শেড ও যন্ত্রপাতি পরিষ্কার রাখা।' },
  { id: 'ib', name: 'ইনফেকশাস ব্রঙ্কাইটিস (আইবি)', alt: 'Infectious Bronchitis (IB)', danger: false, age: [1, 700], types: ['broiler', 'sonali', 'layer'],
    what: 'ভাইরাসজনিত শ্বাসের রোগ। ডিম পাড়া মুরগিতে ডিমের উৎপাদন ও মান নষ্ট করে।',
    sx: { cough: 3, nasal: 2, gasp: 2, rattle: 2, thin_shell: 3, eggs_drop: 2, lethargy: 1 },
    todo: ['শেডের বাতাস চলাচল ঠিক রাখুন, ঠান্ডা বাতাস সরাসরি না লাগানো।', 'লিটার শুকনো রাখুন, অ্যামোনিয়ার গন্ধ থাকলে লিটার বদলান।', 'ডাক্তারকে দেখান, ভাইরাসে এন্টিবায়োটিক কাজ করে না।'],
    prevent: 'আইবি টিকা, শেডের পরিবেশ ঠিক রাখা।' },
  { id: 'crd', name: 'সিআরডি (দীর্ঘস্থায়ী শ্বাসকষ্ট)', alt: 'CRD / Mycoplasma', danger: false, age: [14, 400], types: ['broiler', 'sonali', 'layer'],
    what: 'জীবাণুজনিত, ধুলো, অ্যামোনিয়া আর ঠান্ডায় বাড়ে। খাবার কম খায়, ওজন কমে।',
    sx: { rattle: 3, cough: 2, nasal: 3, face_swell: 2, thin: 2, less_feed: 2, gasp: 1 },
    todo: ['বাতাস চলাচল বাড়ান, ধুলো ও অ্যামোনিয়া কমান, লিটার শুকনো রাখুন।', 'ঠান্ডা বা হঠাৎ তাপমাত্রা বদলে বাচ্চাকে বাঁচান।', 'ডাক্তারকে দেখান, কোন ওষুধ কতদিন দেবেন তিনি ঠিক করবেন, নিজে আন্দাজে ওষুধ দেবেন না।'],
    prevent: 'পরিষ্কার সুস্থ বাচ্চা, ভালো বায়ু চলাচল, ঘনত্ব বেশি না করা, টিকা (পশুচিকিৎসকের পরামর্শে)।' },
  { id: 'cocci', name: 'ককসিডিওসিস', alt: 'Coccidiosis', danger: false, age: [10, 60], types: ['broiler', 'sonali', 'layer'],
    what: 'পরজীবী (প্রোটোজোয়া) ঘটিত, ভেজা লিটারে খুব বাড়ে। ২ থেকে ৬ সপ্তাহে বেশি।',
    sx: { bloody: 3, wet_litter: 2, ruffled: 2, huddle: 2, lethargy: 2, thin: 1, less_feed: 1 },
    todo: ['লিটার শুকনো রাখুন, ভেজা অংশ তুলে নতুন লিটার দিন।', 'ড্রিংকারের পানি যেন পড়ে লিটার না ভেজায়।', 'ডাক্তারকে দেখান, ককসিডিয়ার ওষুধ তিনি দেবেন।', 'ঘনত্ব কমান।'],
    prevent: 'লিটার সবসময় শুকনো, ঠিক ঘনত্ব, ডাক্তারের পরামর্শমতো প্রতিরোধমূলক ব্যবস্থা।' },
  { id: 'ecoli', name: 'কলিব্যাসিলোসিস (ই-কোলাই)', alt: 'Colibacillosis / E. coli', danger: false, age: [1, 700], types: ['broiler', 'sonali', 'layer'],
    what: 'ব্যাকটেরিয়া ঘটিত, নোংরা পানি, ভেজা লিটার আর অন্য রোগের পরে বেশি হয়।',
    sx: { yellow: 3, lethargy: 2, gasp: 2, wet_litter: 2, navel: 2, thin: 2, less_feed: 1, ruffled: 1 },
    todo: ['পানির ট্যাংক ও ড্রিংকার পরিষ্কার করুন, পানি পরিষ্কার রাখুন।', 'লিটার শুকনো ও বাতাস চলাচল ঠিক রাখুন।', 'ডাক্তারের পরামর্শ ছাড়া এন্টিবায়োটিক দেবেন না, আন্দাজে দিলে পরে ওষুধে কাজ কমে যায়।'],
    prevent: 'পরিষ্কার পানি, শুকনো লিটার, হ্যাচারি ও শেডের স্বাস্থ্যবিধি।' },
  { id: 'cholera', name: 'ফাউল কলেরা', alt: 'Fowl cholera', danger: true, age: [42, 700], types: ['broiler', 'sonali', 'layer'],
    what: 'ব্যাকটেরিয়া ঘটিত, বড় মুরগি ও ডিম পাড়া মুরগিতে বেশি, হঠাৎ মৃত্যু হতে পারে।',
    sx: { purple: 3, sudden: 3, yellow: 2, joint: 2, gasp: 1, lethargy: 1, face_swell: 1 },
    todo: ['অসুস্থ মুরগি আলাদা করুন, মরা মুরগি গর্তে পুঁতুন।', 'দ্রুত ডাক্তারকে দেখান, পরীক্ষা করে তিনি ওষুধ ঠিক করবেন।', 'ইঁদুর, বন্য পাখি ও বাইরের পাখি খামার থেকে দূরে রাখুন।'],
    prevent: 'ফাউল কলেরা টিকা (লেয়ার ও সোনালীতে), খামারের স্বাস্থ্যবিধি।' },
  { id: 'marek', name: 'মারেক্স', alt: "Marek's disease", danger: false, age: [30, 200], types: ['sonali', 'layer'],
    what: 'ভাইরাসজনিত, ৬ থেকে ২০ সপ্তাহ বয়সে বেশি। চিকিৎসা নেই।',
    sx: { legs: 3, eye: 3, thin: 2, lethargy: 1 },
    todo: ['আক্রান্ত মুরগি আলাদা করুন, ঝাঁকের বাকিদের নজরে রাখুন।', 'ডাক্তারকে দেখান নিশ্চিত হতে।', 'পরের ব্যাচে বাচ্চার টিকা নিশ্চিত করুন।'],
    prevent: 'হ্যাচারিতে ১ দিন বয়সে মারেক্স টিকা, বাচ্চা কেনার সময় টিকা দেওয়া কিনা জেনে নিন।' },
  { id: 'pox', name: 'ফাউল পক্স (বসন্ত)', alt: 'Fowl pox', danger: false, age: [14, 700], types: ['broiler', 'sonali', 'layer'],
    what: 'ভাইরাসজনিত, মশার মাধ্যমে ছড়ায়।',
    sx: { pox: 3, face_swell: 1, less_feed: 1, eggs_drop: 1 },
    todo: ['আক্রান্তদের আলাদা করুন, মশা ও কীট নিয়ন্ত্রণ করুন।', 'ঘা জোর করে ছিঁড়বেন না।', 'ডাক্তারকে দেখান, মুখের ভেতরে ঘা থাকলে খেতে কষ্ট হয়।'],
    prevent: 'পক্স টিকা (সোনালী ও লেয়ারে), মশা নিয়ন্ত্রণ।' },
  { id: 'coryza', name: 'কোরাইজা', alt: 'Infectious coryza', danger: false, age: [42, 700], types: ['sonali', 'layer'],
    what: 'ব্যাকটেরিয়া ঘটিত, ঠান্ডা আবহাওয়ায় বেশি।',
    sx: { smelly: 3, face_swell: 3, cough: 2, nasal: 2, eggs_drop: 2 },
    todo: ['আক্রান্তদের আলাদা করুন, ঠান্ডা বাতাস আটকান কিন্তু বাতাস চলাচল ঠিক রাখুন।', 'ডাক্তারকে দেখান, ওষুধ তিনি ঠিক করবেন।'],
    prevent: 'কোরাইজা টিকা (লেয়ারে), নতুন মুরগি আনলে আলাদা রেখে পর্যবেক্ষণ।' },
  { id: 'heat', name: 'গরমের চাপ (হিট স্ট্রেস)', alt: 'Heat stress', danger: false, age: [7, 700], types: ['broiler', 'sonali', 'layer'],
    what: 'রোগ নয়, গরমে শরীরের তাপ বের করতে না পারা। ঠিক না করলে মৃত্যু বাড়ে।',
    sx: { gasp: 3, midday: 3, more_water: 2, less_feed: 2, lethargy: 1, eggs_drop: 1 },
    todo: ['শেডে বাতাস বাড়ান, পাখা ও জানালা ঠিক রাখুন।', 'ঠান্ডা পরিষ্কার পানি সবসময় দিন, পানির পাত্র বাড়ান।', 'দুপুরে মুরগি ধরা, ঘাঁটাঘাঁটি ও টিকা দেওয়া বন্ধ রাখুন।', 'ঘনত্ব কমান, খাবার সকাল-সন্ধ্যা বা রাতে দিন।'],
    prevent: 'ছাদ ঠান্ডা রাখা (খড়, পানি ছিটানো), ঘনত্ব ঠিক রাখা। "শেড ও জায়গা" টুল দেখুন।' },
  { id: 'ascites', name: 'পেটে পানি জমা (অ্যাসাইটিস)', alt: 'Ascites', danger: false, age: [14, 49], types: ['broiler'],
    what: 'দ্রুত বাড়া ব্রয়লারে বেশি, ঠান্ডা ও বাতাসের অভাবে বাড়ে।',
    sx: { belly: 3, gasp: 2, purple: 2, lethargy: 1 },
    todo: ['শেডের বাতাস চলাচল বাড়ান, হঠাৎ ঠান্ডা এড়ান।', 'ডাক্তারের সাথে কথা বলে ফিড ও ওজন বাড়ার গতি ঠিক করুন।', 'আক্রান্তদের আলাদা করুন, ভালো হওয়ার সম্ভাবনা কম।'],
    prevent: 'ভালো বায়ু চলাচল, ব্রুডিংয়ে ঠিক তাপমাত্রা, প্রথম সপ্তাহে ওজন বেশি দ্রুত না বাড়ানো।' },
  { id: 'worms', name: 'কৃমি', alt: 'Worms', danger: false, age: [28, 700], types: ['sonali', 'layer', 'broiler'],
    what: 'পরজীবী, খাবার খেয়েও মুরগি রোগা হয়ে যায়।',
    sx: { thin: 3, yellow: 1, eggs_drop: 2, less_feed: 1, lethargy: 1 },
    todo: ['ডাক্তারের পরামর্শমতো কৃমিনাশক দিন।', 'লিটার বদলান, শেড ও খাবার-পানির পাত্র পরিষ্কার রাখুন।'],
    prevent: 'নিয়মিত কৃমিনাশক (ডাক্তারের সূচি অনুযায়ী), শুকনো পরিষ্কার লিটার।' },
  { id: 'navel', name: 'নাভি পচা (ওম্ফালাইটিস)', alt: 'Omphalitis', danger: false, age: [1, 10], types: ['broiler', 'sonali', 'layer'],
    what: 'প্রথম কয়েকদিনের বাচ্চায় নাভির সংক্রমণ, হ্যাচারি বা পরিবহনের অস্বাস্থ্যকর পরিবেশ থেকে হয়।',
    sx: { navel: 3, lethargy: 2, huddle: 1, less_feed: 1, wet_litter: 1 },
    todo: ['দুর্বল ও নাভি ভেজা বাচ্চা আলাদা করুন।', 'ব্রুডার পরিষ্কার ও গরম রাখুন।', 'এই ব্যাচের বাচ্চার সরবরাহকারীকে জানান, ডাক্তারকে দেখান।'],
    prevent: 'পরিষ্কার হ্যাচারি থেকে বাচ্চা নেওয়া, ব্রুডার আগে পরিষ্কার ও জীবাণুমুক্ত করা।' },
  { id: 'chill', name: 'বাচ্চার ঠান্ডা লাগা (ব্রুডিংয়ে সমস্যা)', alt: 'Chilling / brooding problem', danger: false, age: [1, 21], types: ['broiler', 'sonali', 'layer'],
    what: 'ব্রুডিংয়ে তাপ কম বা অসমান হলে বাচ্চা জড়ো হয়ে থাকে, খাবার কম খায়।',
    sx: { huddle: 3, less_feed: 2, lethargy: 2, wet_litter: 1 },
    todo: ['তাপমাত্রা বয়স অনুযায়ী ঠিক করুন, "ব্রুডিং গাইড" টুল দেখুন।', 'বাতাস সরাসরি বাচ্চার গায়ে না লাগে, চারপাশে ঘের দিন।', 'বাচ্চা যদি হিটারের নিচে জড়ো হয়, তাপ কম। যদি দূরে সরে যায়, তাপ বেশি।'],
    prevent: 'বাচ্চা আসার আগে শেড আগে থেকে গরম করে রাখা।' }
];

/** Ranked likely causes for the symptoms ticked. type = broiler | sonali | layer, age in days (0/empty = unknown). */
export function diagnose(selected, type, age) {
  const sel = new Set(selected);
  const a = Number(age) || 0;
  const out = [];
  for (const d of DISEASES) {
    if (!d.types.includes(type)) continue;
    const matched = Object.keys(d.sx).filter((k) => sel.has(k));
    if (!matched.length) continue;
    const got = matched.reduce((s, k) => s + d.sx[k], 0);
    const all = Object.values(d.sx).reduce((s, w) => s + w, 0);
    const strong = matched.some((k) => d.sx[k] >= 3);
    if (matched.length < 2 && !strong) continue; // one weak sign is not enough to name a disease
    let score = got / all;
    let ageNote = '';
    if (a && (a < d.age[0] || a > d.age[1])) { score *= 0.5; ageNote = `সাধারণত ${d.age[0]} থেকে ${d.age[1]} দিন বয়সে হয়, আপনার মুরগির বয়স এর বাইরে`; }
    out.push({ ...d, matched, total: Object.keys(d.sx).length, score, ageNote });
  }
  return out.sort((x, y) => y.score - x.score).slice(0, 5);
}

/** True when the picture is an emergency: tell the farmer to call a vet and keep the disease from spreading. */
export const isEmergency = (selected) => selected.includes('sudden') || (selected.includes('purple') && (selected.includes('gasp') || selected.includes('lethargy')));
