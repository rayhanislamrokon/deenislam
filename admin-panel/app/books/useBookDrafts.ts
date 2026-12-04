"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { purgeExpiredLocalDrafts, readLocalDraft } from "../lib/draftRetention";

type BookDraft<T> = { key: string; savedAt: number; form: T };
type DraftForm = { slug?: string; title?: string; category?: string };
const draftSaveDelay = 450;

function accountScope(token: string, api: string) {
  try {
    const body = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    const owner = body.email || body.sub;
    return owner ? "deen-book-draft:v1:" + encodeURIComponent(api.replace(/\/$/, "")) + ":" + encodeURIComponent(String(owner).toLowerCase()) + ":" : "";
  } catch {
    return "";
  }
}

export function useBookDrafts<T extends DraftForm>(
  form: T, token: string, api: string, enabled: boolean, onStored: () => void,
) {
  const scope = accountScope(token, api);
  const [initialBaseline] = useState(() => JSON.stringify(form));
  const baseline = useRef(initialBaseline);
  const activeScope = useRef(scope);
  const latest = useRef(form);
  const lastStored = useRef("");
  const pending = useRef<{ form: T; save: () => void } | null>(null);
  const [drafts, setDrafts] = useState<BookDraft<T>[]>([]);
  const [error, setError] = useState("");
  const keyFor = (value: T) => scope + (value.slug ? "book:" + value.slug : "new:" + (value.category || "Books"));

  useEffect(() => {
    if (!scope || !enabled) return;
    function read() {
      try {
        purgeExpiredLocalDrafts();
        const found: BookDraft<T>[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (!key?.startsWith(scope)) continue;
          try {
            const draft = readLocalDraft<BookDraft<T>>(key, "savedAt");
            if (draft?.form && typeof draft.savedAt === "number") found.push({ ...draft, key });
          } catch {
            // Leave unreadable drafts untouched.
          }
        }
        setDrafts(found.sort((a, b) => b.savedAt - a.savedAt));
      } catch {
        setError("Browser storage is unavailable. Use Save Book to keep your changes.");
      }
    }
    const timer = window.setTimeout(read, 0);
    const cleanup = window.setInterval(read, 60_000);
    window.addEventListener("storage", read);
    return () => { window.clearTimeout(timer); window.clearInterval(cleanup); window.removeEventListener("storage", read); };
  }, [enabled, scope]);

  useLayoutEffect(() => {
    latest.current = form;
  }, [form]);

  useEffect(() => {
    if (activeScope.current !== scope) {
      activeScope.current = scope;
      baseline.current = JSON.stringify(form);
      lastStored.current = "";
    }
    if (!enabled || !scope) return;
    const key = scope + (form.slug ? "book:" + form.slug : "new:" + (form.category || "Books"));
    const job = {
      form,
      save() {
        if (pending.current !== job) return;
        pending.current = null;
        const serialized = JSON.stringify(form);
        const signature = key + serialized;
        if (serialized === baseline.current || signature === lastStored.current) return;
        const draft = { key, form, savedAt: Date.now() };
        try {
          localStorage.setItem(key, JSON.stringify(draft));
          lastStored.current = signature;
          onStored();
          setError("");
          setDrafts(current => [draft, ...current.filter(item => item.key !== key)]);
        } catch {
          setError("The browser could not autosave this draft. Use Save Book to keep your changes.");
        }
      },
    };
    pending.current = job;
    const timer = window.setTimeout(job.save, draftSaveDelay);
    return () => window.clearTimeout(timer);
  }, [enabled, form, onStored, scope]);

  useEffect(() => {
    if (!enabled || !scope) return;
    const flush = () => pending.current?.save();
    const onHidden = () => { if (document.hidden) flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHidden);
      flush();
    };
  }, [enabled, scope]);

  function markClean(next: T) {
    pending.current = null;
    baseline.current = JSON.stringify(next);
    lastStored.current = "";
  }
  function remove(snapshot: T) {
    if (!scope) return;
    if (pending.current?.form === snapshot) pending.current.save();
    const key = keyFor(snapshot);
    try {
      const stored = JSON.parse(localStorage.getItem(key) || "null");
      if (stored && JSON.stringify(stored.form) !== JSON.stringify(snapshot)) return;
      localStorage.removeItem(key);
      setDrafts(current => current.filter(item => item.key !== key));
    } catch {
      setError("The saved local draft could not be cleared.");
    }
  }

  function getCurrentDraft() {
    if (!scope) return null;
    try {
      const key = keyFor(form);
      const draft = readLocalDraft<BookDraft<T>>(key, "savedAt");
      if (!draft) setDrafts(current => current.filter(item => item.key !== key));
      return draft;
    } catch {
      setError("The local draft could not be restored.");
      return null;
    }
  }

  return { getCurrentDraft, currentDraft: scope ? drafts.find(draft => draft.key === keyFor(form)) : undefined, error, markClean, remove, latest };
}
