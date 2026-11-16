"use client";
import { useCallback, useEffect, useState, useRef } from "react";
import "./web-insights.css";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
type Vital = "LCP" | "INP" | "CLS";
type Insights = {
  metrics: Record<Vital, { p75: number | null; samples: number }>;
  paths: ({ path: string } & Record<Vital, number | null>)[];
  errors: { _id: string; path: string; errorName: string; clickRelated: boolean; createdAt: string; line: number; column?: number; source?: string; message?: string }[];
  errorCount: number; clickErrorCount: number; sessionCount: number; errorSessions: number; clickErrorSessions: number; pageviews: number; limited: boolean;
  funnels: { id: string; name: string; steps: { path: string; count: number }[] }[];
};
function metric(name: Vital, value: number | null) {
  if (value === null) return "No data";
  const limits = { LCP: [2500, 4000], INP: [200, 500], CLS: [.1, .25] }[name];
  const rating = value <= limits[0] ? "Good" : value <= limits[1] ? "Needs improvement" : "Poor";
  return `${name === "LCP" ? (value / 1000).toFixed(2) + "s" : name === "CLS" ? value.toFixed(3) : Math.round(value) + "ms"} · ${rating}`;
}
async function request(path: string, options?: RequestInit) {
  const response = await fetch(API + path, { ...options, headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionStorage.getItem("deenislam_admin_token") || ""}` }, cache: "no-store" });
  if (!response.headers.get("content-type")?.includes("application/json")) throw new Error("Analytics API unavailable. Restart the backend and refresh.");
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || "Request failed.");
  return body;
}
export default function WebInsightsPanels({ days, filterQuery = '' }: { days: number; filterQuery?: string }) {
  const [data, setData] = useState<Insights | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [urlTab, setUrlTab] = useState(false);
  const [clickOnly, setClickOnly] = useState(false);
  const [details, setDetails] = useState(false);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [paths, setPaths] = useState("/\n/quran");
  const [pendingDraft, setPendingDraft] = useState<Record<string, unknown>>({});
  const [notice, setNotice] = useState("");
  const sequence = useRef(0);
  const load = useCallback(async () => {
    const current = ++sequence.current;
    setLoading(true); setError("");
    try { const result = (await request(`/api/admin/web-insights?${filterQuery || `days=${days}`}&clickOnly=${clickOnly}`)).data; if(current === sequence.current) setData(result); }
    catch (e) { if(current === sequence.current) setError(e instanceof Error ? e.message : "Unable to load analytics."); }
    finally { if(current === sequence.current) setLoading(false); }
  }, [days, clickOnly, filterQuery]);
  useEffect(() => { setData(null); void load(); return () => { sequence.current++; }; }, [load]);
  useEffect(() => {
    const timer = window.setInterval(() => { if (document.visibilityState === "visible" && !busy) void load(); }, 15000);
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [load, busy]);
  const save = async () => {
    setBusy(true); setError("");
    try {
      const result = await request("/api/admin/web-insights/funnels", { method: "POST", body: JSON.stringify({ ...pendingDraft, name, paths: paths.split("\n").map(p => p.trim()).filter(Boolean) }) });
      if (result.data?.status === 'pending') {
        setPendingDraft(result.data.draft);
        setNotice(result.message);
        return;
      }
      setPendingDraft({}); setNotice("");
      setCreating(false); setName(""); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save funnel."); }
    finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    setBusy(true);
    try { await request(`/api/admin/web-insights/funnels/${encodeURIComponent(id)}`, { method: "DELETE" }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to remove funnel."); }
    finally { setBusy(false); }
  };
  const count = data ? (clickOnly ? data.clickErrorCount : data.errorCount) : null;
  const errorRate = data?.sessionCount ? 100 * (clickOnly ? data.clickErrorSessions || 0 : data.errorSessions) / data.sessionCount : 0;
  const measured = (["LCP", "INP", "CLS"] as Vital[]).filter(v => data?.metrics[v].p75 != null);
  const good = measured.filter(v => metric(v, data!.metrics[v].p75).endsWith("Good")).length;
  const poor = measured.filter(v => metric(v, data!.metrics[v].p75).endsWith("Poor")).length;
  const percent = (n: number) => measured.length ? Math.round(n / measured.length * 100) : 0;
  const labels = { LCP: "LCP (Largest Contentful Paint)", INP: "INP (Interaction to Next Paint)", CLS: "CLS (Cumulative Layout Shift)" };
  return <section className="webInsights" aria-label="Website performance and conversion">
    {error && <p role="alert" className="wiError">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {data?.limited && <p>Showing the first 50,000 events in this period.</p>}
    <div className="wiGrid clarityCardGrid3">
      <div className="wiCard clarityCard"><div className="wiTabs clarityCardTabs"><button type="button" aria-pressed={!urlTab} onClick={() => setUrlTab(false)}>Performance overview</button><button type="button" aria-pressed={urlTab} onClick={() => setUrlTab(true)}>URL performance</button></div>
        <div className="wiBody">
          {urlTab ? <div className="wiUrlList">{data?.paths.length ? data.paths.map(row => <div className="wiUrlCard" key={row.path}><div className="wiUrlHeading"><span className="wiUrlIcon" aria-hidden="true">&#8599;</span><div><strong title={row.path}>{row.path === "/" ? "Home page" : row.path}</strong><small>{row.path} · 75th percentile</small></div></div><div className="wiUrlMetrics">{(["LCP", "INP", "CLS"] as Vital[]).map(v => { const text = metric(v, row[v]); const [value, rating] = text.split(" · "); return <div className="wiUrlMetric" key={v}><span title={labels[v]}>{v}</span><b>{value}</b><small data-rating={rating || "No data"}>{rating || "No data"}</small></div>; })}</div></div>) : <p className="wiUrlEmpty">No URL measurements yet.</p>}</div> : <><div className="wiRow"><div><strong className="wiNumber">{measured.length ? percent(good) + "/100" : "—/100"}</strong><small>Vitals passing score from {data?.pageviews ?? 0} pageviews</small></div><span className="wiRating">{measured.length ? good === measured.length ? "Good" : "Needs improvement" : "No data"}</span></div><div className="wiSpectrum" aria-label="Measured vital ratings"><i style={{width:percent(good)+"%"}}/><i style={{width:percent(measured.length-good-poor)+"%"}}/><i style={{width:percent(poor)+"%"}}/></div><div className="wiLegend"><span>• {percent(good)}% good</span><span>• {percent(measured.length-good-poor)}% needs improvement</span><span>• {percent(poor)}% poor</span></div><div className="wiMetrics">{(["LCP", "INP", "CLS"] as Vital[]).map(v => <div className="wiMetric wiRow" key={v}><strong>{labels[v]}</strong><b>{metric(v, data?.metrics[v].p75 ?? null)}</b></div>)}</div></>}

        </div>
      </div>
      <div className="wiCard clarityCard"><div className="wiHeader"><strong><span className="wiGrip">&#8801;</span> JavaScript errors</strong><label className="wiCheck">Only show click errors<input type="checkbox" checked={clickOnly} onChange={e => setClickOnly(e.target.checked)} /></label></div><div className="wiBody wiCentered"><div className="wiGaugeRow"><div className="claritySpeedometer"><svg width="140" height="75" viewBox="0 0 140 75"><path d="M15 70 A55 55 0 0 1 125 70" fill="none" stroke="#e2e8f0" strokeWidth="14" strokeLinecap="round"/><path d="M15 70 A55 55 0 0 1 125 70" fill="none" stroke="#10b981" strokeWidth="14" strokeLinecap="round" pathLength="100" strokeDasharray={`${errorRate} 100`} opacity={errorRate > 0 ? 1 : 0}/></svg><div className="speedometerText"><b>{data ? errorRate.toFixed(0)+"%" : "—"}</b></div></div><button type="button" className="wiPrimary" onClick={() => setDetails(!details)}>{details ? "Hide error details" : "Error details"}</button></div><p className="wiMuted">{count ?? "—"} {clickOnly ? "click" : "total"} errors recorded</p>
          {details && <div className="wiErrorDetails" aria-live="polite"><div className="wiRow"><strong>{clickOnly ? "Click-related errors" : "Recent errors"}</strong><button type="button" className="wiRefresh" disabled={loading} onClick={() => void load()}>{loading ? "Loading..." : "Refresh"}</button></div><p className="wiMuted">{clickOnly ? "Errors within 1 second of a click." : "Uncaught JavaScript errors and rejected promises."}</p><div className="wiScroll">{data?.errors.filter(e => !clickOnly || e.clickRelated).length ? data.errors.filter(e => !clickOnly || e.clickRelated).map(e => <div className="wiErrorItem" key={e._id}><div className="wiRow"><strong>{e.errorName}</strong>{e.clickRelated && <small>After click</small>}</div>{e.message && <p>{e.message}</p>}<code>{e.path}</code>{e.source && <small className="wiErrorSource">{e.source}{e.line ? `:${e.line}:${e.column || 0}` : ""}</small>}<time dateTime={e.createdAt}>{new Date(e.createdAt).toLocaleString()}</time></div>) : <div className="wiErrorEmpty"><strong>{clickOnly ? "No click-related errors" : "No errors recorded"}</strong><p>{clickOnly && !!data?.errorCount ? "Turn off the click filter to see other errors." : "New website errors will appear here automatically."}</p></div>}</div><small>Latest 100 matching errors ? {data?.sessionCount || 0} tracked sessions</small></div>}

        </div></div>
      <div className="wiCard clarityCard"><h3><span className="wiGrip">&#8801;</span> Conversion Funnels</h3><div className="wiBody wiCentered">{!creating && !data?.funnels.length && <div className="wiFunnelIntro"><div className="wiMosque">&#128332;</div><strong>Explore Islamic User Journeys</strong><p className="wiMuted">Track conversion from Landing Page → Quran Reader →<br /> Audio Download → Daily Dhikr.</p></div>}<button className="wiPrimary" type="button" onClick={() => setCreating(!creating)}>{creating ? "Cancel" : "+ Create New Funnel"}</button>
        {creating && <div className="wiForm"><label>Funnel name<input value={name} onChange={e => setName(e.target.value)} maxLength={80} placeholder="Home to Quran" /></label><label>Page paths · one per line<textarea value={paths} onChange={e => setPaths(e.target.value)} rows={4} /></label><small>2–6 steps. Subpages also match; / matches only the homepage.</small><button type="button" disabled={busy || !name.trim()} onClick={() => void save()}>{busy ? "Saving…" : "Save funnel"}</button></div>}
        <div className="wiScroll">{data?.funnels.map(f => <div className="wiPath" key={f.id}><div className="wiRow"><strong>{f.name}</strong><button type="button" disabled={busy} onClick={() => void remove(f.id)} aria-label={`Delete ${f.name}`}>Delete</button></div>{f.steps.map((s, i) => <div className="wiStep" key={i}><div className="wiRow"><span>{i + 1}. {s.path}</span><b>{s.count}</b></div><progress value={s.count} max={f.steps[0].count || 1} /></div>)}<small>{f.steps[0].count ? (100 * f.steps[f.steps.length - 1].count / f.steps[0].count).toFixed(1) + "% conversion" : "No visits yet"}</small></div>)}</div>
      </div></div>
    </div>
  </section>;
}
