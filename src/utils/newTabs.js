import { useEffect, useState } from 'react';
import { fetchBooks } from '../services/api';
import { latestSiteUpdate } from '../data/siteUpdates';

// Which tabs got something new since this browser last opened them (no writes: reads only, all edge cached).
// doc/ready = newest rate picture, books = newest book, market = newest ad.
const KEY = 'fn_seen_tabs';
const FIRST_VISIT_WINDOW = 24 * 3600 * 1000; // a first-time visitor sees the blink for things added in the last day

const readSeen = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { return {}; } };
const writeSeen = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } };

export function useNewTabs(activeTab, gallery, feedUpdatedAt = 0) {
  const [latest, setLatest] = useState(() => ({ home: latestSiteUpdate() }));
  const [seen, setSeen] = useState(readSeen);

  useEffect(() => {
    fetchBooks().then((b) => {
      const t = Math.max(0, ...(b?.books || []).map((x) => Number(x.createdAt) || 0));
      if (t) setLatest((l) => ({ ...l, books: t }));
    });
    fetch('/api/market?latest=1', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.latest) setLatest((l) => ({ ...l, market: Number(d.latest) })); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const pick = (kind) => Math.max(0, ...(gallery || []).filter((g) => g.target === kind || g.target === 'all').map((g) => Number(g.createdAt) || 0));
    setLatest((l) => ({ ...l, doc: Math.max(pick('doc'), Number(feedUpdatedAt) || 0), ready: pick('ready') }));
  }, [gallery, feedUpdatedAt]);

  // opening a tab marks it as seen
  useEffect(() => {
    if (!activeTab) return;
    setSeen((s) => { const n = { ...s, [activeTab]: Date.now() }; writeSeen(n); return n; });
  }, [activeTab]);

  const now = Date.now();
  const out = new Set();
  for (const [tab, t] of Object.entries(latest)) {
    if (!t || tab === activeTab) continue;
    const last = seen[tab];
    if (last ? t > last : now - t < FIRST_VISIT_WINDOW) out.add(tab);
  }
  return out;
}
