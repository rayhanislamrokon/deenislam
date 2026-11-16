"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");

type DailyAnalytics = {
  date: string;
  installs: number;
  opens: number;
  webVisitors: number;
  webVisits: number;
  activeWebVisitors: number;
  activeUsers?: number;
};

type AnalyticsPayload = {
  daily: DailyAnalytics[];
  totals: { installs: number; opens: number; webVisitors: number; webVisits: number };
};

const dateValue = (date: Date) => {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};

export default function VisitorAnalyticsSummary() {
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(7);
  const [selectedDate, setSelectedDate] = useState("");
  const [hoveredBarDate, setHoveredBarDate] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const token = sessionStorage.getItem("deenislam_admin_token") || "";
      const to = new Date();
      const from = new Date();
      from.setDate(to.getDate() - rangeDays + 1);
      const query = new URLSearchParams({ from: dateValue(from), to: dateValue(to) });
      const response = await fetch(`${API}/api/admin/analytics?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "Unable to load visitor analytics.");
      const nextData = body.data as AnalyticsPayload;
      setData(nextData);
      setSelectedDate((current) =>
        nextData.daily.some((day) => day.date === current)
          ? current
          : nextData.daily.at(-1)?.date || ""
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to load visitor analytics.");
    } finally {
      setLoading(false);
    }
  }, [rangeDays]);

  useEffect(() => {
    void load();
  }, [load]);

  // Derived stats
  const maxVisits = useMemo(() => {
    if (!data?.daily?.length) return 1;
    return Math.max(1, ...data.daily.map((d) => d.webVisits || 0));
  }, [data]);

  const peakDay = useMemo(() => {
    if (!data?.daily?.length) return null;
    return data.daily.reduce(
      (max, d) => ((d.webVisits || 0) > (max?.webVisits || 0) ? d : max),
      data.daily[0]
    );
  }, [data]);

  const visitsPerVisitor = useMemo(() => {
    if (!data?.totals.webVisitors) return "1.0";
    return (data.totals.webVisits / data.totals.webVisitors).toFixed(1);
  }, [data]);

  const selectedDay = data?.daily.find((day) => day.date === selectedDate);
  const activeHoverOrSelected = hoveredBarDate
    ? data?.daily.find((d) => d.date === hoveredBarDate)
    : selectedDay;

  const exportPdf = () => {
    if (!data?.daily.length) return;
    const reportWindow = window.open("", "_blank");
    if (!reportWindow) {
      setError("Please allow pop-ups to export the analytics PDF.");
      return;
    }
    reportWindow.opener = null;
    const period = `${data.daily[0].date} to ${data.daily.at(-1)?.date || data.daily[0].date}`;
    const rows = data.daily
      .map(
        (day) => `
      <tr>
        <td><strong>${day.date}</strong></td>
        <td>${day.webVisits || 0}</td>
        <td>${day.activeWebVisitors || 0}</td>
        <td>${day.installs || 0}</td>
        <td>${day.opens || 0}</td>
        <td>${day.activeUsers || 0}</td>
      </tr>`
      )
      .join("");
    reportWindow.document.write(`<!doctype html>
      <html><head><title>DeenIslam Executive Analytics - ${period}</title>
      <style>
        @page{size:A4 landscape;margin:12mm}*{box-sizing:border-box}
        body{margin:0;color:#183d30;font:12px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:#fff}
        header{display:flex;justify-content:space-between;align-items:flex-end;padding:24px 28px;border-radius:14px;background:linear-gradient(135deg,#043328,#08754b);color:#fff}
        h1{margin:0 0 6px;font-size:24px;font-weight:800;letter-spacing:-0.5px}
        header p{margin:0;color:#d6eee3;font-size:12px}
        .brand{font-weight:900;letter-spacing:1px;color:#e9c46a;font-size:14px}
        .summary{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:18px 0}
        .summary div{padding:16px;border:1px solid #d9e8df;border-radius:12px;background:#fbfdfc}
        .summary small,.summary strong{display:block}
        .summary small{color:#61786e;font-size:10px;text-transform:uppercase;font-weight:700}
        .summary strong{margin-top:6px;color:#06513f;font-size:26px;font-weight:800}
        table{width:100%;border-collapse:collapse;margin-top:10px}
        th,td{padding:11px 12px;border-bottom:1px solid #dfe9e3;text-align:left}
        th{background:#edf7f1;color:#184533;font-size:11px;font-weight:800;text-transform:uppercase}
        tbody tr:nth-child(even){background:#f9fcf9}
        footer{margin-top:20px;padding-top:12px;border-top:1px solid #e2ece6;color:#71857b;font-size:10px;display:flex;justify-content:space-between}
        @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
      </style></head><body>
      <header><div><div class="brand">★ DEEN ISLAM EXECUTIVE AUDIENCE REPORT</div><h1>Visitor and Installation Analytics</h1><p>Date Span: ${period} (${rangeDays} days total)</p></div><div class="brand">DEENISLAM CONSOLE</div></header>
      <section class="summary">
        <div><small>Unique Web Visitors</small><strong>${(data.totals.webVisitors || 0).toLocaleString()}</strong></div>
        <div><small>Total Web Page Visits</small><strong>${(data.totals.webVisits || 0).toLocaleString()}</strong></div>
        <div><small>App First Launches</small><strong>${(data.totals.installs || 0).toLocaleString()}</strong></div>
        <div><small>Recorded App Opens</small><strong>${(data.totals.opens || 0).toLocaleString()}</strong></div>
      </section>
      <table><thead><tr><th>Date</th><th>Web Visits</th><th>Web Visitors</th><th>App Installs</th><th>App Opens</th><th>Active Users</th></tr></thead><tbody>${rows}</tbody></table>
      <footer><span>Generated from DeenIslam Admin Console</span><span>Time: ${new Date().toLocaleString()}</span></footer>
      <script>window.addEventListener('load',()=>{setTimeout(()=>window.print(),150)});<\/script>
      </body></html>`);
    reportWindow.document.close();
  };

  return (
    <section className="visitorAnalytics">
      {/* 1. SECTION HEADER BAR */}
      <header>
        <div>
          <span className="visitorAnalyticsBadge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            AUDIENCE &amp; TRAFFIC INTELLIGENCE
          </span>
          <h2>Visitor and Installation Analytics</h2>
          <p>
            Real-time tracking of unique web browsers, page sessions, and mobile application activity for the past {rangeDays} days.
          </p>
        </div>

        <div className="visitorAnalyticsActions">
          <div className="visitorRange" aria-label="Analytics date range">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                className={rangeDays === days ? "active" : ""}
                aria-pressed={rangeDays === days}
                onClick={() => setRangeDays(days)}
              >
                {days}D
              </button>
            ))}
          </div>

          <button
            className="visitorPdf"
            type="button"
            onClick={exportPdf}
            disabled={!data?.daily.length}
            title="Export analytical PDF report"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Save PDF</span>
          </button>

          <button
            className={`visitorRefresh ${loading ? "isRefreshing" : ""}`}
            type="button"
            onClick={() => void load()}
            disabled={loading}
          >
            <svg
              className={loading ? "spin" : ""}
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </header>

      {error && <p className="visitorAnalyticsError">{error}</p>}

      {/* 2. FOUR LUXURY HERO METRIC CARDS */}
      <div className="visitorMetricGrid">
        {/* Metric 1: Web Visitors */}
        <article className="visitorCard visitorCardVisitors">
          <div className="visitorCardHead">
            <span className="visitorCardIcon iconVisitors">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <small>Web Visitors</small>
          </div>
          <strong>{(data?.totals.webVisitors || 0).toLocaleString()}</strong>
          <div className="visitorCardFooter">
            <span className="visitorFootNote">Unique browsers</span>
            <span className="visitorTrendPill pillEmerald">Active Audience</span>
          </div>
        </article>

        {/* Metric 2: Web Visits */}
        <article className="visitorCard visitorCardVisits">
          <div className="visitorCardHead">
            <span className="visitorCardIcon iconVisits">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </span>
            <small>Web Visits</small>
          </div>
          <strong>{(data?.totals.webVisits || 0).toLocaleString()}</strong>
          <div className="visitorCardFooter">
            <span className="visitorFootNote">Website page sessions</span>
            <span className="visitorTrendPill pillTeal">~{visitsPerVisitor} p/visitor</span>
          </div>
        </article>

        {/* Metric 3: App Installs */}
        <article className="visitorCard visitorCardInstalls">
          <div className="visitorCardHead">
            <span className="visitorCardIcon iconInstalls">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                <line x1="12" y1="18" x2="12.01" y2="18" />
              </svg>
            </span>
            <small>App Installs</small>
          </div>
          <strong>{(data?.totals.installs || 0).toLocaleString()}</strong>
          <div className="visitorCardFooter">
            <span className="visitorFootNote">First app launches</span>
            <span className="visitorTrendPill pillAmber">Mobile Stores</span>
          </div>
        </article>

        {/* Metric 4: App Opens */}
        <article className="visitorCard visitorCardOpens">
          <div className="visitorCardHead">
            <span className="visitorCardIcon iconOpens">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
            </span>
            <small>App Opens</small>
          </div>
          <strong>{(data?.totals.opens || 0).toLocaleString()}</strong>
          <div className="visitorCardFooter">
            <span className="visitorFootNote">Recorded app activity</span>
            <span className="visitorTrendPill pillPurple">Active Sessions</span>
          </div>
        </article>
      </div>

      {/* 3. INTERACTIVE VISUAL TIMELINE & BAR CHART */}
      {!!data?.daily.length && (
        <div className="visitorVisualChartBox">
          <div className="visitorChartHeader">
            <div className="visitorChartTitle">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#087a4d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
              </svg>
              <b>Daily Traffic &amp; Engagement Activity</b>
              <span>Click any bar or row to inspect day details</span>
            </div>
            {peakDay && (
              <div className="visitorPeakBadge">
                <span>Peak Day:</span>
                <b>
                  {new Date(`${peakDay.date}T00:00:00`).toLocaleDateString([], { month: "short", day: "numeric" })}
                </b>
                <i>({peakDay.webVisits} visits)</i>
              </div>
            )}
          </div>

          {/* Bar Chart Bars */}
          <div className="visitorBarsContainer">
            {data.daily.map((day) => {
              const isSelected = selectedDate === day.date;
              const isHovered = hoveredBarDate === day.date;
              const heightPercent = Math.max(12, Math.round(((day.webVisits || 0) / maxVisits) * 100));
              const isPeak = peakDay?.date === day.date && day.webVisits > 0;

              return (
                <div
                  key={day.date}
                  className={`visitorBarCol ${isSelected ? "selected" : ""} ${isPeak ? "isPeak" : ""}`}
                  onClick={() => setSelectedDate(day.date)}
                  onMouseEnter={() => setHoveredBarDate(day.date)}
                  onMouseLeave={() => setHoveredBarDate(null)}
                >
                  <div className="visitorBarTooltip">
                    <b>{day.webVisits || 0} visits</b>
                    <small>{day.activeWebVisitors || 0} visitors</small>
                  </div>
                  <div className="visitorBarTrack">
                    <div
                      className="visitorBarFill"
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="visitorBarDate">
                    {new Date(`${day.date}T00:00:00`).toLocaleDateString([], {
                      month: "numeric",
                      day: "numeric",
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. RECENT DAILY BREAKDOWN TABLE */}
      {!!data?.daily.length && (
        <div className="visitorDaily">
          <div className="visitorDailyHead">
            <div className="visitorDailyTitle">
              <b>Detailed Daily Log</b>
              <span>Breakdown across website &amp; mobile installations</span>
            </div>
            <span className="visitorRangeLabel">Showing {rangeDays} Days</span>
          </div>

          {/* Table Header */}
          <div className="visitorTableHead">
            <span>Date</span>
            <span>Web Visits</span>
            <span>Web Visitors</span>
            <span>App Installs</span>
            <span>App Opens</span>
            <span className="headShare">Traffic Share</span>
          </div>

          <div className="visitorDailyRows">
            {data.daily.map((day) => {
              const isSelected = selectedDate === day.date;
              const ratio = Math.max(4, Math.round(((day.webVisits || 0) / maxVisits) * 100));
              const isPeak = peakDay?.date === day.date && (day.webVisits || 0) > 0;

              return (
                <button
                  key={day.date}
                  type="button"
                  className={`visitorTableRow ${isSelected ? "active" : ""}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedDate(day.date)}
                >
                  <div className="cellDate">
                    <time dateTime={day.date}>
                      {new Date(`${day.date}T00:00:00`).toLocaleDateString([], {
                        month: "short",
                        day: "numeric",
                      })}
                    </time>
                    {isPeak && <span className="cellPeakTag">Peak</span>}
                  </div>

                  <span className="cellMetric cellVisits">
                    <b>{day.webVisits || 0}</b>
                    <small>visits</small>
                  </span>

                  <span className="cellMetric cellVisitors">
                    <b>{day.activeWebVisitors || 0}</b>
                    <small>visitors</small>
                  </span>

                  <span className="cellMetric cellInstalls">
                    <b>{day.installs || 0}</b>
                    <small>installs</small>
                  </span>

                  <span className="cellMetric cellOpens">
                    <b>{day.opens || 0}</b>
                    <small>opens</small>
                  </span>

                  <div className="cellBar">
                    <div className="cellBarTrack">
                      <div className="cellBarFill" style={{ width: `${ratio}%` }} />
                    </div>
                    <span className="cellBarPercent">{ratio}%</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 5. REDESIGNED SELECTED DAY SPOTLIGHT CARD */}
          {selectedDay && (
            <div className="visitorDayDetailSpotlight" role="region" aria-label="Selected day activity" aria-live="polite">
              <div className="spotlightHeader">
                <div className="spotlightTitleGroup">
                  <span className="spotlightBadge">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                      <line x1="16" y1="2" x2="16" y2="6" />
                      <line x1="8" y1="2" x2="8" y2="6" />
                      <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    SELECTED TIMELINE SNAPSHOT
                  </span>
                  <h4>
                    {new Date(`${selectedDay.date}T00:00:00`).toLocaleDateString([], {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </h4>
                </div>
                <div className="spotlightSummaryPill">
                  <span>Day Activity Status: </span>
                  <b>{selectedDay.webVisits > 0 ? "Active Traffic" : "Baseline"}</b>
                </div>
              </div>

              <div className="spotlightMetricsGrid">
                <div className="spotlightMetricItem">
                  <span className="spotlightIcon iconVisits">🌐</span>
                  <div className="spotlightMetricText">
                    <b>{(selectedDay.webVisits || 0).toLocaleString()}</b>
                    <small>Web Visits</small>
                  </div>
                </div>

                <div className="spotlightMetricItem">
                  <span className="spotlightIcon iconVisitors">👥</span>
                  <div className="spotlightMetricText">
                    <b>{(selectedDay.activeWebVisitors || 0).toLocaleString()}</b>
                    <small>Web Visitors</small>
                  </div>
                </div>

                <div className="spotlightMetricItem">
                  <span className="spotlightIcon iconInstalls">📲</span>
                  <div className="spotlightMetricText">
                    <b>{(selectedDay.installs || 0).toLocaleString()}</b>
                    <small>App Installs</small>
                  </div>
                </div>

                <div className="spotlightMetricItem">
                  <span className="spotlightIcon iconOpens">🚀</span>
                  <div className="spotlightMetricText">
                    <b>{(selectedDay.opens || 0).toLocaleString()}</b>
                    <small>App Opens</small>
                  </div>
                </div>

                <div className="spotlightMetricItem">
                  <span className="spotlightIcon iconUsers">✨</span>
                  <div className="spotlightMetricText">
                    <b>{(selectedDay.activeUsers || 0).toLocaleString()}</b>
                    <small>Active Users</small>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
