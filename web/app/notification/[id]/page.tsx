"use client";
import { useEffect, useState } from "react";
import "../../components/notification-article.css";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
type Notice = { title: string; body: string; fullBody?: string; category: string; imageUrl?: string; createdAt: string };

export default function NotificationArticle({ params }: { params: Promise<{ id: string }> }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    void params.then(({ id }) => {
      const key = "deenislam_web_notification_device";
      let deviceId = localStorage.getItem(key);
      if (!deviceId) {
        deviceId = `web:${crypto.randomUUID?.() || Date.now()}`;
        localStorage.setItem(key, deviceId);
      }
      fetch(`${API}/api/notifications/${encodeURIComponent(id)}?deviceId=${encodeURIComponent(deviceId)}`, { cache: "no-store" })
        .then(response => response.json().then(body => ({ response, body })))
        .then(({ response, body }) => {
          if (!response.ok) throw new Error(body.message || "Notification not found.");
          if (active) setNotice(body.data);
        })
        .catch(value => { if (active) setError(value instanceof Error ? value.message : "Unable to load notification."); });
    });
    return () => { active = false; };
  }, [params]);

  return <main className='noticePage'>
    <article>
      <a href='/'>← Back to Deen Islam</a>
      {error ? <div className='state'>{error}</div> : !notice ? <div className='state'>Loading notification…</div> : <>
        {notice.imageUrl && <img src={notice.imageUrl} alt='' />}
        <small>{notice.category.replace(/_/g, " ").toUpperCase()}</small>
        <h1>{notice.title}</h1>
        <time>{new Date(notice.createdAt).toLocaleString()}</time>
        <i />
        <p>{notice.fullBody || notice.body}</p>
      </>}
    </article>

  </main>;
}
