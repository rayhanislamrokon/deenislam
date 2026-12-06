"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";

type Application = {
  id: string;
  name: string;
  email: string;
  location: string;
  address?: string;
  interests: string[];
  message: string;
  hasPhoto: boolean;
  documentType?: string;
  hasDocumentBack?: boolean;
  phone?: string;
  status: "pending" | "approved" | "deleting" | "rejected" | "deleted";
  createdAt: string;
  decidedAt?: string;
};

const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "") + "/api/admin/volunteer-applications";
const headers = () => ({ Authorization: "Bearer " + (sessionStorage.getItem("deenislam_admin_token") || "") });
const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
const statusLabel = (status: Application["status"]) => status === "deleting" ? "Cleanup pending" : status;

async function read(response: Response) {
  if (response.status === 404 && !response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("This server does not have the Volunteer Applications API yet.");
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("The volunteer application service is unavailable.");
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "The request failed.");
  return result;
}

function Photo({ id, passport = false }: { id: string; passport?: boolean }) {
  const [url, setUrl] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    let objectUrl = "";
    async function load() {
      try {
        const response = await fetch(api + "/" + id + (passport ? "/document" : "/photo"), {
          headers: headers(), cache: "no-store", signal: request.signal,
        });
        if (!response.ok || response.headers.get("content-type") !== "image/webp") throw new Error();
        const blob = await response.blob();
        if (request.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        if (!request.signal.aborted) setFailed(true);
      }
    }
    void load();
    return () => {
      request.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [id, passport]);

  if (failed) return <p>{passport ? "Image preview unavailable. Use Download document to open the file." : "Profile photo unavailable."}</p>;
  if (!url) return <p>Loading photo…</p>;
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img className={passport ? styles.passportImage : styles.photo} src={url} alt={passport ? "Passport photo page" : "Applicant profile photo"} />;
}

export default function VolunteerApplications() {
  const [items, setItems] = useState<Application[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [selected, setSelected] = useState("");
  const [previewId, setPreviewId] = useState("");
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState<"reject" | "delete" | null>(null);
  const application = items.find(({ id }) => id === selected);

  async function downloadDocument(id: string, side: "front" | "back" = "front") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(api + "/" + id + "/document?side=" + side, { headers: headers(), cache: "no-store" });
      if (!response.ok) await read(response);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = blob.type === "application/pdf" ? "identity-document.pdf" : `identity-document-${side}.webp`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function load(before?: string, signal?: AbortSignal) {
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams();
      if (before) query.set("before", before);
      if (showHistory) query.set("history", "1");
      const result = await read(await fetch(api + "?" + query, {
        headers: headers(), cache: "no-store", signal,
      }));
      if (signal?.aborted) return;
      setItems((current) => before ? [...current, ...result.data] : result.data);
      setNext(result.next);
    } catch (error) {
      if (!signal?.aborted) setError((error as Error).message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const request = new AbortController();
    void load(undefined, request.signal);
    return () => request.abort();
  }, [showHistory]);

  async function act(action: "approve" | "reject" | "delete", id: string) {
    setConfirm(null);
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const url = api + "/" + id + (action === "delete" ? "" : "/" + action);
      const result = await read(await fetch(url, {
        headers: headers(), method: action === "delete" ? "DELETE" : "POST",
      }));
      window.parent.postMessage("deen-content-requests-updated", window.location.origin);
      setNotice(result.message);
      if (action !== "approve") setSelected("");
      setItems((current) => action === "approve"
        ? current.map((item) => item.id === id ? { ...item, status: "approved" } : item)
        : current.filter((item) => item.id !== id));
    } catch (error) {
      await load();
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.page} aria-label="Volunteer Applications">
      <header className={styles.heading}>
        <div><h1>Volunteer Applications</h1><p>Review applications submitted from the Deen Islam Team page.</p></div>
        <div className={styles.downloads}>
          <button type="button" disabled={busy || loading} onClick={() => {
            setItems([]);
            setSelected("");
            setNext(null);
            setShowHistory((current) => !current);
          }}>{showHistory ? "Back to applicants" : "Decision history"}</button>
          <button type="button" disabled={busy || loading} onClick={() => void load()}>Refresh</button>
        </div>
      </header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}
      {showHistory ? (
        <section className={styles.panel} aria-label="Decision history">
          <div className={styles.listHeading}><h2>Decision history</h2><small>Kept for 60 days</small></div>
          {loading && <p role="status">Loading decisions…</p>}
          {!loading && !items.length && !error && <p>No rejection or deletion records yet.</p>}
          {items.map((item) => (
            <details className={styles.historyEntry} key={item.id}>
              <summary className={styles.historyRow}>
                <span className={styles.status} data-status={item.status}>{item.status}</span>
                <span>Application {item.id}</span>
                <span className={styles.historyArrow} aria-hidden="true">›</span>
              </summary>
              <dl className={styles.metadata}>
                <div><dt>Submitted</dt><dd><time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</time> (Dhaka)</dd></div>
                {item.decidedAt && <div><dt>Decision time</dt><dd><time dateTime={item.decidedAt}>{new Date(item.decidedAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</time> (Dhaka)</dd></div>}
              </dl>
              <p>Application details and uploaded files were removed when this decision was completed.</p>
            </details>
          ))}
          {next && <button type="button" disabled={loading} onClick={() => void load(next)}>Load more</button>}
        </section>
      ) : <div className={styles.layout}>
        <section className={styles.panel} aria-label="Applications">
          <div className={styles.listHeading}><h2>Applicants</h2><span>{items.length}{next ? "+" : ""}</span></div>
          {loading && <p role="status">Loading applications…</p>}
          {!loading && !items.length && !error && <p>No applications yet.</p>}
          {items.map((item) => (
            <button className={styles.row} type="button" key={item.id} aria-pressed={item.id === selected}
              disabled={busy} onClick={() => { setSelected(item.id); setPreviewId(""); setConfirm(null); }}>
              <span className={styles.initials} aria-hidden="true">{initials(item.name)}</span>
              <span className={styles.listIdentity}><strong>{item.name}</strong><small>{item.email}</small></span>
              <span className={styles.rowEnd}>
                <span className={styles.status} data-status={item.status}>{statusLabel(item.status)}</span>
                <time dateTime={item.createdAt}>{new Date(item.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" })}</time>
              </span>
              <span className={styles.rowArrow} aria-hidden="true">›</span>
            </button>
          ))}
          {next && <button type="button" disabled={busy || loading} onClick={() => void load(next)}>Load more</button>}
        </section>
        <section className={styles.panel} aria-label="Application details">
          {application ? (
            <>
              <div className={styles.applicant}>
                <div className={styles.portrait}>
                  {application.hasPhoto && application.status !== "deleting"
                    ? <Photo key={application.id} id={application.id} />
                    : <span aria-hidden="true">{initials(application.name)}</span>}
                </div>
                <div><h2>{application.name}</h2><p>{application.email}</p></div>
                <span className={styles.status} data-status={application.status}>{statusLabel(application.status)}</span>
              </div>
              <dl className={styles.metadata}>
                <div><dt>Country / Location</dt><dd>{application.location}</dd></div>
                <div><dt>Submitted</dt><dd>{new Date(application.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} (Dhaka)</dd></div>
                <div className={styles.full}><dt>Address</dt><dd>{application.address || "No address provided."}</dd></div>
                <div className={styles.full}><dt>Phone Number</dt><dd>{application.phone || "No phone number provided."}</dd></div>
                <div className={styles.full}><dt>Volunteer areas</dt><dd className={styles.areas}>{application.interests.map((area) => <span key={area}>{area}</span>)}</dd></div>
                <div className={styles.full}><dt>Message</dt><dd className={styles.message}>{application.message || "No message provided."}</dd></div>
              </dl>
              <div className={styles.document}>
                <div><h3>Identity document</h3><p>{application.documentType || "No document submitted."}</p></div>
                <div className={styles.downloads}>
                  {application.documentType && application.status !== "deleting" && (
                    <>
                      {application.documentType === "Passport" && (
                        <button type="button" aria-expanded={previewId === application.id}
                          onClick={() => setPreviewId(previewId === application.id ? "" : application.id)}>
                          {previewId === application.id ? "Hide passport" : "View passport"}
                        </button>
                      )}
                      <button type="button" disabled={busy} onClick={() => void downloadDocument(application.id)}>
                        {application.hasDocumentBack ? "Download front" : "Download document"}
                      </button>{" "}
                      {application.hasDocumentBack && (
                        <button type="button" disabled={busy} onClick={() => void downloadDocument(application.id, "back")}>Download back</button>
                      )}
                    </>
                  )}
                </div>
                {application.documentType === "Passport" && application.status !== "deleting" && previewId === application.id && (
                  <div className={styles.passportPreview}><Photo key={application.id} id={application.id} passport /></div>
                )}
              </div>
              {confirm ? (
                <div className={styles.confirm}>
                  <p>{confirm === "reject" ? "Reject this application?" : "Delete this application?"} The details, identity document and any photo will be permanently removed.</p>
                  <button className={styles.danger} type="button" disabled={busy} onClick={() => void act(confirm, application.id)}>Confirm {confirm}</button>
                  <button type="button" onClick={() => setConfirm(null)}>Cancel</button>
                </div>
              ) : (
                <div className={styles.actions}>
                  {application.status === "pending" && <>
                    <button className={styles.approve} type="button" disabled={busy} onClick={() => void act("approve", application.id)}>Approve</button>
                    <button className={styles.danger} type="button" disabled={busy} onClick={() => setConfirm("reject")}>Reject</button>
                  </>}
                  <button className={styles.danger} type="button" disabled={busy} onClick={() => setConfirm("delete")}>
                    {application.status === "deleting" ? "Retry Delete" : "Delete"}
                  </button>
                </div>
              )}
            </>
          ) : <p className={styles.empty}>Select an application to view its details.</p>}
        </section>
      </div>}
    </section>
  );
}
