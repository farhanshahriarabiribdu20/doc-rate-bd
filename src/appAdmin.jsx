// The admin panel inside the farmer app: opened by app-src/admin.js in a frame (/fn-admin.html). Same App and AdminModal as the website, but only the panel is drawn:
// no visitor counting, no service worker, no AdSense (Google does not allow it in an app). Without a Google profile that the server accepts nothing is shown.
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

const native = window.FNApp;
if (native) {
  // the phone app has no web clipboard, no file downloads by link, and tel: / WhatsApp links must leave the frame
  try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t) => { native.copy(String(t)); return Promise.resolve(); } } }); } catch { /* keep the browser's own */ }
  const click = HTMLAnchorElement.prototype.click;
  const outside = (a) => /^(tel|mailto|sms|whatsapp):/i.test(a.href) || (/^https?:/i.test(a.href) && a.origin !== window.location.origin);
  const saveLink = async (a) => {
    try {
      const blob = await (await fetch(a.href)).blob();
      const type = /json/.test(blob.type) ? 'application/json' : blob.type.split(';')[0];
      const r = new FileReader();
      r.onload = () => native.save(a.download || 'fosholnexa', type, String(r.result).split(',')[1] || '');
      r.readAsDataURL(blob);
    } catch (err) { console.error('save failed', err); }
  };
  HTMLAnchorElement.prototype.click = function patched() {
    if (this.hasAttribute('download') && /^(blob|data):/.test(this.href)) { saveLink(this); return; }
    if (outside(this)) { window.top.location.href = this.href; return; }
    click.call(this);
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href]');
    if (a && outside(a)) { e.preventDefault(); window.top.location.href = a.href; }
  }, true);
  window.open = (u) => { if (u) window.top.location.href = u; return null; };
}

createRoot(document.getElementById('root')).render(<ErrorBoundary><App appAdmin /></ErrorBoundary>);
