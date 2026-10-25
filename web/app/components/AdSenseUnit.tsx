"use client";

import { useEffect, useRef } from "react";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const CLIENT = "ca-pub-8168876753473960";

export function AdSenseUnit({
  slot = process.env.NEXT_PUBLIC_ADSENSE_SLOT || "",
  className = "",
  label = "Advertisement",
}: {
  slot?: string;
  className?: string;
  label?: string;
}) {
  const pushed = useRef(false);
  useEffect(() => {
    if (!slot || pushed.current) return;
    let attempts = 0;
    const renderAd = () => {
      if (pushed.current) return;
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
        pushed.current = true;
      } catch {
        attempts += 1;
        if (attempts < 20) window.setTimeout(renderAd, 300);
      }
    };
    const timer = window.setTimeout(renderAd, 0);
    return () => window.clearTimeout(timer);
  }, [slot]);

  if (!slot) return null;
  return (
    <aside className={`adsense-unit ${className}`.trim()} aria-label={label}>
      <small>{label}</small>
      <ins
        className='adsbygoogle'
        style={{ display: "block" }}
        data-ad-client={CLIENT}
        data-ad-slot={slot}
        data-ad-format='auto'
        data-full-width-responsive='true'
      />
    </aside>
  );
}
