// Red "নতুন" chip shown on anything added or updated in the last 2 days (same look as the tab badge).
export const NEW_FOR_MS = 2 * 24 * 3600 * 1000;
export const isNew = (t) => { const n = Number(t) || 0; return n > 0 && Date.now() - n < NEW_FOR_MS; };

export default function NewBadge({ t, className = '' }) {
  if (!isNew(t)) return null;
  return <span className={`inline-flex items-center px-1.5 rounded-full bg-red-600 text-white text-[10px] font-black leading-4 shadow align-middle ${className}`}>নতুন</span>;
}
