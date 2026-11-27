const retentionMs = 3 * 24 * 60 * 60 * 1000;

export function readLocalDraft<T>(key: string, timeField: 'savedAt' | 'timestamp'): T | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  const draft = JSON.parse(raw);
  const savedAt = draft?.[timeField];
  if (typeof savedAt !== 'number' || !Number.isFinite(savedAt) || Date.now() - savedAt >= retentionMs) {
    if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
    return null;
  }
  return draft;
}

export function purgeExpiredLocalDrafts() {
  for (const key of Object.keys(localStorage)) {
    const field = key.startsWith('deen-book-draft:v1:') ? 'savedAt'
      : key.startsWith('deen-section-draft:v1:') ? 'timestamp' : null;
    if (!field) continue;
    try { readLocalDraft(key, field); } catch { /* Leave unavailable or unreadable entries untouched. */ }
  }
}
