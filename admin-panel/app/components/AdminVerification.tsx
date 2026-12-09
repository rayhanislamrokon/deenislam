"use client";

import { useEffect, useState, type FormEvent } from "react";

type Methods = { email: boolean; authenticator: boolean };
type Setup = { key: string; qr: string };

export default function AdminVerification({ api, token }: { api: string; token: string }) {
  const [methods, setMethods] = useState<Methods | null>(null);
  const [selection, setSelection] = useState<Methods | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const endpoint = api.replace(/\/$/, "") + "/api/admin/security";
  const headers = { Authorization: "Bearer " + token };

  useEffect(() => {
    const controller = new AbortController();
    void fetch(endpoint, { headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: controller.signal })
      .then(async response => {
        const body = await response.json();
        if (!response.ok) throw Error(body.message);
        if (!controller.signal.aborted) {
          setMethods(body.data);
          setSelection(body.data);
        }
      })
      .catch(reason => { if (!controller.signal.aborted) setError(reason.message || "Unable to load verification settings."); });
    return () => controller.abort();
  }, [endpoint, token]);

  async function submit(action: "setup" | "confirm" | "methods") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch(endpoint + "/" + action, {
        method: "POST", cache: "no-store",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify(action === "confirm" ? { code } : action === "setup" ? { password } : { ...selection, password }),
      });
      const body = await response.json();
      if (!response.ok) throw Error(body.message);
      setPassword("");
      if (action === "setup") {
        setSetup(body.data);
      } else {
        setMethods(body.data);
        setSelection(body.data);
        setSetup(null);
        setCode("");
        setMessage(action === "confirm" ? "Authenticator enabled." : "Verification methods saved.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update verification settings.");
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    void submit(setup ? "confirm" : "methods");
  }

  const changed = methods && selection && (methods.email !== selection.email || methods.authenticator !== selection.authenticator);
  return (
    <section className="securityPanel" aria-labelledby="admin-verification-heading">
      <div className="securityCopy">
        <h2 id="admin-verification-heading">Two-step verification</h2>
        <p>Use email codes or Google Authenticator. Keep at least one method enabled.</p>
      </div>
      {selection && methods && <form onSubmit={save}>
        {setup ? <>
          <p>Scan this QR code in Google Authenticator, or enter the setup key manually.</p>
          <img src={setup.qr} width={240} height={240} alt="Authenticator setup QR code" />
          <label>Setup key <code style={{ overflowWrap: "anywhere" }}>{setup.key}</code></label>
          <label>Authenticator code
            <input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={event => setCode(event.target.value.replace(/\D/g, ""))} />
          </label>
          <button disabled={busy}>Verify and enable</button>
          <button type="button" disabled={busy} onClick={() => { setSetup(null); setCode(""); }}>Cancel setup</button>
        </> : <>
          <label><input type="checkbox" checked={selection.email} disabled={busy} onChange={event => setSelection({ ...selection, email: event.target.checked })} /> Email codes</label>
          <label><input type="checkbox" checked={selection.authenticator} disabled={busy || !methods.authenticator} onChange={event => setSelection({ ...selection, authenticator: event.target.checked })} /> Google Authenticator</label>
          <label>Current password
            <input type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          {!methods.authenticator && <button type="button" disabled={busy || !password} onClick={() => void submit("setup")}>Set up Google Authenticator</button>}
          <button disabled={busy || !changed || (!selection.email && !selection.authenticator)}>Save verification methods</button>
        </>}
      </form>}
      {error && <p className="error" role="alert">{error}</p>}
      {message && <p className="success" role="status">{message}</p>}
    </section>
  );
}
