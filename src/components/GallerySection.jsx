import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import FollowGateModal, { FOLLOW_KEY, downloadPicture } from './FollowGateModal';
import { YOUTUBE_URL, FB_PAGE_URL } from '../data/links';

/**
 * Rate pictures the admin uploaded (rate charts, price lists, photos). `kind` = 'doc' | 'ready' picks
 * the pictures meant for that tab (pictures marked "both" show everywhere).
 */
export default function GallerySection({ images, kind, lang, settings, emptyNote = '' }) {
  const bn = lang === 'bn';
  const fmt = (ms) => { try { return new Intl.DateTimeFormat('bn-BD', { dateStyle: 'long', timeZone: 'Asia/Dhaka' }).format(new Date(ms)); } catch { return ''; } };
  // every picture always carries a title, so people know what it is even when no caption was typed
  const titleOf = (img) => img.caption || (bn ? 'রেট চার্ট' : 'Rate chart');
  const [open, setOpen] = useState(-1);
  const [zoom, setZoom] = useState(false); // lightbox: tap the picture to see it at full size and scroll around
  const [gateFor, setGateFor] = useState(null); // picture waiting for the follow confirmation
  const requestDownload = (img) => {
    let ok = false;
    try { ok = localStorage.getItem(FOLLOW_KEY) === '1'; } catch { /* ignore */ }
    if (ok) downloadPicture(img.url, `fosholnexa-${img.id}.jpg`);
    else setGateFor(img);
  };
  const shown = (images || []).filter((i) => i.target === 'all' || i.target === kind);

  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setZoom(false); setOpen((i) => (i + 1) % shown.length);
      if (e.key === 'ArrowLeft') setZoom(false); setOpen((i) => (i - 1 + shown.length) % shown.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, shown.length]);

  if (!shown.length) {
    return emptyNote ? <section className="bg-white border border-dashed border-slate-300 rounded-3xl p-5 text-center text-sm font-bold text-slate-600">📸 {emptyNote}</section> : null;
  }
  const cur = open >= 0 ? shown[open] : null;

  return (
    <section className="bg-white border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xs">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xl">📸</span>
        <h3 className="font-black text-slate-900 text-base sm:text-lg">{bn ? 'রেট চার্ট ও ছবি' : 'Rate charts & pictures'}</h3>
        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black">{shown.length}</span>
      </div>

      {/* rate charts are read, not glanced at: one big picture per row on phones, two on wide screens, never cropped */}
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        {shown.map((img, idx) => (
          <div key={img.id} className="group bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-emerald-300 transition flex flex-col">
          <button onClick={() => { setZoom(false); setOpen(idx); }} className="text-left cursor-zoom-in flex-1">
            <div className="relative bg-slate-50">
              <img src={img.url} alt={titleOf(img)} loading={idx === 0 ? 'eager' : 'lazy'} fetchpriority={idx === 0 ? 'high' : 'auto'} decoding="async" className="block w-full h-auto" />
              <span className="absolute bottom-2 right-2 px-2 py-1 rounded-lg bg-black/60 text-white text-[11px] font-black">🔍 {bn ? 'বড় করে দেখুন' : 'Tap to enlarge'}</span>
            </div>
            <div className="px-3 py-2.5 border-t border-slate-100">
              <p className="text-sm sm:text-base font-black text-slate-800 leading-snug line-clamp-2">{titleOf(img)}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">📅 {fmt(img.createdAt)}</p>
            </div>
          </button>
          <div className="px-3 pb-3">
            <button onClick={() => requestDownload(img)} className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer">
              <Download className="w-4 h-4" /> {bn ? 'ডাউনলোড' : 'Download'}
            </button>
          </div>
          </div>
        ))}
      </div>

      {cur && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-3" onClick={() => setOpen(-1)}>
          <button onClick={() => setOpen(-1)} aria-label="Close" className="absolute top-3 right-3 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"><X className="w-6 h-6" /></button>
          {shown.length > 1 && (
            <>
              <button onClick={(e) => { e.stopPropagation(); setZoom(false); setOpen((i) => (i - 1 + shown.length) % shown.length); }} aria-label="Previous" className="absolute left-2 sm:left-5 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"><ChevronLeft className="w-6 h-6" /></button>
              <button onClick={(e) => { e.stopPropagation(); setZoom(false); setOpen((i) => (i + 1) % shown.length); }} aria-label="Next" className="absolute right-2 sm:right-5 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white cursor-pointer"><ChevronRight className="w-6 h-6" /></button>
            </>
          )}
          <figure className="w-full max-w-6xl max-h-full flex flex-col items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <div className={`w-full rounded-xl ${zoom ? 'max-h-[80vh] overflow-auto' : 'flex justify-center'}`}>
              <img
                src={cur.url}
                alt={titleOf(cur)}
                onClick={() => setZoom((z) => !z)}
                className={zoom ? 'max-w-none w-[220%] sm:w-auto cursor-zoom-out' : 'max-h-[80vh] max-w-full rounded-xl shadow-2xl object-contain cursor-zoom-in'}
              />
            </div>
            <span className="text-[11px] text-white/70 font-bold">{zoom ? (bn ? 'আবার চাপলে আগের মাপে' : 'Tap again to fit') : (bn ? 'ছবিতে চাপলে আরও বড় হবে' : 'Tap the picture to zoom')}</span>
            <figcaption className="text-white text-center">
              <span className="block text-sm sm:text-base font-black">{titleOf(cur)}</span>
              <span className="block text-xs text-white/70">📅 {fmt(cur.createdAt)}</span>
            </figcaption>
            <button onClick={() => requestDownload(cur)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm cursor-pointer">
              <Download className="w-4 h-4" /> {bn ? 'ডাউনলোড' : 'Download'}
            </button>
          </figure>
        </div>
      )}
      {gateFor && (
        <FollowGateModal
          image={gateFor}
          youtubeUrl={settings?.youtubeUrl || YOUTUBE_URL}
          facebookUrl={settings?.followFbUrl || FB_PAGE_URL}
          onClose={() => setGateFor(null)}
        />
      )}
    </section>
  );
}
