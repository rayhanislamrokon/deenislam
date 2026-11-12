"use client";

import { useState, type InputHTMLAttributes } from "react";

export default function PasswordInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const [visible, setVisible] = useState(false);
  return (
    <span style={{ display: "block", position: "relative", width: "100%", minWidth: 0 }}>
      <input {...props} type={visible ? "text" : "password"} style={{ ...props.style, display: "block", width: "100%", minWidth: 0, boxSizing: "border-box", marginTop: 0, paddingRight: 48 }} />
      <button
        type="button"
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((value) => !value)}
        style={{ position: "absolute", right: 2, top: 2, bottom: 2, width: 40, height: "auto", minWidth: 0, margin: 0, padding: 9, background: "transparent", color: "#087a4b", display: "grid", placeItems: "center", cursor: "pointer" }}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="m3 3 18 18" />}
        </svg>
      </button>
    </span>
  );
}
