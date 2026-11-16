"use client";
import { useEffect } from "react";
import { onCLS, onINP, onLCP, type Metric } from "web-vitals";

type TelemetryEvent = Record<string, unknown> & { eventId: string };
declare global { interface Window { __deenWebInsights?: { page: () => void } } }
export default function WebInsights() {
  useEffect(() => {
    if (window.__deenWebInsights) { window.__deenWebInsights.page(); return; }
    const id = () => globalThis.crypto?.randomUUID?.() || `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    let sessionId = id();
    try {
      const stored = JSON.parse(sessionStorage.getItem("deen_web_insight_session") || "null");
      if (stored && typeof stored.id === "string" && Date.now() - stored.at < 1800000) sessionId = stored.id;
    } catch {}
    const pending = new Map<string, TelemetryEvent>();
    const hintNavigator = navigator as Navigator & { userAgentData?: { brands?: { brand: string; version: string }[]; mobile?: boolean; platform?: string } };
    const hints = hintNavigator.userAgentData;
    const clientHints = { brands: hints?.brands?.map(({ brand }) => ({ brand })), mobile: hints?.mobile, platform: hints?.platform, maxTouchPoints: navigator.maxTouchPoints };
    let acquisition: Record<string, string> = {};
    try {
      acquisition = JSON.parse(sessionStorage.getItem("deen_web_acquisition") || "null") || {};
      if (acquisition.sessionId !== sessionId) {
        const params = new URL(location.href).searchParams;
        const referrer = document.referrer && new URL(document.referrer).origin !== location.origin ? document.referrer : "";
        const source = params.get("utm_source") || (params.has("gclid") ? "google" : params.has("msclkid") ? "bing" : "") || (referrer ? new URL(referrer).hostname : "Direct");
        const medium = params.get("utm_medium") || "";
        const channel = /cpc|ppc|paid/i.test(medium) ? "Paid search" : /email/i.test(medium) ? "Email" : /google|bing|duckduckgo|yahoo/i.test(source) ? "Organic search" : /facebook|instagram|youtube|tiktok|twitter|t.co/i.test(source) ? "Social" : referrer ? "Referral" : "Direct";
        acquisition = { sessionId, source, channel, medium, referrer, campaign: params.get("utm_campaign") || "", paidClick: params.has("gclid") || params.has("msclkid") ? "true" : "false" };
        sessionStorage.setItem("deen_web_acquisition", JSON.stringify(acquisition));
      }
    } catch {}
    let flushing = false, lastPath = "", lastClick = 0;
    const flush = async () => {
      if (flushing || !pending.size) return;
      flushing = true;
      try {
        for (const [key, payload] of pending) {
          try {
            const response = await fetch("/api/web-insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId, ...payload }), keepalive: true });
            if (response.ok) { if (pending.get(key) === payload) pending.delete(key); }
            else if (response.status >= 400 && response.status < 500 && response.status !== 429) pending.delete(key);
            else break;
          } catch { break; }
        }
      } finally { flushing = false; }
    };
    const send = (payload: Record<string, unknown>) => {
      const event = { eventId: id(), ...payload } as TelemetryEvent;
      if (pending.size < 100 || pending.has(event.eventId)) pending.set(event.eventId, event);
      void flush();
    };
    const page = () => {
      if (lastPath === location.pathname) return;
      lastPath = location.pathname;
      try { sessionStorage.setItem("deen_web_insight_session", JSON.stringify({ id: sessionId, at: Date.now() })); } catch {}
      send({ ...acquisition, type: "page", path: lastPath, clientHints, paidClick: acquisition.paidClick === "true" });
    };
    window.__deenWebInsights = { page };
    page();
    const initialPath = location.pathname;
    const metric = (m: Metric) => send({ type: "vital", path: m.navigationURL ? new URL(m.navigationURL, location.href).pathname : initialPath, name: m.name, value: m.value, eventId: m.id + "-" + m.name });
    for (const observe of [onLCP, onCLS, onINP]) {
      try { observe(metric, { reportAllChanges: true }); } catch {}
    }
    document.addEventListener("click", () => { lastClick = performance.now(); }, true);
    window.addEventListener("error", e => { if (!e.message && !e.error) return; send({ type: "error", path: location.pathname, errorName: e.error?.name || "Script error", message: String(e.message || e.error?.message || "").slice(0,300), source: e.filename, line: e.lineno, column: e.colno, clickRelated: lastClick > 0 && performance.now() - lastClick < 1000 }); });
    window.addEventListener("unhandledrejection", e => send({ type: "error", path: location.pathname, errorName: e.reason?.name || "Unhandled rejection", message: String(e.reason?.message || (typeof e.reason === "string" ? e.reason : "Promise rejected")).slice(0,300), clickRelated: lastClick > 0 && performance.now() - lastClick < 1000 }));
    window.addEventListener("pagehide", () => {
      const payload = JSON.stringify({ sessionId, eventId: id(), type: "exit", path: location.pathname });
      if (!navigator.sendBeacon?.("/api/web-insights", new Blob([payload], { type: "application/json" }))) {
        void fetch("/api/web-insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
      }
    });
    window.addEventListener("online", () => void flush());
    window.addEventListener("pageshow", e => { if (e.persisted) { lastPath = ""; page(); } });
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") void flush(); });
    window.setInterval(() => { page(); void flush(); }, 3000);
  }, []);
  return null;
}
