import { toBnDigits } from '../utils/date';
import NewBadge from './NewBadge';
import { updateTime } from '../data/siteUpdates';

// Home page: one short card per section (a teaser + a button to the real tab).
// Nothing shown here is repeated inside the tabs; the full content lives only there.
const FARM_TOOLS = [
  { id: 'profit', icon: '💰', label: 'লাভ-ক্ষতির ক্যালকুলেটর', desc: 'ব্যাচে কত বিনিয়োগ, কত লাভ বা ক্ষতি হবে' },
  { id: 'disease', icon: '🩺', label: 'রোগ চেনার গাইড', desc: 'মুরগির লক্ষণ বেছে সম্ভাব্য রোগ ও করণীয় জানুন' },
  { id: 'weight', icon: '⚖️', label: 'ওজন যাচাই', desc: 'আদর্শ ওজন কত হওয়া উচিত, আপনার মুরগি কম না বেশি' },
  { id: 'fcr', icon: '🌾', label: 'এফসিআর ও ফিড', desc: 'এফসিআর বের করুন, ব্যাচে কত বস্তা ফিড লাগবে জানুন' },
  { id: 'diary', icon: '📒', label: 'ব্যাচ ডায়েরি', desc: 'প্রতিদিনের ফিড, মৃত্যু, খরচ লিখুন; শেষে লাভ-ক্ষতি' },
  { id: 'vaccine', icon: '💉', label: 'টিকা সূচি', desc: 'বাচ্চা তোলার তারিখ দিলে টিকার তারিখ' },
  { id: 'brooding', icon: '🌡️', label: 'ব্রুডিং গাইড', desc: 'বয়স অনুযায়ী তাপমাত্রা, আর্দ্রতা ও আলো' },
  { id: 'space', icon: '📐', label: 'শেড ও জায়গা', desc: 'শেডে কয়টি মুরগি ধরবে, ফিডার-ড্রিংকার কয়টি' },
  { id: 'risk', icon: '📈', label: 'দামের ঝুঁকি', desc: 'ফিড ও বিক্রয়দর বদলালে লাভ-ক্ষতির ছক' },
  { id: 'layer', icon: '🥚', label: 'লেয়ার ডিম', desc: 'হেন-ডে, প্রতি ডিমের খরচ, দৈনিক লাভ' },
  { id: 'mix', icon: '🧪', label: 'ফিড মিক্স', desc: 'নিজের ফিড ফর্মুলার প্রোটিন, শক্তি ও খরচ' },
  { id: 'mort', icon: '💔', label: 'মৃত্যুহার ক্ষতি', desc: 'মুরগি মরলে কত টাকা ক্ষতি' },
];
const num = (v) => Number(v) || 0;
const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
const fmt = (n, d = 0) => toBnDigits(n.toFixed(d));

