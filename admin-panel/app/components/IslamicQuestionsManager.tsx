"use client";

import { useEffect, useState, type FormEvent } from "react";
import styles from "./supporting-foundations-manager.module.css";

type Question = {
  id: string; question: string; answer: string; createdAt: string; published: boolean;
  publicQuestion: string; publicAnswer: string; revision: number;
};
const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "") + "/api/admin/islamic-questions";

async function request(path = "", init?: RequestInit) {
  const response = await fetch(api + path, {
    ...init, cache: "no-store",
    headers: {
      Authorization: "Bearer " + (sessionStorage.getItem("deenislam_admin_token") || ""),
      "Content-Type": "application/json",
    },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(result.message || "Unable to access Islamic Questions.");
  return result;
}

export function IslamicQuestionsManager() {
  const [items, setItems] = useState<Question[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [editing, setEditing] = useState<Question | null>(null);
  const [anonymized, setAnonymized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    request("", { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) { setItems(result.data); setNext(result.next); }
    }).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refresh]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const result = await request("/" + encodeURIComponent(editing.id), {
        method: "PATCH", body: JSON.stringify({ ...editing, anonymized }),
      });
      setItems(current => current.map(row => row.id === editing.id ? result.data : row));
      setEditing(result.data);
      setMessage(result.data.published ? "Private reply saved and anonymous copy published." : "Private reply saved.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save the reply.");
    } finally { setSaving(false); }
  }

  async function more() {
    if (!next || loading) return;
    setLoading(true);
    try {
      const result = await request("?before=" + encodeURIComponent(next));
      setItems(current => [...current, ...result.data]);
      setNext(result.next);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to load more questions.");
    } finally { setLoading(false); }
  }

  return <section className={styles.manager} aria-labelledby="questions-admin-title">
    <div className={styles.header}>
      <h2 id="questions-admin-title">Islamic Questions</h2>
      <button type="button" disabled={loading || saving} onClick={() => { setError(""); setRefresh(value => value + 1); }}>Refresh</button>
    </div>
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
    <div className={styles.columns}>
      <div>
        {loading && <p role="status">Loading questions…</p>}
        {!loading && !items.length && <p>No questions submitted.</p>}
        <ul className={styles.list}>
          {items.map(row => <li key={row.id}>
            <div><strong>{row.question}</strong><small>{row.published ? "Published" : row.answer ? "Answered privately" : "Awaiting reply"}</small></div>
            <button type="button" disabled={saving} onClick={() => { setEditing(row); setAnonymized(row.published); setError(""); setMessage(""); }}>Review</button>
          </li>)}
        </ul>
        {next && <button type="button" disabled={loading} onClick={() => void more()}>Load more</button>}
      </div>
      {editing && <form onSubmit={save}>
        <fieldset disabled={saving}>
          <legend>Reply and publication</legend>
          <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{editing.question}</p>
          <label>Private reply<textarea required maxLength={12000} value={editing.answer} onChange={event => setEditing({ ...editing, answer: event.target.value })} /></label>
          <label className={styles.checkbox}><input type="checkbox" checked={editing.published} onChange={event => setEditing({ ...editing, published: event.target.checked })} /> Publish an anonymous copy</label>
          {editing.published && <>
            <label>Public question<textarea required maxLength={4000} value={editing.publicQuestion} onChange={event => { setAnonymized(false); setEditing({ ...editing, publicQuestion: event.target.value }); }} /></label>
            <label>Public answer<textarea required maxLength={12000} value={editing.publicAnswer} onChange={event => { setAnonymized(false); setEditing({ ...editing, publicAnswer: event.target.value }); }} /></label>
            <label className={styles.checkbox}><input type="checkbox" required checked={anonymized} onChange={event => setAnonymized(event.target.checked)} /> I removed names, contact details and other identifying information.</label>
          </>}
          <button type="submit">{saving ? "Saving…" : "Save reply"}</button>
        </fieldset>
      </form>}
    </div>
  </section>;
}
