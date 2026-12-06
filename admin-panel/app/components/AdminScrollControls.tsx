"use client";

import { useEffect, useRef, useState } from "react";
import "./AdminScrollControls.css";

const excluded = '[data-admin-scroll-controls], .shell > aside, textarea, .tiptapShell, [contenteditable="true"]';

// Admin sections may render inline or inside same-origin embedded managers.
export function adminScrollTargets(root: Document): HTMLElement[] {
  const targets = new Set<HTMLElement>();
  const visit = (doc: Document, depth: number) => {
    if (depth > 4 || !doc.querySelector('main, .dashboard, .page')) return;
    const scrolling = doc.scrollingElement as HTMLElement | null;
    if (scrolling && scrolling.scrollHeight > scrolling.clientHeight + 2) targets.add(scrolling);
    for (const element of doc.querySelectorAll<HTMLElement>('main, .dashboard, .page, main section, main article, main div, .page section, .page div')) {
      if (element.closest(excluded)) continue;
      if (element.scrollHeight <= element.clientHeight + 2 || element.clientHeight < 1) continue;
      const style = doc.defaultView?.getComputedStyle(element);
      if (style && /^(auto|scroll)$/.test(style.overflowY) && element.getClientRects().length) targets.add(element);
    }
    for (const frame of doc.querySelectorAll('iframe')) {
      if (!frame.getClientRects().length) continue;
      try { if (frame.contentDocument) visit(frame.contentDocument, depth + 1); } catch { /* External embeds are not admin managers. */ }
    }
  };
  visit(root, 0);
  return [...targets];
}

export default function AdminScrollControls() {
  const [state, setState] = useState({ visible: false, up: false, down: false });
  const targets = useRef<HTMLElement[]>([]);

  useEffect(() => {
    // One pair of controls belongs to the outer admin shell, not every iframe.
    if (window.top !== window) return;
    let pending = 0;
    let discover = true;
    const subscriptions = new Map<Document, () => void>();
    const refresh = () => {
      pending = 0;
      const docs = new Set<Document>();
      const subscribe = (doc: Document, depth: number) => {
        if (depth > 4 || docs.has(doc)) return;
        docs.add(doc);
        if (!subscriptions.has(doc)) {
          const observer = new MutationObserver((changes) => {
            if (changes.some(({ target }) => {
              const element = target.nodeType === 1 ? target as Element : target.parentElement;
              return !element?.closest(excluded);
            })) scheduleDiscovery();
          });
          if (doc.body) observer.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
          doc.addEventListener('scroll', schedule, true);
          doc.addEventListener('load', scheduleDiscovery, true);
          doc.defaultView?.addEventListener('resize', scheduleDiscovery);
          subscriptions.set(doc, () => {
            observer.disconnect();
            doc.removeEventListener('scroll', schedule, true);
            doc.removeEventListener('load', scheduleDiscovery, true);
            doc.defaultView?.removeEventListener('resize', scheduleDiscovery);
          });
        }
        for (const frame of doc.querySelectorAll('iframe')) {
          if (!frame.getClientRects().length) continue;
          try { if (frame.contentDocument) subscribe(frame.contentDocument, depth + 1); } catch {}
        }
      };
      if (discover) {
        discover = false;
        subscribe(document, 0);
        for (const [doc, cleanup] of subscriptions) if (!docs.has(doc)) { cleanup(); subscriptions.delete(doc); }
        targets.current = adminScrollTargets(document);
      }
      const next = {
        visible: targets.current.length > 0,
        up: targets.current.some(element => element.scrollTop > 2),
        down: targets.current.some(element => element.scrollTop + element.clientHeight < element.scrollHeight - 2),
      };
      setState(previous => previous.visible === next.visible && previous.up === next.up && previous.down === next.down ? previous : next);
    };
    function schedule() { if (!pending) pending = requestAnimationFrame(refresh); }
    function scheduleDiscovery() { discover = true; schedule(); }
    schedule();
    return () => { cancelAnimationFrame(pending); for (const cleanup of subscriptions.values()) cleanup(); };
  }, []);

  const jump = (end: boolean) => {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    // Re-read at click time too: a newly opened section may have mounted since
    // the previous animation-frame measurement.
    for (const element of adminScrollTargets(document)) element.scrollTo({ top: end ? element.scrollHeight : 0, behavior });
  };

  if (!state.visible) return null;
  return <div className="adminScrollControls" data-admin-scroll-controls role="group" aria-label="Page scroll controls">
    <button type="button" aria-label="Go to top" title="একদম উপরে যান" disabled={!state.up} onClick={() => jump(false)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
    </button>
    <button type="button" aria-label="Go to bottom" title="একদম নিচে যান" disabled={!state.down} onClick={() => jump(true)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>
  </div>;
}
