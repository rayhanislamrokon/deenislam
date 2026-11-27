"use client";

import { adminConfirm } from "../components/adminDialog";
import { useEffect, useMemo, useState } from "react";
import StandaloneAdminNav from "../components/StandaloneAdminNav";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
const authHeaders = () => ({ Authorization: `Bearer ${sessionStorage.getItem("deenislam_admin_token") || ""}` });
type Subscriber = { id: string; email: string; source: "web" | "app"; status: string; createdAt: string };

export default function NewsletterAdminPage() {
  const [embedded, setEmbedded] = useState(false);
  const [items, setItems] = useState<Subscriber[]>([]);
  const [summary, setSummary] = useState({ total: 0, web: 0, app: 0 });
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const visible = useMemo(() => items.filter((item) => item.email.includes(query.trim().toLowerCase())), [items, query]);

  async function readJson(response: Response) {
    const raw = await response.text();
    try {
      return raw ? JSON.parse(raw) : {};
    } catch {
      throw new Error(response.status === 404
        ? "Newsletter API is not active. Restart the DeenIslam backend server."
        : "The newsletter API returned HTML instead of JSON. Check NEXT_PUBLIC_API_URL and restart the admin panel.");
    }
  }

  async function load() {
    setLoading(true);
    try {
      const response = await fetch(`${API}/api/admin/newsletter?refresh=${Date.now()}`, { headers: authHeaders(), cache: "no-store" });
      const body = await readJson(response);
      if (!response.ok) throw new Error(body.message || "Unable to load subscribers.");
      setItems(body.data || []);
      setSummary(body.summary || { total: 0, web: 0, app: 0 });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load subscribers.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setEmbedded(new URLSearchParams(window.location.search).get("embedded") === "1" || window.self !== window.top);
    void load();
  }, []);

  async function remove(item: Subscriber) {
    if (!await adminConfirm(`Remove ${item.email} from the newsletter?`)) return;
    const response = await fetch(`${API}/api/admin/newsletter/${item.id}`, { method: "DELETE", headers: authHeaders() });
    const body = await readJson(response).catch(() => ({}));
    setMessage(body.message || (response.ok ? "Subscriber removed." : "Unable to remove subscriber."));
    if (response.ok) void load();
  }

  function exportCsv() {
    const rows = [["Email", "Source", "Subscribed at"], ...visible.map((item) => [item.email, item.source, new Date(item.createdAt).toISOString()])];
    const csv = rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "deenislam-newsletter-subscribers.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return <div className={`newsletterAdmin ${embedded ? "embedded" : ""}`}>{!embedded && <StandaloneAdminNav active="Newsletter"/>}<main>
    <header><div><small>COMMUNICATION</small><h1>Newsletter Subscribers</h1><p>Web and mobile App subscriptions appear here automatically.</p></div><button onClick={exportCsv} disabled={!visible.length}>Export CSV</button></header>
    <section className="stats"><article><span>Total subscribers</span><strong>{summary.total}</strong></article><article><span>From Web</span><strong>{summary.web}</strong></article><article><span>From App</span><strong>{summary.app}</strong></article></section>
    <section className="panel"><div className="toolbar"><div><h2>Subscriber list</h2><p>{visible.length} email{visible.length === 1 ? "" : "s"}</p></div><input value={query} onChange={(event) => setQuery(event.target.value.toLowerCase())} placeholder="Search email address..."/></div>
      {message && <p className="message">{message}</p>}
      {loading ? <div className="empty">Loading subscribers...</div> : visible.length ? <div className="table"><div className="thead"><b>Email</b><b>Source</b><b>Subscribed</b><b>Action</b></div>{visible.map((item) => <div className="row" key={item.id}><strong>{item.email}</strong><span className={`source ${item.source}`}>{item.source}</span><span>{new Date(item.createdAt).toLocaleString()}</span><button onClick={() => void remove(item)}>Remove</button></div>)}</div> : <div className="empty"><b>No subscribers found</b><span>New subscriptions from the Web and App will appear here.</span></div>}
    </section>
  </main><style jsx>{`
    .newsletterAdmin{min-height:100vh;background:#f3f8f4;color:#183e30;font-family:Arial,sans-serif}.newsletterAdmin main{margin-left:255px;padding:34px;max-width:1500px}.newsletterAdmin.embedded main{max-width:none;margin-left:0;padding:28px 30px}header{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:24px}header small{color:#b88619;font-weight:900;letter-spacing:1.7px}h1{margin:7px 0 5px;font-family:Georgia,serif;font-size:34px}header p,.toolbar p{margin:0;color:#667a70}header button{padding:13px 20px;border:0;border-radius:11px;background:#087a4d;color:white;font-weight:800}.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:20px}.stats article{padding:22px;border:1px solid #d7e6dc;border-radius:16px;background:white;box-shadow:0 8px 24px rgba(20,70,49,.05)}.stats span{display:block;color:#657a70;font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.8px}.stats strong{display:block;margin-top:8px;color:#087a4d;font-size:32px}.panel{border:1px solid #d7e6dc;border-radius:18px;background:white;overflow:hidden;box-shadow:0 10px 32px rgba(20,70,49,.06)}.toolbar{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:22px;border-bottom:1px solid #dce8e0}.toolbar h2{margin:0 0 5px}.toolbar input{width:min(360px,100%);padding:13px 15px;border:1px solid #cddfd4;border-radius:11px;outline:none}.message{margin:16px 22px;padding:12px;border-radius:10px;background:#fff3df;color:#8a5b00;border:1px solid #eed49b}.thead,.row{display:grid;grid-template-columns:minmax(260px,2fr) 100px minmax(180px,1fr) 90px;align-items:center;gap:14px;padding:15px 22px}.thead{background:#eef7f1;color:#587066;font-size:11px;text-transform:uppercase;letter-spacing:.8px}.row{border-top:1px solid #edf2ee}.row>strong{overflow-wrap:anywhere}.source{width:max-content;padding:6px 10px;border-radius:999px;background:#e8f3ff;color:#2869a5;font-size:11px;font-weight:900;text-transform:uppercase}.source.app{background:#e5f6ec;color:#087a4d}.row button{padding:9px;border:0;border-radius:9px;background:#fff0ee;color:#bd3b2e;font-weight:800}.empty{min-height:260px;display:grid;place-content:center;gap:8px;text-align:center;color:#718078}.empty b{color:#284d3e;font-size:18px}@media(max-width:900px){.newsletterAdmin main,.newsletterAdmin.embedded main{margin-left:0;padding:72px 16px 24px}.newsletterAdmin.embedded main{padding-top:20px}.stats{grid-template-columns:1fr}.toolbar,header{align-items:stretch;flex-direction:column}.thead{display:none}.row{grid-template-columns:1fr auto}.row>span:nth-of-type(2){grid-column:1/-1}.row button{grid-column:2;grid-row:1}}
  `}</style></div>;
}
