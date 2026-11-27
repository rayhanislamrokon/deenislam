"use client";

import { useEffect } from "react";

const relayType = "deenislam-admin-work-interaction";
const idleLimit = 60_000;

export default function AdminWorkTracker() {
  useEffect(() => {
    const inFrame = window.parent !== window;
    let lastInteraction = -Infinity;
    let lastTick = performance.now();
    let milliseconds = 0;
    let clicks = 0;
    let token = "";
    let retry: { id: string; seconds: number; clicks: number; token: string } | undefined;
    let sending = false;
    const api = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
    const sessionToken = () => sessionStorage.getItem("deenislam_admin_token") || "";

    function tick() {
      const now = performance.now();
      const current = sessionToken();
      if (current !== token) {
        token = current;
        milliseconds = 0;
        clicks = 0;
        retry = undefined;
        lastInteraction = -Infinity;
      }
      if (token && !document.hidden) {
        milliseconds += Math.max(0, Math.min(now, lastInteraction + idleLimit) - Math.max(lastTick, now - 2000));
      }
      lastTick = now;
    }

    function interact(clicked: boolean) {
      if (inFrame) {
        window.parent.postMessage({ type: relayType, clicked }, window.location.origin);
        return;
      }
      tick();
      if (!token || document.hidden) return;
      lastInteraction = performance.now();
      if (clicked) clicks++;
    }

    const onClick = (event: MouseEvent) => { if (event.isTrusted) interact(true); };
    const onKey = (event: KeyboardEvent) => { if (event.isTrusted && !event.repeat) interact(false); };
    const onScroll = (event: Event) => { if (event.isTrusted) interact(false); };
    const onRelay = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== relayType ||
          !Array.from(document.querySelectorAll("iframe")).some(frame => frame.contentWindow === event.source)) return;
      interact(event.data.clicked === true);
    };

    async function flush() {
      tick();
      if (sending || !token) return;
      const seconds = Math.min(20, Math.floor(milliseconds / 1000));
      if (!retry && !seconds && !clicks) return;
      if (!retry) {
        retry = { id: crypto.randomUUID(), seconds, clicks: Math.min(300, clicks), token };
        milliseconds -= retry.seconds * 1000;
        clicks -= retry.clicks;
      }
      const batch = retry;
      sending = true;
      try {
        const response = await fetch(api + "/api/admin/activity-log/sample", {
          method: "POST",
          headers: { Authorization: "Bearer " + batch.token, "Content-Type": "application/json" },
          body: JSON.stringify({ id: batch.id, seconds: batch.seconds, clicks: batch.clicks }),
          keepalive: true,
        });
        if (retry === batch && (response.ok || (response.status >= 400 && response.status < 500))) retry = undefined;
      } catch {
        // Retry the same sample ID to avoid double-counting a lost response.
      } finally {
        sending = false;
      }
    }

    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("scroll", onScroll, true);
    if (!inFrame) window.addEventListener("message", onRelay);
    const onVisibility = () => { lastTick = performance.now(); if (document.hidden) void flush(); };
    if (!inFrame) document.addEventListener("visibilitychange", onVisibility);
    const clock = inFrame ? undefined : window.setInterval(tick, 1000);
    const sender = inFrame ? undefined : window.setInterval(() => void flush(), 15_000);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("message", onRelay);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(clock);
      window.clearInterval(sender);
    };
  }, []);
  return null;
}
