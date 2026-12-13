"use client";

import { useEffect, useState, type FormEvent } from "react";
import { uploadManagedImage } from "../lib/imageUpload";
import { adminConfirm } from "./adminDialog";
import styles from "./supporting-foundations-manager.module.css";

type Card = { id?: string; name: string; logo: string; role: "sponsor" | "donor"; published: boolean };
const emptyCard: Card = { name: "", logo: "", role: "sponsor", published: true };
const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
const path = "/api/admin/supporting-foundations";
const token = () => sessionStorage.getItem("deenislam_admin_token") || "";

async function request(signal?: AbortSignal, card?: Card) {
  const url = api + path + (card?.id ? "/" + encodeURIComponent(card.id) : "");
  const response = await fetch(url, {
    method: card ? (card.id ? "PUT" : "POST") : "GET",
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: card ? JSON.stringify(card) : undefined,
    signal,
  });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 404 && !payload.message) {
    throw new Error("The API server is running an older version. Supporting Foundations is unavailable until the API is updated.");
  }
  if (!response.ok) throw new Error(payload.message || "Unable to access supporting foundations.");
  return { data: payload.data, queued: response.status === 202 };
}

export default function SupportingFoundationsManager() {
  const [cards, setCards] = useState<Card[] | null>(null);
  const [draft, setDraft] = useState<Card>(emptyCard);
  const [file, setFile] = useState<File | null>(null);
  const [fileVersion, setFileVersion] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    request(controller.signal).then(result => setCards(result.data)).catch(error => {
      if (!controller.signal.aborted) setError(error.message);
    });
    return () => controller.abort();
  }, [loadAttempt]);

  function edit(card: Card) {
    setDraft(card);
    setFile(null);
    setFileVersion(version => version + 1);
    setError("");
    setStatus("");
  }

  async function remove(card: Card) {
    if (!card.id || saving || !await adminConfirm(`Delete “${card.name}”? Its card and any uploaded logo used only by this card will be removed.`)) return;
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const response = await fetch(api + path + "/" + encodeURIComponent(card.id), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token()}` },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message || "Unable to delete the foundation card.");
      setCards(current => current?.filter(item => item.id !== card.id) ?? null);
      if (draft.id === card.id) edit(emptyCard);
      setStatus("Foundation deleted.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to delete the foundation card.");
    } finally {
      setSaving(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!cards || saving) return;
    setError("");
    setStatus("");
    if (!file && !draft.logo.trim()) {
      setError("Upload a logo or enter its image URL.");
      return;
    }
    setSaving(true);
    try {
      let card = draft;
      if (file) {
        const image = await uploadManagedImage(api, token(), file, path + "/logo-upload");
        card = { ...draft, logo: image.publicUrl };
        setDraft(card);
        setFile(null);
        setFileVersion(version => version + 1);
      }
      const result = await request(undefined, card);
      if (result.queued) {
        edit(emptyCard);
        setStatus("Request sent for Super Admin approval.");
        window.postMessage("deen-content-requests-updated", window.location.origin);
        return;
      }
      const saved: Card = result.data;
      setCards(card.id ? cards.map(item => item.id === card.id ? saved : item) : [...cards, saved]);
      edit(saved);
      setStatus(saved.published ? "Saved and visible on the homepage." : "Saved and hidden from the homepage.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save the foundation card.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className={styles.manager} aria-labelledby="foundations-manager-title">
      <div className={styles.header}>
        <h2 id="foundations-manager-title">Supporting Foundations</h2>
        <button type="button" disabled={!cards || saving} onClick={() => edit(emptyCard)}>Add foundation</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {error && !cards && (
        <button type="button" onClick={() => { setError(""); setLoadAttempt(attempt => attempt + 1); }}>Retry</button>
      )}
      {status && <p role="status">{status}</p>}
      {!cards ? (!error && <p role="status">Loading foundations…</p>) : (
        <div className={styles.columns}>
          <form onSubmit={save}>
            <fieldset disabled={saving}>
              <legend>{draft.id ? "Edit foundation" : "New foundation"}</legend>
              <label>Foundation name<input required maxLength={120} value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label>
              <label>Support type
                <select value={draft.role} onChange={event => setDraft({ ...draft, role: event.target.value === "donor" ? "donor" : "sponsor" })}>
                  <option value="sponsor">Sponsor</option>
                  <option value="donor">Donor</option>
                </select>
              </label>
              <label>Upload logo<input key={fileVersion} type="file" accept="image/*" onChange={event => setFile(event.target.files?.[0] || null)} /><small>Images are converted to WebP when saved.</small></label>
              <label>Logo URL<input type="url" maxLength={2048} value={draft.logo} onChange={event => setDraft({ ...draft, logo: event.target.value })} /></label>
              <label className={styles.checkbox}><input type="checkbox" checked={draft.published} onChange={event => setDraft({ ...draft, published: event.target.checked })} /> Show on homepage</label>
              <button type="submit">{saving ? "Saving…" : "Save foundation"}</button>
            </fieldset>
          </form>
          <div>
            <h3>Saved foundations</h3>
            {cards.length ? (
              <ul className={styles.list}>
                {cards.map(card => (
                  <li key={card.id}>
                    <img src={card.logo} width={52} height={52} alt="" />
                    <div><strong>{card.name}</strong><small>{card.role === "donor" ? "Donor" : "Sponsor"} · {card.published ? "Visible" : "Hidden"}</small></div>
                    <button type="button" disabled={saving} onClick={() => edit(card)} aria-label={`Edit ${card.name}`}>Edit</button>
                    <button type="button" className={styles.deleteButton} disabled={saving} onClick={() => void remove(card)} aria-label={`Delete ${card.name}`}>Delete</button>
                  </li>
                ))}
              </ul>
            ) : <p>No foundations yet.</p>}
          </div>
        </div>
      )}
    </section>
  );
}
