"use client";

import { useEffect, useState } from "react";
import "./personal-history.css";

type WorkSummary = { adds: number; edits: number; seconds: number; clicks: number };

type HistoryRow = {
  id: string;
  action: string;
  path: string;
  contentLabel?: string;
  contentTitle?: string;
  resourceType?: string;
  status?: string;
  success?: boolean;
  revision?: number;
  createdAt: string;
  updatedAt?: string;
  reviewedAt?: string;
};

const formatDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short",
});
const label = (value: string) => value.replace(/[-_]/g, " ");

export default function PersonalHistory({ kind, token, api }: {
  kind: "activity" | "requests";
  token: string;
  api: string;
}) {
  const [rows, setRows] = useState<HistoryRow[]>([]);
  const [summary, setSummary] = useState<WorkSummary | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState("");
  const [days, setDays] = useState(60);
  const [action, setAction] = useState("");
  const [status, setStatus] = useState("");
  const [reviewFilter, setReviewFilter] = useState("");
  const [state, setState] = useState<{ loading: boolean; error?: string }>({ loading: true });
  const activity = kind === "activity";
  const activityAction = activity ? action : "";
  const activityStatus = activity ? status : "";
  useEffect(() => {
    const request = new AbortController();
    const endpoint = activity ? "/api/admin/activity-log/mine" : "/api/admin/content-requests/history";
    async function load() {
      try {
        const params = new URLSearchParams({ days: String(days), action: activityAction, status: activityStatus });
        const response = await fetch(api.replace(/\/$/, "") + endpoint + "?" + params, {
          headers: { Authorization: "Bearer " + token },
          cache: "no-store",
          signal: request.signal,
        });
        const body = await response.json().catch(() => null);
        if (!response.ok || !Array.isArray(body?.data)) throw Error(body?.message || "Unable to load history.");
        if (!request.signal.aborted) {
          setRows(body.data);
          setSummary(body.summary ?? null);
          setState({ loading: false });
        }
      } catch (error) {
        if (!request.signal.aborted) {
          setRows([]);
          setSummary(null);
          setState({ loading: false, error: error instanceof Error ? error.message : "Unable to load history." });
        }
      }
    }
    void load();
    return () => request.abort();
  }, [activity, activityAction, activityStatus, api, days, refresh, token]);
  const visible = rows.filter(row => {
    const saveStatus = row.status === "saved" ? "saved" : "submitted";
    const reviewStatus = row.status || "pending";
    if (!activity && (
      (action && row.action !== action) ||
      (status && saveStatus !== status) ||
      (reviewFilter && reviewStatus !== reviewFilter)
    )) return false;
    return [row.action, row.path, row.contentLabel, row.contentTitle, row.status, activity ? "" : saveStatus]
      .join(" ").toLowerCase().includes(search.trim().toLowerCase());
  });
  const requestCounts = [
    ["Added", rows.filter(row => row.action === "add").length],
    ["Edited", rows.filter(row => row.action === "edit").length],
    ["Saved", rows.filter(row => row.status === "saved").length],
    ["Approved", rows.filter(row => row.status === "approved").length],
    ["Rejected", rows.filter(row => row.status === "rejected").length],
  ] as const;
  return <section className="personalHistory" aria-busy={state.loading}>
    <header>
      <div><h2>{activity ? "My Activity Log" : "My Add & Edit History"}</h2>
        <p>{activity ? "Activity recorded for your admin account in the selected period." : "Saved changes and review activity from the last 60 days."} All times shown in Dhaka time.</p></div>
      <div className="personalHistoryHeaderControls">
        <label>Time range<select value={days} onChange={event => { setState({ loading: true }); setSummary(null); setRows([]); setDays(Number(event.target.value)); }}>
          <option value={1}>Last 24 hours</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={60}>Last 60 days</option>
        </select></label>
        <button type="button" disabled={state.loading} onClick={() => { setState({ loading: true }); setRefresh(value => value + 1); }}>Refresh</button>
      </div>
    </header>
    {activity && <div className="personalHistorySummary" aria-label="Activity totals for the selected time range">
      <div><span>Add actions</span><strong>{summary?.adds.toLocaleString() ?? "?"}</strong><small>Successful content submissions and saves</small></div>
      <div><span>Edit actions</span><strong>{summary?.edits.toLocaleString() ?? "?"}</strong><small>Successful content update operations</small></div>
      <div><span>Active work time</span><strong>{summary ? (summary.seconds ? Math.floor(summary.seconds / 3600) + "h " + Math.floor(summary.seconds % 3600 / 60) + "m " + summary.seconds % 60 + "s" : "0m") : "?"}</strong><small>Visible panel time following interaction</small></div>
      <div><span>Clicks per minute</span><strong>{summary?.seconds ? (summary.clicks * 60 / summary.seconds).toFixed(1) : "?"}</strong><small>{summary ? summary.clicks.toLocaleString() + " clicks recorded" : "Average during tracked work"}</small></div>
    </div>}
    {!activity && <div className="personalHistorySummary" aria-label="Request history totals for the selected time range">
      {requestCounts.map(([title, count]) => <div key={title}><span>{title}</span><strong>{state.loading || state.error ? "?" : count.toLocaleString()}</strong><small>{days === 1 ? "Last 24 hours" : "Last " + days + " days"}</small></div>)}
    </div>}
    <div className="personalHistoryFilters">
    <label>Search records<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Content, action or status" /></label>
      {activity && <>
        <label>Action<select value={action} onChange={event => { setState({ loading: true }); setRows([]); setAction(event.target.value); }}>
          <option value="">All actions</option><option value="create">Add</option><option value="update">Edit</option><option value="delete">Delete</option>
          <option value="login">Login</option><option value="login_code_requested">Login code requested</option><option value="login_failed">Login failed</option><option value="action">Other</option>
        </select></label>
        <label>Status<select value={status} onChange={event => { setState({ loading: true }); setRows([]); setStatus(event.target.value); }}>
          <option value="">All statuses</option><option value="success">Successful</option><option value="failed">Failed</option>
        </select></label>
        <button type="button" disabled={!search && !action && !status && days === 60} onClick={() => {
          if (action || status || days !== 60) { setState({ loading: true }); setRows([]); }
          if (days !== 60) setSummary(null);
          setSearch(""); setDays(60); setAction(""); setStatus("");
        }}>Reset filters</button>
      </>}
      {!activity && <>
        <label>Action<select value={action} onChange={event => setAction(event.target.value)}>
          <option value="">All actions</option><option value="add">Add</option><option value="edit">Edit</option>
        </select></label>
        <label>Status<select value={status} onChange={event => setStatus(event.target.value)}>
          <option value="">All statuses</option><option value="saved">Saved</option><option value="submitted">Submitted</option>
        </select></label>
        <label>Review status<select value={reviewFilter} onChange={event => setReviewFilter(event.target.value)}>
          <option value="">All review statuses</option><option value="pending">Pending</option><option value="processing">In review</option>
          <option value="approved">Approved</option><option value="rejected">Rejected</option>
          <option value="saved">Review not recorded</option><option value="review result unavailable">Unavailable</option>
        </select></label>
        <button type="button" disabled={!search && !action && !status && !reviewFilter && days === 60} onClick={() => {
          if (days !== 60) { setState({ loading: true }); setRows([]); }
          setSearch(""); setAction(""); setStatus(""); setReviewFilter(""); setDays(60);
        }}>Reset filters</button>
      </>}
    </div>
    {state.error && <p role="alert">{state.error}</p>}
    {state.loading && !rows.length ? <p role="status">Loading history…</p> : !state.error && (
      <div className="personalHistoryTable"><table>
        <thead><tr><th scope="col">Action</th><th scope="col">{activity ? "Details" : "Content"}</th><th scope="col">Status</th><th scope="col">{activity ? "Date & time" : "Submitted / saved"}</th>{!activity && <th scope="col">Review status</th>}</tr></thead>
        <tbody>{visible.map(row => {
          const date = new Date(row.createdAt);
          const status = activity ? (row.success ? "Successful" : "Failed") : row.status === "saved" ? "Saved" : "Submitted";
          const reviewStatus = row.status === "saved" ? "Review not recorded"
            : row.status === "processing" ? "In review"
            : row.status === "review result unavailable" ? "Unavailable"
            : row.status || "Pending";
          const reviewed = row.reviewedAt ? new Date(row.reviewedAt) : null;
          const badge = <span className="personalHistoryStatus" data-status={status.toLowerCase()}>{status}</span>;
          return <tr key={row.id}>
            <td>{label(row.action)}</td>
            <td><strong>{row.contentLabel || row.contentTitle || label(row.resourceType || row.path.split("/")[3] || "Account")}</strong>
              {!activity && row.revision && row.revision > 1 ? <small>Revision {row.revision}</small> : null}</td>
            <td>{badge}</td>
            <td>{Number.isFinite(date.getTime()) ? formatDate.format(date) : "—"}</td>
            {!activity && <td><span className="personalHistoryStatus" data-status={reviewStatus.toLowerCase()}>{reviewStatus}</span>
              {reviewed && Number.isFinite(reviewed.getTime()) && <small>Reviewed {formatDate.format(reviewed)}</small>}
            </td>}
          </tr>;
        })}</tbody>
      </table>{!visible.length && <p>{search || action || status || reviewFilter ? "No matching records." : "No history recorded yet."}</p>}</div>
    )}
  </section>;
}
