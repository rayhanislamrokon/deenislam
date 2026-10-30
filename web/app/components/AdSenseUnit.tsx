"use client";

import { useEffect, useRef, useState } from "react";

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
  format = "auto",
}: {
  slot?: string;
  className?: string;
  label?: string;
  format?: "auto" | "horizontal" | "rectangle" | "vertical";
}) {
  const pushed = useRef(false);
  const adRef = useRef<HTMLModElement>(null);
  const [hidden, setHidden] = useState(false);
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
    const ad = adRef.current;
    const updateVisibility = () => {
      const status = ad?.getAttribute("data-ad-status");
      if (status === "filled") setHidden(false);
      if (status === "unfilled") setHidden(true);
    };
    const observer = ad
      ? new MutationObserver(updateVisibility)
      : null;
    observer?.observe(ad!, {
      attributes: true,
      attributeFilter: ["data-ad-status"],
    });
    const fallbackTimer = window.setTimeout(() => {
      if (ad?.getAttribute("data-ad-status") !== "filled") setHidden(true);
    }, 8000);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fallbackTimer);
      observer?.disconnect();
    };
  }, [slot]);

  if (!slot || hidden) return null;
  return (
    <aside className={`adsense-unit ${className}`.trim()} aria-label={label}>
      <small>{label}</small>
      <ins
        ref={adRef}
        className='adsbygoogle'
        style={{ display: "block" }}
        data-ad-client={CLIENT}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive='true'
      />
    </aside>
  );
}
