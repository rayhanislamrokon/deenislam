"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

type Methods = { email: boolean; authenticator: boolean };
type Setup = { key: string; qr: string };
const signInMessage = "Sign in again to change your verification method.";

export default function AdminVerification({ api, token, onSignOut }: { api: string; token: string; onSignOut: () => void }) {
  const [methods, setMethods] = useState<Methods | null>(null);
  const [selection, setSelection] = useState<Methods | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const passwordInput = useRef<HTMLInputElement>(null);
  const endpoint = api.replace(/\/$/, "") + "/api/admin/security";
  const headers = { Authorization: "Bearer " + token };

  useEffect(() => {
    const controller = new AbortController();
    let expiry: ReturnType<typeof setTimeout> | undefined;
    setNeedsSignIn(false);
    setMethods(null);
    setSelection(null);
    setSetup(null);
    setCode("");
    setPassword("");
    setError("");
    void fetch(endpoint, { headers: { Authorization: "Bearer " + token }, cache: "no-store", signal: controller.signal })
      .then(async response => {
        const body = await response.json();
        if (!response.ok) throw Error(body.message);
        if (!controller.signal.aborted) {
          setMethods(body.data);
          setSelection(body.data);
          if (typeof body.remainingMs === "number") {
            const expire = () => {
              setSetup(null);
              setCode("");
              setPassword("");
              setNeedsSignIn(true);
              setError(signInMessage);
            };
            if (body.remainingMs > 0) expiry = setTimeout(expire, body.remainingMs);
            else expire();
          }
        }
      })
      .catch(reason => { if (!controller.signal.aborted) setError(reason.message || "Unable to load verification settings."); });
    return () => {
      controller.abort();
      clearTimeout(expiry);
    };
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
      if (response.status === 403 && (body.code === "RECENT_SIGN_IN_REQUIRED" ||
          body.message === "Sign in again before changing verification settings.")) {
        setSetup(null);
        setCode("");
        setPassword("");
        setNeedsSignIn(true);
        setError(signInMessage);
        return;
      }
      if (!response.ok) throw Error(body.message);
      setPassword("");
      if (action === "setup") {
        setCopyStatus("");
        setSetup(body.data);
      } else {
        setMethods(body.data);
        setSelection(body.data);
        setSetup(null);
        setCode("");
        setMessage(action === "confirm" ? "Authenticator enabled."
          : methods?.authenticator && !body.data.authenticator
            ? "Google Authenticator removed. Your next sign-in code will be sent by email."
            : "Verification methods saved.");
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

  async function copySetupKey(key: string) {
    try {
      await navigator.clipboard.writeText(key);
      setCopyStatus("Setup key copied.");
    } catch {
      setCopyStatus("Couldn’t copy automatically. Select the setup key and copy it.");
    }
  }

  const changed = methods && selection && (methods.email !== selection.email || methods.authenticator !== selection.authenticator);
  const switchingToEmail = methods?.authenticator && selection?.email && !selection.authenticator;
  return (
    <section className="securityPanel" aria-labelledby="admin-verification-heading">
      <div className="securityCopy">
        <h2 id="admin-verification-heading">Two-step verification</h2>
        <p>Use email codes or Google Authenticator. Keep at least one method enabled.</p>
      </div>
      {selection && methods && !needsSignIn && <form onSubmit={save}>
        {setup ? <>
          <p>In Google Authenticator, tap + and choose Scan a QR code.</p>
          <img className="securitySetupQr" src={setup.qr} width={240} height={240} alt="Authenticator setup QR code" />
          <details className="securitySetupManual">
            <summary>Setting up on this phone?</summary>
            <p>Tap + in Google Authenticator, choose Enter a setup key, then paste the key below. Name the account DeenIslam and select Time based.</p>
            <code>{setup.key}</code>
            <button type="button" onClick={() => void copySetupKey(setup.key)}>Copy setup key</button>
            <p role="status">{copyStatus}</p>
          </details>
          <label>6-digit code from Google Authenticator
            <input autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required value={code} onChange={event => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
          </label>
          <button disabled={busy || code.length !== 6}>Verify and enable</button>
          <button type="button" disabled={busy} onClick={() => { setSetup(null); setCode(""); }}>Cancel setup</button>
        </> : <>
          <label className="securityMethod">
            <input type="checkbox" checked={selection.email} disabled={busy} onChange={event => setSelection({ ...selection, email: event.target.checked })} />
            Email codes
          </label>
          <label className="securityMethod">
            <input type="checkbox" checked={selection.authenticator} disabled={busy || !methods.authenticator} onChange={event => setSelection({ ...selection, authenticator: event.target.checked })} />
            Google Authenticator
          </label>
          <label>Current password
            <input ref={passwordInput} type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          {methods.authenticator && !switchingToEmail && <button type="button" disabled={busy} onClick={() => {
            setSelection({ email: true, authenticator: false });
            setError("");
            setMessage("");
            passwordInput.current?.focus();
          }}>Switch to email codes</button>}
          {!methods.authenticator && <button type="button" disabled={busy || !password} onClick={() => void submit("setup")}>Set up Google Authenticator</button>}
          {switchingToEmail && <p>Enter your current password to remove Google Authenticator and receive sign-in codes by email.</p>}
          <button disabled={busy || !changed || !password || (!selection.email && !selection.authenticator)}>{switchingToEmail ? "Confirm switch to email" : "Save verification methods"}</button>
        </>}
      </form>}
      {error && <p className="error" role="alert">{error}</p>}
      {needsSignIn && <button type="button" onClick={onSignOut}>Sign out and sign in again</button>}
      {message && <p className="success" role="status">{message}</p>}
    </section>
  );
}
