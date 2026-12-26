import { adminFailed, adminLocked, handleAdminLogin, isAdminConfigured, isTwoFactorOn, issueGoogleToken, noStore, parseBody, requireAdmin } from './_lib.js';
import { addGoogleAdmin, googleAdmins, isGoogleAdmin, removeGoogleAdmin } from './_adminGoogle.js';
import { authProfile } from './_dirlib.js';

// GET  -> { configured, twofa }   (public: lets the UI show setup instructions)
// POST -> password in `x-admin-key` (+ `code` in the body when 2-step verification is on) -> { token? }
// POST {action:'google', id, auth}  the app's Google profile -> { token } when that account is on the admin list
// POST {action:'gmail', do:'list'|'add'|'del', email|id}   (password session only) the admin list itself
export default async function handler(req, res) {
  noStore(res);

  if (req.method === 'GET') {
    return res.status(200).json({ success: true, configured: isAdminConfigured(), twofa: isTwoFactorOn() });
  }

  if (req.method === 'POST') {
    const body = parseBody(req) || {};
    try {
      if (body.action === 'google') {
        if (!isAdminConfigured()) return res.status(503).json({ success: false, error: 'not configured' });
        if (adminLocked(req)) return res.status(429).json({ success: false, error: 'অনেকবার চেষ্টা হয়েছে, ১৫ মিনিট পরে আবার চেষ্টা করুন' });
        if (!(await isGoogleAdmin(body.id)) || !(await authProfile(body.id, body.auth))) { adminFailed(req); return res.status(403).json({ success: false, error: 'এই জিমেইলে অ্যাডমিন অনুমতি নেই' }); }
        return res.status(200).json({ success: true, token: issueGoogleToken(body.id) });
      }
      if (body.action === 'gmail') {
        if (!(await requireAdmin(req, res, { google: false }))) return;
        const r = body.do === 'add' ? await addGoogleAdmin(body.email) : body.do === 'del' ? await removeGoogleAdmin(String(body.id || '')) : { list: await googleAdmins(true) };
        return r.error ? res.status(400).json({ success: false, error: r.error }) : res.status(200).json({ success: true, list: r.list });
      }
      return await handleAdminLogin(req, res, body);
    } catch (err) {
      console.error('admin login failed', err);
      return res.status(500).json({ success: false, error: 'সার্ভারে সাময়িক সমস্যা, আবার চেষ্টা করুন' });
    }
  }

  return res.status(405).json({ success: false, error: 'Method not allowed' });
}
