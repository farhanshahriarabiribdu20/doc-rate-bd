import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary><App /></ErrorBoundary>
  </StrictMode>,
)

// Visitors who came from the farmer app (/app?...&from=app) get a button back to it (iPhone has no back button).
try {
  if (new URLSearchParams(window.location.search).get('from') === 'app') sessionStorage.setItem('fn_from_app', '1');
  if (sessionStorage.getItem('fn_from_app') === '1' && !document.getElementById('fn-back-app')) {
    const a = document.createElement('a');
    a.id = 'fn-back-app';
    a.href = '/app';
    a.textContent = '‹ অ্যাপে ফিরুন';
    a.style.cssText = 'position:fixed;left:10px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:45;background:#0f5223;color:#fff;border:2px solid #fff;border-radius:999px;padding:10px 14px;font-weight:700;font-size:14px;box-shadow:0 4px 14px rgba(0,0,0,.35);text-decoration:none';
    document.body.appendChild(a);
  }
} catch { /* storage unavailable: the button is only a shortcut */ }

// Offline support (installable app). Production only, so local dev is never cached.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* not critical */ });
  });
}
