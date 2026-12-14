"use client";

import { useEffect, useState, type FormEvent } from "react";
import ImageUploadField from "./ImageUploadField";
import { adminConfirm } from "./adminDialog";
import { uploadManagedImage } from "../lib/imageUpload";
import styles from "./supporting-foundations-manager.module.css";

const animations = { none: "None", fade: "Fade in", zoom: "Zoom in", slide: "Slide up" } as const;
type Animation = keyof typeof animations;
type PopupSettings = { imageUrl: string; imageKey: string; link: string; enabled: boolean; animation: Animation };
const empty: PopupSettings = { imageUrl: "", imageKey: "", link: "", enabled: false, animation: "none" };
const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
const path = "/api/admin/homepage-popup";
const token = () => sessionStorage.getItem("deenislam_admin_token") || "";

async function popupRequest(signal?: AbortSignal, settings?: PopupSettings) {
  const response = await fetch(api + path, {
    method: settings ? "PUT" : "GET", cache: "no-store", signal,
    headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" },
    body: settings ? JSON.stringify(settings) : undefined,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw Error(result.message || "Unable to access the homepage popup.");
  return result;
}

export function HomepagePopupManager() {
  const [popup, setPopup] = useState<PopupSettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    popupRequest(controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        setSaved(Boolean(result.data));
        setPopup({ ...empty, ...result.data });
      })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [attempt]);

  async function upload(file: File) {
    setUploading(true);
    setError("");
    try {
      const image = await uploadManagedImage(api, token(), file, path + "/logo-upload");
      setPopup(current => current && { ...current, imageUrl: image.publicUrl, imageKey: image.key });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to upload the popup image.");
    } finally {
      setUploading(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!popup || uploading || busy) return;
    if (popup.enabled && !popup.imageUrl) {
      setError("Add an image before enabling the popup.");
      return;
    }
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const result = await popupRequest(undefined, popup);
      setPopup({ ...empty, ...(result.data?.draft || result.data) });
      setSaved(true);
      setMessage(result.message || "Homepage popup saved.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save the homepage popup.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy || uploading || !await adminConfirm("Delete the homepage popup and its uploaded image?")) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch(api + path, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token()}` },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw Error(result.message || "Unable to delete the homepage popup.");
      setPopup(empty);
      setSaved(false);
      setMessage(result.message || "Homepage popup deleted.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to delete the homepage popup.");
    } finally {
      setBusy(false);
    }
  }

  return <section className={styles.manager} aria-labelledby="homepage-popup-title">
    <div className={styles.header}>
      <h2 id="homepage-popup-title">Homepage Popup</h2>
      {saved && <button type="button" className={styles.deleteButton} disabled={busy || uploading} onClick={() => void remove()}>Delete popup</button>}
    </div>
    {message && <p role="status">{message}</p>}
    {error && <p role="alert">{error}</p>}
    {!popup ? (error
      ? <button type="button" onClick={() => { setError(""); setAttempt(value => value + 1); }}>Retry</button>
      : <p role="status">Loading popup settings…</p>) : <form onSubmit={save}>
      <fieldset disabled={busy || uploading}>
        <legend>Popup settings</legend>
        <ImageUploadField imageUrl={popup.imageUrl} imageKey={popup.imageKey} uploading={uploading}
          onSelect={file => void upload(file)} onImageChange={(imageUrl, imageKey) => setPopup({ ...popup, imageUrl, imageKey })}
          help="Uploaded images are automatically converted to WebP and stored in Backblaze B2." />
        <label>Destination link (optional)<input value={popup.link} maxLength={2048} onChange={event => setPopup({ ...popup, link: event.target.value })} /></label>
        <label>Opening animation
          <select value={popup.animation} onChange={event => setPopup({ ...popup, animation: event.target.value as Animation })}>
            {Object.entries(animations).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className={styles.checkbox}><input type="checkbox" checked={popup.enabled} onChange={event => setPopup({ ...popup, enabled: event.target.checked })} /> Show on homepage</label>
        <button type="submit">{busy ? "Saving…" : "Save popup"}</button>
      </fieldset>
    </form>}
  </section>;
}
