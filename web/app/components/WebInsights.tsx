"use client";
import { useEffect } from "react";
import { onCLS, onINP, onLCP, type Metric } from "web-vitals";
import { createScrollInsight, isUnresponsiveClick } from '../lib/interactionInsights';

type TelemetryEvent = Record<string, unknown> & { eventId: string };
declare global { interface Window { __deenWebInsights?: { page: () => void } } }
export default function WebInsights() {
  useEffect(() => {
    if (window.__deenWebInsights) { window.__deenWebInsights.page(); return; }
    const id = () => globalThis.crypto?.randomUUID?.() || `web-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    let sessionId = id();
    let isNewVisitor = false;
    let visitorId = id();
    try {
      const stored = JSON.parse(sessionStorage.getItem("deen_web_insight_session") || "null");
      if (stored && typeof stored.id === "string" && Date.now() - stored.at < 1800000) { sessionId = stored.id; isNewVisitor = stored.isNewVisitor === true; }
      const existingVisitor = localStorage.getItem('deen_web_visitor_id');
      if (existingVisitor) visitorId = existingVisitor;
      else { isNewVisitor = true; localStorage.setItem('deen_web_visitor_id', visitorId); }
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
    let engagementId = id(), activeSeconds = 0, maxScroll = 0, rageClicks = 0, quickBacks = 0, deadClicks = 0, excessiveScrolling = 0;
    let revision = 0;
    const scrollInsight = createScrollInsight(window.scrollY);
    const responseObserver = typeof MutationObserver !== 'undefined' ? new MutationObserver(records => {
      if (records.some(record => record.type !== 'characterData' || record.target.parentElement?.closest('button,a,[role="button"]'))) revision++;
    }) : null;
    responseObserver?.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['disabled','aria-busy','aria-expanded','aria-pressed','hidden','open','class'] });
    const clickSnapshot = () => ({ revision, url: location.href, scrollY: window.scrollY, focus: document.activeElement, visible: document.visibilityState === 'visible' });
    let lastTick = performance.now(), lastInput = performance.now(), pageStarted = performance.now(), previousPath = '';
    let clickTarget: EventTarget | null = null, clickRun = 0, clickAt = 0;
    let wasVisible = document.visibilityState === 'visible';
    const measureScroll = () => { maxScroll = Math.max(maxScroll, Math.min(100, 100 * (window.scrollY + window.innerHeight) / Math.max(1, document.documentElement.scrollHeight))); };
    const measure = () => {
      const now = performance.now();
      if (wasVisible && now - lastInput < 60000) activeSeconds += Math.min(15, (now - lastTick) / 1000);
      lastTick = now;
      wasVisible = document.visibilityState === 'visible';
      measureScroll();
      return { eventId: engagementId, type: 'engagement', path: lastPath || location.pathname, activeSeconds: Math.round(activeSeconds), maxScroll: Math.round(maxScroll), rageClicks, quickBacks, ...(responseObserver ? { deadClicks } : {}), excessiveScrolling };
    };
    const page = () => {
      if (lastPath === location.pathname) return;
      if (lastPath) { if (previousPath === location.pathname && performance.now() - pageStarted < 10000) quickBacks++; send(measure()); }
      previousPath = lastPath;
      lastPath = location.pathname;
      engagementId = id(); activeSeconds = 0; maxScroll = 0; rageClicks = 0; quickBacks = 0; deadClicks = 0; excessiveScrolling = 0; scrollInsight.reset(window.scrollY); pageStarted = performance.now(); lastTick = pageStarted;
      try { sessionStorage.setItem("deen_web_insight_session", JSON.stringify({ id: sessionId, at: Date.now(), isNewVisitor })); } catch {}
      send({ ...acquisition, visitorId, isNewVisitor, type: "page", path: lastPath, clientHints, paidClick: acquisition.paidClick === "true" });
    };
    window.__deenWebInsights = { page };
    page();
    const initialPath = location.pathname;
    const metric = (m: Metric) => send({ type: "vital", path: m.navigationURL ? new URL(m.navigationURL, location.href).pathname : initialPath, name: m.name, value: m.value, eventId: m.id + "-" + m.name });
    for (const observe of [onLCP, onCLS, onINP]) {
      try { observe(metric, { reportAllChanges: true }); } catch {}
    }
    document.addEventListener("click", event => {
      lastClick = performance.now(); lastInput = lastClick;
      clickRun = event.target === clickTarget && lastClick - clickAt < 800 ? clickRun + 1 : 1;
      if (clickRun === 3) rageClicks++;
      clickTarget = event.target; clickAt = lastClick;
      const element = typeof Element !== 'undefined' && event.target instanceof Element ? event.target : null;
      const control = element?.closest('button,a[href],[role="button"]');
      if (responseObserver && control && !element?.closest('input,textarea,select,[contenteditable="true"],audio,video,summary') && !control.matches(':disabled,[aria-disabled="true"],[target="_blank"],[download]') && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
        const initial = clickSnapshot(), pageId = engagementId;
        window.setTimeout(() => {
          if (pageId === engagementId && isUnresponsiveClick(initial, clickSnapshot())) { deadClicks++; send(measure()); }
        }, 1500);
      }
    }, true);
    for (const name of ['pointermove', 'keydown', 'scroll', 'touchstart']) document.addEventListener(name, () => { lastInput = performance.now(); }, { passive: true });
    document.addEventListener('scroll', () => {
      measureScroll();
      if (scrollInsight.record(window.scrollY, performance.now(), window.innerHeight)) { excessiveScrolling++; send(measure()); }
    }, { passive: true });
    window.setInterval(() => { page(); send(measure()); }, 15000);
    window.addEventListener("error", e => { if (!e.message && !e.error) return; send({ type: "error", path: location.pathname, errorName: e.error?.name || "Script error", message: String(e.message || e.error?.message || "").slice(0,300), source: e.filename, line: e.lineno, column: e.colno, clickRelated: lastClick > 0 && performance.now() - lastClick < 1000 }); });
    window.addEventListener("unhandledrejection", e => send({ type: "error", path: location.pathname, errorName: e.reason?.name || "Unhandled rejection", message: String(e.reason?.message || (typeof e.reason === "string" ? e.reason : "Promise rejected")).slice(0,300), clickRelated: lastClick > 0 && performance.now() - lastClick < 1000 }));
    window.addEventListener("pagehide", () => {
      const engagement = JSON.stringify({ sessionId, ...measure() });
      if (!navigator.sendBeacon?.('/api/web-insights', new Blob([engagement], { type: 'application/json' }))) void fetch('/api/web-insights', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: engagement, keepalive: true }).catch(() => {});
      const payload = JSON.stringify({ sessionId, eventId: id(), type: "exit", path: location.pathname });
      if (!navigator.sendBeacon?.("/api/web-insights", new Blob([payload], { type: "application/json" }))) {
        void fetch("/api/web-insights", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload, keepalive: true }).catch(() => {});
      }
    });
    window.addEventListener("online", () => void flush());
    window.addEventListener("pageshow", e => { if (e.persisted) { lastPath = ""; page(); } });
    document.addEventListener("visibilitychange", () => { send(measure()); if (document.visibilityState === 'visible') lastInput = performance.now(); });
    window.setInterval(() => { page(); void flush(); }, 3000);
  }, []);
  return null;
}
