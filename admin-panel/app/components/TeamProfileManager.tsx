"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { adminConfirm } from "./adminDialog";
import { resolveManagedMediaUrl, uploadManagedImage } from "../lib/imageUpload";
import styles from "./TeamProfileManager.module.css";

type Profile = { id: string; name: string; title: string; description?: string; avatarPath: string };
type Member = Profile & { source: "profile" | "manual" };
type Request = Profile & { requestId: string; submittedAt: string };
const path = "/api/admin/team-profiles";

export default function TeamProfileManager({ api, token }: { api: string; token: string }) {
  const [data, setData] = useState<{ members: Member[]; requests: Request[] }>({ members: [], requests: [] });
  const [editing, setEditing] = useState<Member | null>(null);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const photoInput = useRef<HTMLInputElement>(null);

  async function call(suffix = "", method = "GET", payload?: object, signal?: AbortSignal) {
    const response = await fetch(api.replace(/\/$/, "") + path + suffix, {
      method, cache: "no-store", signal,
      headers: { Authorization: "Bearer " + token, ...(payload ? { "Content-Type": "application/json" } : {}) },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.message || "Team management is unavailable.");
    return body;
  }
  useEffect(() => {
    if (busy) return;
    let current: AbortController | undefined;
    function refresh() {
      if (document.hidden) return;
      current?.abort();
      const request = new AbortController();
      current = request;
      void call("", "GET", undefined, request.signal)
        .then((result) => { if (!request.signal.aborted) setData(result.data); })
        .catch((reason: Error) => { if (!request.signal.aborted) setError(reason.message); });
    }
    refresh();
    const timer = window.setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      current?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [api, token, busy]);

  function edit(member: Member | null) {
    setEditing(member);
    setName(member?.name || "");
    setTitle(member?.title || "");
    setDescription(member?.description || "");
    setFile(null);
    if (photoInput.current) photoInput.current.value = "";
    setRemovePhoto(false);
  }

  async function run(action: () => Promise<{message?: string}>) {
    if (busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await action();
      setNotice(result.message || "Updated.");
      window.postMessage("deen-content-requests-updated", window.location.origin);
      setData((await call()).data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Team operation failed.");
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const image = file ? await uploadManagedImage(api, token, file, path + "/image-upload") : null;
      const result = await call(editing ? `/${editing.source}/${editing.id}` : "", editing ? "PATCH" : "POST", {
        name, title, description, imageKey: image?.key ?? (removePhoto ? "" : undefined), imageReceipt: image?.cleanupToken,
      });
      edit(null);
      return result;
    });
  }

  function card(profile: Profile) {
    return (
      <div className={styles.profile}>
        {profile.avatarPath && <img src={resolveManagedMediaUrl(profile.avatarPath, api)} alt="" loading="lazy" />}
        <div><strong>{profile.name}</strong><p>{profile.title}</p>{profile.description && <p>{profile.description}</p>}</div>
      </div>
    );
  }

  return (
    <section className={styles.manager} aria-label="Public team management">
      <div className={styles.heading}>
        <h2>Deen Islam Team</h2>
        <button type="button" disabled={busy} onClick={() => {
          setError("");
          void call().then((result) => setData(result.data)).catch((reason: Error) => setError(reason.message));
        }}>Refresh</button>
      </div>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">{error}</p>}
      <div className={styles.grid}>
        <section className={styles.panel}>
          <h3>Profile requests ({data.requests.length})</h3>
          {!data.requests.length && <p>No pending requests.</p>}
          {data.requests.map((request) => (
            <article key={request.requestId} className={styles.row}>
              {card(request)}
              <time dateTime={request.submittedAt}>{new Date(request.submittedAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} (Dhaka)</time>
              <div className={styles.actions}>
                <button type="button" disabled={busy} onClick={() => void run(() => call(`/${request.id}/decision`, "POST", { requestId: request.requestId, decision: "approve" }))}>Approve</button>
                <button type="button" disabled={busy} onClick={() => void run(() => call(`/${request.id}/decision`, "POST", { requestId: request.requestId, decision: "reject" }))}>Reject</button>
              </div>
            </article>
          ))}
        </section>
        <div className={styles.stack}>
          <form className={styles.panel} onSubmit={save}>
            <h3>{editing ? "Edit published member" : "Add team member"}</h3>
            <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required disabled={busy} /></label>
            <label>Role title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required disabled={busy} /></label>
            <label>Description<textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3} disabled={busy} /></label>
            <label>Profile photo<input ref={photoInput} type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] || null)} disabled={busy} /></label>
            {editing?.avatarPath && <label className={styles.checkbox}><input type="checkbox" checked={removePhoto} onChange={(e) => setRemovePhoto(e.target.checked)} disabled={busy || Boolean(file)} /> Remove current photo</label>}
            <div className={styles.actions}>
              <button type="submit" disabled={busy}>Save and publish</button>
              {editing && <button type="button" disabled={busy} onClick={() => edit(null)}>Cancel</button>}
            </div>
          </form>
          <section className={styles.panel}>
            <h3>Published members</h3>
            {!data.members.length && <p>No published members yet.</p>}
            {data.members.map((member) => (
              <article className={styles.row} key={member.source + member.id}>
                {card(member)}
                <div className={styles.actions}>
                  <button type="button" disabled={busy} onClick={() => edit(member)}>Edit</button>
                  <button type="button" disabled={busy} onClick={async () => {
                    if (!await adminConfirm(`Remove ${member.name} from the public team?`)) return;
                    void run(async () => {
                      const result = await call(`/${member.source}/${member.id}`, "DELETE");
                      if (editing?.id === member.id) edit(null);
                      return result;
                    });
                  }}>Delete</button>
                </div>
              </article>
            ))}
          </section>
        </div>
      </div>
    </section>
  );
}