function Card({ icon, title, sub, tone, stats, points = [], note, cta, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group text-left flex flex-col gap-3 rounded-3xl border p-4 sm:p-5 shadow-xs transition active:scale-[0.99] hover:shadow-md cursor-pointer ${tone}`}
    >
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 rounded-2xl bg-white/80 border border-white flex items-center justify-center text-2xl shrink-0">{icon}</span>
        <div className="min-w-0">
          <h3 className="font-black text-base text-slate-900 leading-tight">{title}</h3>
          <p className="text-xs text-slate-600 font-medium mt-0.5 leading-snug">{sub}</p>
        </div>
      </div>
      {stats.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/80 border border-white px-3 py-2">
              <div className="text-[10px] font-bold text-slate-500">{s.label}</div>
              <div className="font-black text-sm text-slate-900">{s.value}</div>
            </div>
          ))}
        </div>
      )}
      {points.length > 0 && (
        <ul className="space-y-1.5">
          {points.map((t) => (
            <li key={t} className="flex items-start gap-2 text-xs sm:text-[13px] font-semibold text-slate-700 leading-snug"><span className="text-emerald-600 font-black">✔</span><span>{t}</span></li>
          ))}
        </ul>
      )}
      {note && <p className="text-[11px] font-bold text-slate-500">{note}</p>}
      <span className="mt-auto w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-700 group-hover:bg-emerald-800 text-white font-black text-sm px-4 py-3 shadow-sm transition">{cta} <span>➔</span></span>
    </button>
  );
}

export default function HomeSection({ docRates = [], readyRates = [], docDate = '', readyDate = '', docImageOnly = false, readyImageOnly = false, onGo, onTool }) {
  const range = (cat) => {
    const v = docRates.filter((r) => r.category === cat && num(r.todayRate) > 0).map((r) => num(r.todayRate));
    return v.length ? `৳${fmt(Math.min(...v))}–${fmt(Math.max(...v))}` : '';
  };
  const docStats = [
    { label: 'ব্রয়লার বাচ্চা', value: range('broiler') },
    { label: 'সোনালী ও কালার', value: range('sonali') },
    { label: 'লেয়ার বাচ্চা', value: range('layer_brown') },
    { label: 'কোম্পানি/জাত', value: `${toBnDigits(docRates.length)}টি` },
  ].filter((x) => x.value);

  const col = (k) => readyRates.map((r) => num(r[k])).filter((n) => n > 0);
  const readyStats = [
    ['ব্রয়লার (গড়/কেজি)', col('broilerMedium'), 0],
    ['কালার বার্ড (গড়/কেজি)', col('colorBird'), 0],
    ['সোনালী (গড়/কেজি)', col('sonali'), 0],
    ['ডিম (গড়/পিস)', col('eggBrown'), 2],
  ].filter(([, a]) => a.length).map(([label, a, d]) => ({ label, value: `৳${fmt(avg(a), d)}` }));

  return (
    <section aria-label="হোম" className="grid gap-4 sm:grid-cols-2">
      <Card icon="🐣" title="বাচ্চার দর" sub="ব্রয়লার, কালার, সোনালী ও লেয়ার বাচ্চার আজকের রেট" tone="bg-emerald-50 border-emerald-200" stats={docImageOnly ? [] : docStats}
        points={docImageOnly ? ['আজকের বাচ্চার রেটের ছবি, ডাউনলোড করে শেয়ার করা যায়', 'খামারিদের পাঠানো আজকের বাচ্চার রেট, সবার আগে নতুনটা', 'ফিডের দাম', 'আপনিও আজকের রেট জানিয়ে অন্যদের সাহায্য করুন'] : ['প্রতিটি কোম্পানির আজকের ও গতকালের রেট পাশাপাশি', 'জোন অনুযায়ী রেট, বাচ্চা বুকিং ও হট লাইন', 'কোম্পানি তুলনা চার্ট, ফিডের দাম ও সাপ্তাহিক সারসংক্ষেপ', 'আপনিও আজকের রেট জানিয়ে অন্যদের সাহায্য করুন']}
        note={!docImageOnly && docDate ? `সর্বশেষ আপডেট: ${docDate}` : ''} cta="বাচ্চার রেট দেখুন" onClick={() => onGo('doc')} />
      <Card icon="🍗" title="রেডি মুরগি ও ডিম" sub="জেলা অনুযায়ী রেডি মুরগি ও ডিমের রেট, ছবিসহ" tone="bg-amber-50 border-amber-200" stats={readyImageOnly ? [] : readyStats}
        points={['আজকের রেডি মুরগির রেটের ছবি, ডাউনলোড করে শেয়ার করা যায়', 'খামারিদের পাঠানো আজকের রেট, সবার আগে নতুনটা', 'জেলা অনুযায়ী মুরগি ও ডিমের রেট, দুই বা বেশি জন দিলে মধ্যমান']}
        note={!readyImageOnly && readyDate ? `সর্বশেষ আপডেট: ${readyDate}` : ''} cta="রেডি রেট দেখুন" onClick={() => onGo('ready')} />
      <Card icon="🛒" title="বিক্রির বাজার" sub="খামারিদের বিজ্ঞাপন — বিনা লগইনে কিনুন বা বিক্রি করুন" tone="bg-sky-50 border-sky-200" stats={[]}
        points={['মুরগি, ডিম, বাচ্চা ও খামারের জিনিস কিনুন বা বিক্রি করুন', 'বিজ্ঞাপন দিতে লগইন লাগে না, ছবিসহ সাথে সাথে প্রকাশ হয়', 'ফোন বা হোয়াটসঅ্যাপে সরাসরি বিক্রেতার সাথে কথা বলুন', 'যাচাইকৃত বিক্রেতার পাশে সবুজ টিক চিহ্ন থাকে']}
        cta="বাজারে যান" onClick={() => onGo('market')} />
      <Card icon="📚" title="বই" sub="খামার পালনের বই, বিনামূল্যে পিডিএফ ডাউনলোড" tone="bg-violet-50 border-violet-200" stats={[]}
        points={['ব্রয়লার, সোনালী ও লেয়ার পালনের সহজ বাংলা বই', 'বিনামূল্যে পিডিএফ ডাউনলোড, কত জন নামিয়েছেন তাও দেখা যায়', 'প্রথমে ইউটিউব সাবস্ক্রাইব, তারপর ফেসবুক পেজ ফলো করলেই ডাউনলোড']}
        cta="বই দেখুন" onClick={() => onGo('books')} />
      <div className="sm:col-span-2 rounded-3xl border border-teal-200 bg-teal-50 p-4 sm:p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-white/80 border border-white flex items-center justify-center text-2xl shrink-0">🧰</span>
          <div>
            <h3 className="font-black text-base text-slate-900 leading-tight">খামার টুলস</h3>
            <p className="text-xs text-slate-600 font-medium mt-0.5 leading-snug">খামারের হিসাব সহজে করুন — যেটা দরকার সেটায় চাপ দিন</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {FARM_TOOLS.map((t) => (
            <button key={t.id} type="button" onClick={() => onTool(t.id)} className="text-left rounded-2xl bg-white/85 border border-white hover:border-teal-300 hover:shadow-xs px-3 py-2.5 cursor-pointer transition active:scale-[0.99]">
              <div className="font-black text-sm text-slate-900">{t.icon} {t.label} <NewBadge t={updateTime(`tool:${t.id}`)} /></div>
              <div className="text-[11px] font-semibold text-slate-500 mt-0.5 leading-snug">{t.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
