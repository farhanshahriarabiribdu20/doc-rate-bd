// New features of the site: add a line here when something new goes live, so the Home tab and the item show "নতুন".
// t = when it went live (Dhaka time).
export const SITE_UPDATES = [
  ...['weight', 'fcr', 'vaccine', 'brooding', 'space', 'mix', 'mort', 'risk'].map((k) => ({ id: `tool:${k}`, t: Date.parse('2026-12-22T18:30:00+06:00'), text: 'খামার টুলস এখন সব ধরনের মুরগির জন্য: ব্রয়লার, কালার, সোনালী, দেশি, লেয়ার' })),
  { id: 'tool:breakeven', t: Date.parse('2026-12-11T13:00:00+06:00'), text: 'নতুন টুল: লাভ ও ব্রেক-ইভেন ক্যালকুলেটর' },
  { id: 'feature:app', t: Date.parse('2026-11-30T15:00:00+06:00'), text: 'নতুন: ফসলনেক্সা অ্যাপ ডাউনলোড করুন' },
  { id: 'tool:disease', t: Date.parse('2026-11-30T07:20:00+06:00'), text: 'রোগ শনাক্তকরণ ও সমাধান: সব লক্ষণ, প্রাকৃতিক যত্ন ও ওষুধের গাইড' },
  { id: 'feature:share', t: Date.parse('2026-11-30T10:00:00+06:00'), text: 'নতুন: হোয়াটসঅ্যাপে রেট পাঠান ও আমার জেলা' },
  { id: 'tool:weight', t: Date.parse('2026-11-29T19:30:00+06:00'), text: 'নতুন টুল: ওজন যাচাই' },
];
export const updateTime = (id) => SITE_UPDATES.find((u) => u.id === id)?.t || 0;
export const latestSiteUpdate = () => Math.max(0, ...SITE_UPDATES.map((u) => u.t));
