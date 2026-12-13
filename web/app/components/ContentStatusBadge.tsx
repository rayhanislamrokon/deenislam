"use client";

import { useEffect, useSyncExternalStore } from "react";

export type ContentDates = {
  createdAt?: string;
  updatedAt?: string;
};

const badgeLifetime = 7 * 24 * 60 * 60 * 1000;
const seenChange = "deen-content-status-seen";
const seenInTab = new Set<string>();

function subscribeToSeen(listener: () => void) {
  window.addEventListener(seenChange, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(seenChange, listener);
    window.removeEventListener("storage", listener);
  };
}

export function ContentStatusBadge({ item, existing = false, now = Date.now(), contentKey, reading = false }: {
  item: ContentDates;
  existing?: boolean;
  now?: number;
  contentKey?: string;
  reading?: boolean;
}) {
  const created = Date.parse(item.createdAt ?? "");
  const updated = Date.parse(item.updatedAt ?? "");
  const storageKey = contentKey && Number.isFinite(updated) ? `deen-content-seen:${contentKey}` : "";
  const version = String(updated);
  const eligible = Number.isFinite(updated) && updated <= now && now - updated < badgeLifetime &&
    (existing || (Number.isFinite(created) && created - updated < 1000));
  const seen = useSyncExternalStore(subscribeToSeen, () => {
    if (!storageKey) return false;
    if (seenInTab.has(`${storageKey}:${version}`)) return true;
    try { return localStorage.getItem(storageKey) === version; } catch { return false; }
  }, () => false);

  useEffect(() => {
    if (!reading || !storageKey || seen || !eligible) return;
    let timer: number | undefined;
    let started: number | undefined;
    let remaining = 10_000;
    function onVisibilityChange() {
      window.clearTimeout(timer);
      if (started !== undefined) remaining = Math.max(0, remaining - (performance.now() - started));
      started = undefined;
      if (document.visibilityState !== "visible") return;
      started = performance.now();
      timer = window.setTimeout(() => {
        if (document.visibilityState !== "visible") return;
        seenInTab.add(`${storageKey}:${version}`);
        try { localStorage.setItem(storageKey, version); } catch {}
        window.dispatchEvent(new Event(seenChange));
      }, remaining);
    }
    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [reading, storageKey, seen, version, eligible]);

  if (seen || !eligible) return null;

  // Some legacy creation routes generated the two timestamps separately.
  const status = existing || updated - created >= 1000 ? "updated" : "new";
  return <span className={`content-status-badge content-status-${status}`}>{status === "new" ? "New" : "Updated"}</span>;
}
