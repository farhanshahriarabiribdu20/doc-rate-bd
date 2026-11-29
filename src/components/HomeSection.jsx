import { toBnDigits } from '../utils/date';

// Home page: one short card per section (a teaser + a button to the real tab).
// Nothing shown here is repeated inside the tabs; the full content lives only there.
const num = (v) => Number(v) || 0;
const avg = (arr) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
const fmt = (n, d = 0) => toBnDigits(n.toFixed(d));

function Card({ icon, title, sub, tone, stats, cta, onClick }) {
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
      <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 group-hover:gap-2.5 transition-all">{cta} <span>➔</span></span>
    </button>
  );
}

export default function HomeSection({ docRates = [], readyRates = [], onGo }) {
  const broiler = docRates.filter((r) => r.category === 'broiler' && num(r.todayRate) > 0).map((r) => num(r.todayRate));
  const docStats = [{ label: 'কোম্পানি/জাত', value: `${toBnDigits(docRates.length)}টি` }];
  if (broiler.length) docStats.unshift({ label: 'ব্রয়লার বাচ্চা', value: `৳${fmt(Math.min(...broiler))}–${fmt(Math.max(...broiler))}` });

  const med = readyRates.map((r) => num(r.broilerMedium)).filter((n) => n > 0);
  const egg = readyRates.map((r) => num(r.eggBrown)).filter((n) => n > 0);
  const readyStats = [];
  if (med.length) readyStats.push({ label: 'ব্রয়লার (গড়/কেজি)', value: `৳${fmt(avg(med))}` });
  if (egg.length) readyStats.push({ label: 'ডিম (গড়/পিস)', value: `৳${fmt(avg(egg), 2)}` });

  return (
    <section aria-label="হোম" className="grid gap-4 sm:grid-cols-2">
      <Card icon="🐣" title="বাচ্চার দর" sub="ব্রয়লার, কালার, সোনালী ও লেয়ার বাচ্চার আজকের রেট" tone="bg-emerald-50 border-emerald-200" stats={docStats} cta="বাচ্চার রেট দেখুন" onClick={() => onGo('doc')} />
      <Card icon="🍗" title="রেডি মুরগি ও ডিম" sub="জেলা অনুযায়ী রেডি মুরগি ও ডিমের রেট, ছবিসহ" tone="bg-amber-50 border-amber-200" stats={readyStats} cta="রেডি রেট দেখুন" onClick={() => onGo('ready')} />
      <Card icon="🛒" title="বিক্রির বাজার" sub="খামারিদের বিজ্ঞাপন — বিনা লগইনে কিনুন বা বিক্রি করুন" tone="bg-sky-50 border-sky-200" stats={[]} cta="বাজারে যান" onClick={() => onGo('market')} />
      <Card icon="📚" title="বই" sub="খামার পালনের বই, বিনামূল্যে পিডিএফ ডাউনলোড" tone="bg-violet-50 border-violet-200" stats={[]} cta="বই দেখুন" onClick={() => onGo('books')} />
    </section>
  );
}
