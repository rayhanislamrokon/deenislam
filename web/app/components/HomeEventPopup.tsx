import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import "./home-event-popup.css";

type Popup = { id: string; imageUrl?: string; link?: string; updatedAt?: string; animation?: "none" | "fade" | "zoom" | "slide" };

export function HomepagePopup({ api }: { api: string }) {
  const [popup, setPopup] = useState<Popup | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(api + "/api/homepage-popup", { signal: controller.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : null)
      .then(result => { if (!controller.signal.aborted && result?.data?.imageUrl) setPopup(result.data); })
      .catch(() => {});
    return () => controller.abort();
  }, [api]);
  return popup ? <PopupDialog key={popup.updatedAt || popup.imageUrl} popup={popup} /> : null;
}

function PopupDialog({ popup }: { popup: Popup }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const dismissed = useRef(false);
  const key = `homepage-popup:${popup.id}:${popup.updatedAt || popup.imageUrl}`;
  const target = popup.link && (/^https?:\/\//i.test(popup.link) || /^\/(?![\/\\])/.test(popup.link))
    ? popup.link
    : undefined;

  useEffect(() => {
    const image = new Image();
    image.onload = () => {
      if (dismissed.current || !dialog.current || dialog.current.open) return;
      try { if (sessionStorage.getItem(key)) return; } catch {}
      dialog.current.showModal();
    };
    image.src = popup.imageUrl || "";
    return () => { image.onload = null; };
  }, [popup.imageUrl, key]);

  function dismiss() {
    dismissed.current = true;
    try { sessionStorage.setItem(key, "1"); } catch {}
  }

  return (
    <dialog
      ref={dialog}
      className="home-event-popup"
      data-animation={popup.animation || "none"}
      aria-label="Homepage announcement"
      onClose={dismiss}
      onClick={click => { if (click.target === click.currentTarget) dialog.current?.close(); }}
    >
      <div className="home-event-popup-card">
        {target
          ? <a href={target} onClick={dismiss}><img src={popup.imageUrl} alt="Open announcement" /></a>
          : <img src={popup.imageUrl} alt="Homepage announcement" />}
        <button type="button" aria-label="Close announcement" autoFocus onClick={() => dialog.current?.close()}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
    </dialog>
  );
}
