import React, { useEffect, useState } from 'react';
import { Download, BookOpen } from 'lucide-react';
import FollowGateModal, { FOLLOW_KEY, downloadPicture } from './FollowGateModal';
import { fetchBooks, countBookDownload } from '../services/api';
import { YOUTUBE_URL, FB_PAGE_URL } from '../data/links';
import NewBadge from './NewBadge';

const bnNum = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
const sizeText = (kb) => (!kb ? '' : kb >= 1024 ? `${bnNum((kb / 1024).toFixed(1))} MB` : `${bnNum(Math.round(kb))} KB`);
const fileName = (title) => `${String(title || 'book').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) || 'book'}.pdf`;

/** Books the admin published. The PDF can be downloaded after the visitor confirms following our Facebook page + YouTube channel. */
export default function BooksSection({ settings, emptyNote = '' }) {
  const [books, setBooks] = useState([]);
  const [paid, setPaid] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [gateFor, setGateFor] = useState(null);
  useEffect(() => { let on = true; fetchBooks().then((r) => { if (on) { if (r) { setBooks(r.books); setPaid(r.paid); } setLoaded(true); } }); return () => { on = false; }; }, []);
  if (!books.length && !paid.length) {
    return emptyNote && loaded ? <section id="books" className="bg-white border border-dashed border-slate-300 rounded-3xl p-6 text-center text-sm font-bold text-slate-600">📚 {emptyNote}</section> : null;
  }

  // each device counts once per book
  const counted = (b) => {
    const key = `fn_bookdl_${b.id}`;
    try { if (localStorage.getItem(key)) return; localStorage.setItem(key, '1'); } catch { /* private mode: count anyway */ }
    countBookDownload(b.id);
    setBooks((list) => list.map((x) => (x.id === b.id ? { ...x, downloads: (Number(x.downloads) || 0) + 1 } : x)));
  };

  const request = (b) => {
    const file = { url: b.pdfUrl, name: fileName(b.title), what: 'বইটি', book: b };
    let ok = false;
    try { ok = localStorage.getItem(FOLLOW_KEY) === '1'; } catch { /* ignore */ }
    if (ok) { downloadPicture(file.url, file.name); counted(b); } else setGateFor(file);
  };

  return (
    <section id="books" className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-6 shadow-xs scroll-mt-40" aria-label="আমাদের বই">
      <div className="flex items-center gap-2 mb-4">
        <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center"><BookOpen className="w-5 h-5" /></span>
        <div>
          <h2 className="font-black text-slate-900 text-base sm:text-lg leading-tight">📚 আমাদের বই</h2>
          <p className="text-[11px] sm:text-xs text-slate-500 font-semibold">{paid.length ? 'পেইড ও ফ্রি বই' : 'বিনামূল্যে পিডিএফ ডাউনলোড করুন'}</p>
        </div>
      </div>
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {paid.map((b) => (
          <article key={b.id} className="flex gap-3.5 rounded-2xl border border-amber-300 bg-amber-50/50 p-3 sm:p-4">
            <div className="w-24 sm:w-28 shrink-0 aspect-[3/4] rounded-xl overflow-hidden bg-emerald-100 border border-emerald-200 shadow-md flex items-center justify-center">
              {b.cover || b.smp?.[0] ? <img src={b.cover || b.smp[0]} alt={b.title} loading="lazy" className="w-full h-full object-cover" /> : <BookOpen className="w-8 h-8 text-emerald-700" />}
            </div>
            <div className="min-w-0 flex flex-col flex-1">
              <h3 className="font-black text-slate-900 text-sm sm:text-base leading-snug line-clamp-3"><NewBadge t={b.createdAt} className="mr-1" />{b.title}</h3>
              {b.author && <p className="text-xs font-bold text-emerald-800 mt-0.5">{b.author}</p>}
              {b.desc && <p className="text-xs text-slate-600 mt-1.5 leading-relaxed line-clamp-3">{b.desc}</p>}
              <div className="mt-auto pt-3"><p className="text-lg font-black text-slate-900">৳ {bnNum(b.price)}</p>
                <a href={`/app?pb=${encodeURIComponent(b.id)}`} className="mt-1.5 inline-flex items-center min-h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm">নমুনা দেখুন ও কিনুন</a></div>
            </div>
          </article>
        ))}
        {books.map((b) => (
          <article key={b.id} className="flex gap-3.5 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-emerald-50/40 p-3 sm:p-4">
            <div className="w-24 sm:w-28 shrink-0 aspect-[3/4] rounded-xl overflow-hidden bg-emerald-100 border border-emerald-200 shadow-md flex items-center justify-center">
              {b.cover ? <img src={b.cover} alt={b.title} loading="lazy" className="w-full h-full object-cover" /> : <BookOpen className="w-8 h-8 text-emerald-700" />}
            </div>
            <div className="min-w-0 flex flex-col flex-1">
              <h3 className="font-black text-slate-900 text-sm sm:text-base leading-snug line-clamp-3"><NewBadge t={b.createdAt} className="mr-1" />{b.title}</h3>
              {b.author && <p className="text-xs font-bold text-emerald-800 mt-0.5">✍️ {b.author}</p>}
              {b.desc && <p className="text-xs text-slate-600 mt-1.5 leading-relaxed line-clamp-4">{b.desc}</p>}
              <div className="mt-auto pt-3"><button onClick={() => request(b)} className="self-start inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-sm cursor-pointer active:scale-95 transition">
                <Download className="w-4 h-4" /> পিডিএফ ডাউনলোড {b.pdfKb ? <span className="font-bold opacity-80">({sizeText(b.pdfKb)})</span> : null}
              </button>
              <p className="mt-2 text-xs font-black text-emerald-800">
                {Number(b.downloads) > 0 ? `📥 ${bnNum(b.downloads)} জন ডাউনলোড করেছেন` : '📥 প্রথম ডাউনলোডকারী আপনিই হোন'}
              </p></div>
            </div>
          </article>
        ))}
      </div>
      {gateFor && (
        <FollowGateModal file={gateFor} youtubeUrl={settings?.youtubeUrl || YOUTUBE_URL} facebookUrl={settings?.followFbUrl || FB_PAGE_URL} onClose={(done) => { if (done && gateFor?.book) counted(gateFor.book); setGateFor(null); }} />
      )}
    </section>
  );
}
