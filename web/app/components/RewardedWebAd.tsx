"use client";

import { useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    googletag?: {
      cmd: Array<() => void>;
      enums: { OutOfPageFormat: { REWARDED: string } };
      defineOutOfPageSlot: (path: string, format: string) => any;
      pubads: () => any;
      enableServices: () => void;
      display: (slot: any) => void;
      destroySlots: (slots?: any[]) => boolean;
    };
  }
}

const SCRIPT_ID = "google-publisher-tag";
const SCRIPT_SRC = "https://securepubads.g.doubleclick.net/tag/js/gpt.js";
const AD_UNIT_PATH = process.env.NEXT_PUBLIC_GAM_REWARDED_AD_UNIT_PATH || "";

type Props = {
  disabled?: boolean;
  onReward: (payload: { amount: number; type: string; eventId: string }) => Promise<void>;
};

function loadGpt() {
  if (window.googletag?.pubads) return Promise.resolve();
  window.googletag = window.googletag || ({ cmd: [] } as any);
  return new Promise<void>((resolve, reject) => {
    const old = document.getElementById(SCRIPT_ID) as HTMLScriptElement | null;
    if (old) {
      old.addEventListener("load", () => resolve(), { once: true });
      old.addEventListener("error", () => reject(new Error("Google Ad Manager could not load.")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google Ad Manager could not load."));
    document.head.appendChild(script);
  });
}

export function RewardedWebAd({ disabled, onReward }: Props) {
  const [status, setStatus] = useState<"idle" | "loading" | "showing" | "saving">("idle");
  const [message, setMessage] = useState("");
  const mounted = useRef(true);

  useEffect(() => () => { mounted.current = false; }, []);

  const watch = async () => {
    if (disabled || status !== "idle") return;
    if (!AD_UNIT_PATH || !/^\/\d+\/.+/.test(AD_UNIT_PATH)) {
      setMessage("Rewarded ad unit is not configured yet. Add the Google Ad Manager ad-unit path to NEXT_PUBLIC_GAM_REWARDED_AD_UNIT_PATH.");
      return;
    }
    setMessage("");
    setStatus("loading");
    try {
      await loadGpt();
      const googletag = window.googletag;
      if (!googletag) throw new Error("Google Ad Manager is unavailable.");
      googletag.cmd.push(() => {
        const slot = googletag.defineOutOfPageSlot(AD_UNIT_PATH, googletag.enums.OutOfPageFormat.REWARDED);
        if (!slot) {
          setStatus("idle");
          setMessage("Rewarded ads are not supported in this browser or viewport.");
          return;
        }
        const pubads = googletag.pubads();
        let granted = false;
        let opened = false;
        const cleanup = () => {
          window.clearTimeout(noFillTimer);
          googletag.destroySlots([slot]);
        };
        const ready = (event: any) => {
          if (event.slot !== slot) return;
          opened = Boolean(event.makeRewardedVisible());
          if (opened) setStatus("showing");
          else {
            cleanup();
            setStatus("idle");
            setMessage("The rewarded ad could not be displayed. Please try again.");
          }
        };
        const reward = (event: any) => {
          if (event.slot !== slot || granted) return;
          granted = true;
          setStatus("saving");
          const amount = Number(event.payload?.amount) || 1;
          const type = String(event.payload?.type || "ai_progress");
          void onReward({ amount, type, eventId: crypto.randomUUID() })
            .then(() => mounted.current && setMessage("Ad completed — your verified progress has been updated."))
            .catch((reason) => mounted.current && setMessage(reason instanceof Error ? reason.message : "Reward could not be saved."));
        };
        const closed = (event: any) => {
          if (event.slot !== slot) return;
          cleanup();
          setStatus("idle");
          if (!granted) setMessage("The ad was closed before completion, so no progress was added.");
        };
        pubads.addEventListener("rewardedSlotReady", ready);
        pubads.addEventListener("rewardedSlotGranted", reward);
        pubads.addEventListener("rewardedSlotClosed", closed);
        slot.addService(pubads);
        googletag.enableServices();
        googletag.display(slot);
        const noFillTimer = window.setTimeout(() => {
          if (opened || granted) return;
          cleanup();
          setStatus("idle");
          setMessage("No rewarded ad is available right now. Please try again shortly.");
        }, 15000);
      });
    } catch (reason) {
      setStatus("idle");
      setMessage(reason instanceof Error ? reason.message : "Unable to load a rewarded ad.");
    }
  };

  const label = status === "loading" ? "Loading rewarded ad…" : status === "showing" ? "Ad is playing…" : status === "saving" ? "Saving progress…" : "▶ Watch a rewarded ad";
  return (
    <div className='rewarded-web-action'>
      <button className='premium-checkout' disabled={disabled || status !== "idle"} onClick={() => void watch()}>{label}</button>
      <small>Complete 20 rewarded ads to receive 10 AI credits. Progress is shared across Web and App.</small>
      {message && <p className={message.startsWith("Ad completed") ? "success" : ""} role='status'>{message}</p>}
    </div>
  );
}
