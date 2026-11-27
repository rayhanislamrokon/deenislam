"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { commitRichTextUploads } from "../islamic-lifestyle/RichTextEditor";

import { purgeExpiredLocalDrafts, readLocalDraft } from "../lib/draftRetention";

type SectionDraft<T> = { form: T; timestamp: number };

function draftKey(section: string) {
  try {
    const token = sessionStorage.getItem("deenislam_admin_token") || "";
    const claims = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const owner = claims.email || claims.sub;
    return owner ? "deen-section-draft:v1:" + encodeURIComponent(String(owner).toLowerCase()) + ":" + section : "";
  } catch {
    return "";
  }
}

export function useSectionDraft<T>(form: T, restoreForm: (value: T) => void, section: string) {
  const [key, setKey] = useState("");
  const [stored, setStored] = useState<{ key: string; timestamp: number }>();
  const [error, setError] = useState("");
  const changed = useRef("");
  const markChanged = () => { changed.current = draftKey(section); };

  useEffect(() => {
    const read = () => {
      const activeKey = draftKey(section);
      setKey(activeKey);
      if (!activeKey) return;
      try {
        purgeExpiredLocalDrafts();
        const draft = readLocalDraft<SectionDraft<T>>(activeKey, "timestamp");
        setStored(draft ? { key: activeKey, timestamp: draft.timestamp } : undefined);
      } catch {
        setError("Browser draft storage is unavailable.");
      }
    };
    const timer = window.setTimeout(read, 0);
    const cleanup = window.setInterval(read, 60_000);
    window.addEventListener("storage", read); window.addEventListener("deenislam-admin-session", read);
    return () => { window.clearTimeout(timer); window.clearInterval(cleanup); window.removeEventListener("storage", read); window.removeEventListener("deenislam-admin-session", read); };
  }, [section]);

  useLayoutEffect(() => {
    if (!changed.current) return;
    const ownerKey = changed.current;
    changed.current = "";
    const activeKey = draftKey(section);
    if (!activeKey || ownerKey !== activeKey) return;
    try {
      const timestamp = Date.now();
      localStorage.setItem(activeKey, JSON.stringify({ form, timestamp }));
      commitRichTextUploads();
      queueMicrotask(() => { setStored({ key: activeKey, timestamp }); setError(""); });
    } catch {
      queueMicrotask(() => setError("Draft could not be saved on this device. Use the Save button."));
    }
  }, [form, section]);

  function restore() {
    const activeKey = draftKey(section);
    if (!activeKey || activeKey !== key) return;
    try {
      const draft = readLocalDraft<SectionDraft<T>>(activeKey, "timestamp");
      if (draft) restoreForm(draft.form);
      else setStored(undefined);
    } catch {
      setError("This browser draft could not be restored.");
    }
  }

  function clearSaved(value: T) {
    const activeKey = draftKey(section);
    if (!activeKey || activeKey !== key) return;
    try {
      const draft = readLocalDraft<SectionDraft<T>>(activeKey, "timestamp");
      if (draft && JSON.stringify(draft.form) === JSON.stringify(value)) discard();
    } catch {
      setError("The saved draft could not be cleared.");
    }
  }

  function discard() {
    const activeKey = draftKey(section);
    if (!activeKey || activeKey !== key) return;
    try {
      localStorage.removeItem(activeKey);
      setStored(undefined);
      setError("");
    } catch {
      setError("This browser draft could not be removed.");
    }
  }

  return { timestamp: stored?.key === key && key.endsWith(":" + section) ? stored.timestamp : undefined, error, restore, discard, markChanged, clearSaved };
}

export function SectionDraftControls({ draft }: { draft: Pick<ReturnType<typeof useSectionDraft>, "timestamp" | "error" | "restore" | "discard"> }) {
  return <>
    {draft.error && <span role="status">{draft.error}</span>}
    <button type="button" disabled={!draft.timestamp} onClick={draft.restore}>Restore draft</button>
  </>;
}
