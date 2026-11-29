const adminHeaders = (key) => ({ 'Content-Type': 'application/json', 'x-admin-key': key });

export async function fetchFeeds() {
  try {
    const res = await fetch('/api/gallery?feed=1');
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json.feeds) ? json.feeds : [];
    list.updatedAt = Number(json.updatedAt) || 0; // when the admin last saved the list
    return list;
  } catch { return []; }
}

export async function saveFeeds(key, feeds) {
  try {
    const res = await fetch('/api/gallery?feed=1', { method: 'POST', headers: adminHeaders(key), body: JSON.stringify({ feeds }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) return { ok: false, error: json.error || 'সেভ হয়নি' };
    return { ok: true, feeds: json.feeds };
  } catch { return { ok: false, error: 'নেটওয়ার্ক সমস্যা' }; }
}
