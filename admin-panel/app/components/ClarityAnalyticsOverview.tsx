"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import WebInsightsPanels from "./WebInsightsPanels";
import { useExecutiveOverview } from './useExecutiveOverview';
import { OverviewDialog, OverviewFilters } from './OverviewDialogs';
import OverviewVisitors from './OverviewVisitors';
import OverviewMetrics from './OverviewMetrics';
import OverviewInsightDetails, { INSIGHT_LABELS } from './OverviewInsightDetails';

type AudienceRow = { label: string; count: number };

// SVG Donut Slice Helper
function createDonutSlices(items: { label: string; count: number; color: string }[]) {
  const total = Math.max(1, items.reduce((sum, i) => sum + i.count, 0));
  let cumulative = 0;
  return items.map((item) => {
    const percent = (item.count / total) * 100;
    const strokeDasharray = `${(percent * 282.74) / 100} 282.74`;
    const strokeDashoffset = -((cumulative * 282.74) / 100);
    cumulative += percent;
    return {
      ...item,
      percent: percent.toFixed(2),
      strokeDasharray,
      strokeDashoffset,
    };
  });
}

export default function ClarityAnalyticsOverview({ onNavigate }: { onNavigate?: (view: 'ads') => void }) {
  const { rangeDays, setRangeDays, filters, applyFilters, report, error: audienceError, loading, loadAll, activeSegment, chooseSegment, saved, saveSegment, removeSegment, notice, setNotice, query } = useExecutiveOverview();
  const audience = report?.audience || {};
  const overview = report?.overview;
  const [geoTab, setGeoTab] = useState<"browsers" | "devices" | "os" | "region">("region");
  const [regionSubTab, setRegionSubTab] = useState<"countries" | "states" | "cities">("countries");
  const [trafficTab, setTrafficTab] = useState<"referrer" | "channel" | "campaign" | "source">("channel");
  const [pagesTab, setPagesTab] = useState<"top" | "entry" | "exit">("top");
  const [showAllPages, setShowAllPages] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [dialog, setDialog] = useState('');
  const selectedInsight = dialog.startsWith('insight:') ? dialog.slice(8) : undefined;
  const [segmentName, setSegmentName] = useState('');
  const [chartTab, setChartTab] = useState<'channel' | 'source'>('channel');
  const closeDialog = useCallback(() => setDialog(''), []);
  const closeFilters = useCallback(() => setShowFiltersModal(false), []);
  const totalSessions = overview?.sessions ?? 0;
  const uniqueUsers = overview?.uniqueUsers ?? 0;
  const pagesPerSession = overview?.pagesPerSession.toFixed(2) ?? '0.00';
  const scrollDepth = overview?.scrollDepth == null ? '—' : overview.scrollDepth.toFixed(1) + '%';
  const activeTimeSpent = overview?.activeTime == null ? '—' : Math.round(overview.activeTime) + ' sec';
  const splitTotal = (overview?.newSessions || 0) + (overview?.returningSessions || 0);
  const newPercent = splitTotal ? 100 * (overview?.newSessions || 0) / splitTotal : 0;
  const returningPercent = splitTotal ? 100 - newPercent : 0;
  const insightPercent = (key: string) => { const value = overview?.insights[key]; return value ? (100 * value.count / Math.max(1,value.measuredSessions)).toFixed(1) + '%' : '—'; };
  const insightCount = (key: string) => overview?.insights[key] ? overview.insights[key]!.count + ' sessions' : 'Not collected';
  const campaigns = audience.campaigns || [];
  const sourcesChart = overview?.sourceMedium || [];

  // Daily Chart Curve (SVG spline points)
  const dailyPoints = useMemo(() => {
    const list = overview?.daily || [];
    const maxVal = Math.max(1, ...list.map((d) => d.webVisits || 0));
    return list.map((item, idx) => {
      const x = 30 + idx * (490 / Math.max(1, list.length - 1));
      const height = 110;
      const y = height - ((item.webVisits || 0) / maxVal) * 85 + 15;
      const label = item.date.slice(5) || item.date;
      return { x, y, visits: item.webVisits, label };
    });
  }, [overview]);

  // Line path d
  const linePathD = useMemo(() => {
    if (!dailyPoints.length) return "";
    return dailyPoints.reduce((acc, pt, i) => {
      if (i === 0) return `M ${pt.x} ${pt.y}`;
      const prev = dailyPoints[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
    }, "");
  }, [dailyPoints]);

  const areaPathD = useMemo(() => {
    if (!dailyPoints.length || !linePathD) return "";
    const first = dailyPoints[0];
    const last = dailyPoints[dailyPoints.length - 1];
    return `${linePathD} L ${last.x} 130 L ${first.x} 130 Z`;
  }, [dailyPoints, linePathD]);

  const colored = (items: AudienceRow[]) => createDonutSlices(items.map((item, i) => ({ ...item, color: ["#d946ef", "#8b5cf6", "#f59e0b", "#0284c7", "#10b981"][i % 5] })));
  const countryDonutSlices = colored((audience.countries || []).filter(item => item.label !== "Unknown").map(item => {
    let label = item.label;
    try { if (/^[A-Z]{2}$/.test(label)) label = new Intl.DisplayNames(["en"], { type: "region" }).of(label) || label; } catch {}
    return { ...item, label };
  }));
  const osDonutSlices = colored(audience.os || []);
  const deviceDonutSlices = colored(audience.devices || []);
  const browserDonutSlices = colored(audience.browsers || []);
  const statesList = (audience.states || []).filter(item => item.label !== "Unknown");
  const citiesList = (audience.cities || []).filter(item => item.label !== "Unknown");
  const allPopularPages = (audience[pagesTab] || []).map(item => ({ path: item.label, views: item.count }));
  const visiblePages = showAllPages ? allPopularPages : allPopularPages.slice(0, 6);
  const channelsList = audience.channels || [];
  const referrersList = audience.referrers || [];
  const sourcesList = audience.sources || [];
  const trafficDescriptions = { referrer: "External sites that referred a session. Direct means no referrer was sent.", channel: "Sessions grouped by acquisition channel.", campaign: "Named campaigns from utm_campaign links.", source: "Original source of each session, including utm_source." };
  const pageDescriptions = { top: "All tracked pageviews", entry: "First page of each session in this period", exit: "Last page of closed or 30-minute inactive sessions" };
  const trafficRows = audience[({ channel: "channels", referrer: "referrers", campaign: "campaigns", source: "sources" } as const)[trafficTab]] || [];
  const geoRows = geoTab === "region" ? (audience[regionSubTab] || []).filter(item => item.label !== "Unknown") : audience[geoTab === "os" ? "os" : geoTab] || [];
  const unlocatedSessions = (audience[regionSubTab] || []).filter(item => item.label === "Unknown").reduce((sum, item) => sum + item.count, 0);
  const metadataKind = geoTab === "os" ? "Operating system" : geoTab === "browsers" ? "Browser" : geoTab === "devices" ? "Device" : null;
  const unidentifiedMetadataSessions = metadataKind ? geoRows.filter(item => item.label === "Unknown").reduce((sum, item) => sum + item.count, 0) : 0;

  return (
    <div className="clarityOverviewWrapper">
      {/* ========================================================
          1. TOP SUB-NAV & FILTER TOOLBAR (Microsoft Clarity style)
          ======================================================== */}
      <div className="clarityToolbar">
        <div className="claritySubNav">
          <button className="claritySubTab active" type="button" onClick={() => void loadAll()} disabled={loading}>
            Overview
          </button>
          <button className="claritySubTab" type="button" onClick={() => onNavigate ? onNavigate('ads') : setDialog('advertising')}>
            Advertising
          </button>
          <button className="claritySubTab" type="button" onClick={() => setDialog('google')}>
            Google Analytics
          </button>
          <button className="claritySubTab" type="button" onClick={() => setDialog('ai')}>
            AI Visibility
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="ml-1">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </button>
        </div>

        <div className="clarityFilterControls">
          <button
            className="clarityBtnFilters"
            type="button"
            onClick={() => setShowFiltersModal(!showFiltersModal)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            <span>Filters</span>
          </button>

          <div className="clarityDropdown">
            <select
              value={activeSegment}
              onChange={(e) => chooseSegment(e.target.value)}
              className="claritySelect"
            >
              <option value="all">Segments: All Sessions</option>
              <option value="web">Mobile Web Sessions</option>
              <option value="desktop">Desktop Web Sessions</option>
              <option value="custom" disabled>Custom filters</option>
              {saved.map(segment => <option key={segment.id} value={segment.id}>{segment.name}</option>)}
              <option value="bd">Bangladesh Traffic</option>
            </select>
          </div>

          <div className="clarityDatePills">
            <button
              type="button"
              className={rangeDays === "today" ? "active" : ""}
              onClick={() => setRangeDays("today")}
            >
              Today
            </button>
            <button
              type="button"
              className={rangeDays === 3 ? "active" : ""}
              onClick={() => setRangeDays(3)}
            >
              Last 3 days
            </button>
            <button
              type="button"
              className={rangeDays === 7 ? "active" : ""}
              onClick={() => setRangeDays(7)}
            >
              Last 7 days
            </button>
            <button
              type="button"
              className={rangeDays === 30 ? "active" : ""}
              onClick={() => setRangeDays(30)}
            >
              30D
            </button>
          </div>

          <button className="clarityBtnSegment" type="button" onClick={() => { setSegmentName(''); setDialog('segment'); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            <span>Save as segment</span>
          </button>
        </div>
      </div>

      <div className="overviewReportStatus" role={audienceError ? 'alert' : 'status'}><span>{audienceError || (loading ? 'Refreshing telemetry…' : report ? 'Updated ' + new Date(report.generatedAt).toLocaleTimeString() + ' · Website sessions · Asia/Dhaka' : 'No report loaded')}{report?.limited ? ' · Latest 50,000 events; report is partial.' : ''}</span><button type="button" className="clarityDialogLink" onClick={() => void loadAll()} disabled={loading}>Refresh</button></div>
      {notice && <div role="status" className="overviewReportStatus">{notice}<button className="clarityDialogLink" onClick={() => setNotice('')}>Dismiss</button></div>}
      {/* ========================================================
          2. TOP ROW: 4 KPI CARDS (Sessions, Pages, Scroll, Time)
          ======================================================== */}
      <div className="clarityKpiGrid">
        {/* Card 1: Sessions */}
        <div className="clarityKpiCard" role="button" tabIndex={0} onClick={() => setDialog('metrics')} onKeyDown={e => { if(e.key === 'Enter') setDialog('metrics'); }}>
          <div className="clarityKpiHead">
            <div className="clarityKpiLabel">
              <span>Sessions</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </div>
          <div className="clarityKpiValue">{totalSessions}</div>
          <div className="clarityKpiSub">Recorded website sessions</div>
        </div>

        {/* Card 2: Pages per session */}
        <div className="clarityKpiCard" role="button" tabIndex={0} onClick={() => setDialog('metrics')} onKeyDown={e => { if(e.key === 'Enter') setDialog('metrics'); }}>
          <div className="clarityKpiHead">
            <div className="clarityKpiLabel">
              <span>Pages per session</span>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </div>
          <div className="clarityKpiValue">{pagesPerSession}</div>
          <div className="clarityKpiSub">average</div>
        </div>

        {/* Card 3: Scroll depth */}
        <div className="clarityKpiCard" role="button" tabIndex={0} onClick={() => setDialog('metrics')} onKeyDown={e => { if(e.key === 'Enter') setDialog('metrics'); }}>
          <div className="clarityKpiHead">
            <div className="clarityKpiLabel">
              <span>Scroll depth</span>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </div>
          <div className="clarityKpiValue">{scrollDepth}</div>
          <div className="clarityKpiSub">average</div>
        </div>

        {/* Card 4: Active time spent */}
        <div className="clarityKpiCard" role="button" tabIndex={0} onClick={() => setDialog('metrics')} onKeyDown={e => { if(e.key === 'Enter') setDialog('metrics'); }}>
          <div className="clarityKpiHead">
            <div className="clarityKpiLabel">
              <span>Active time spent</span>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
            </div>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </div>
          <div className="clarityKpiValue">{activeTimeSpent}</div>
          <div className="clarityKpiSub">{overview?.measuredPages ? overview.measuredPages + ' measured pages' : 'Awaiting engagement telemetry'}</div>
        </div>
      </div>

      {/* ========================================================
          3. SECOND ROW: USERS OVERVIEW, INSIGHTS & PLATFORM STATUS
          ======================================================== */}
      <div className="clarityCardGrid3">
        {/* Card 1: Users Overview */}
        <div className="clarityCard">
          <div className="clarityCardTabs">
            <button className="clarityCardTab active" type="button" onClick={() => setDialog('users')}>
              Users overview
            </button>
            <button className="clarityCardTab" type="button" onClick={() => setDialog('users')}>
              All users
            </button>
            <button className="clarityCardTab" type="button" onClick={() => setDialog('intent')}>
              User intent
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" className="ml-1">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
              </svg>
            </button>
          </div>

          <div className="clarityCardBody">
            <div className="clarityLiveRow">
              <div className="clarityLiveTile">
                <div className="clarityLiveIcon">
                  <span className="livePulseDot" />
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2">
                    <path d="M4.93 4.93a10 10 0 0 1 14.14 0" />
                    <path d="M7.76 7.76a6 6 0 0 1 8.48 0" />
                    <circle cx="12" cy="12" r="2" />
                  </svg>
                </div>
                <div className="clarityLiveText">
                  <b>{overview?.liveUsers ?? 0}</b>
                  <small>Live users &lt; 1 min ago</small>
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" className="clarityActionCam">
                  <path d="M23 7l-7 5 7 5V7z" />
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                </svg>
              </div>

              <div className="clarityLiveTile">
                <div className="clarityUserAvatar">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <div className="clarityLiveText">
                  <b>{uniqueUsers}</b>
                  <small>{overview?.legacyIdentity ? 'Visitor/session identifiers' : 'Unique visitors'}</small>
                </div>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" className="clarityActionCam">
                  <path d="M23 7l-7 5 7 5V7z" />
                  <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                </svg>
              </div>
            </div>

            {/* Split Bar: Sessions with new users vs returning */}
            <div className="claritySplitBarWrapper">
              <div className="claritySplitBarTrack">
                <div className="claritySplitSegment splitNew" style={{ width: newPercent + "%" }} />
                <div className="claritySplitSegment splitReturning" style={{ width: returningPercent + "%" }} />
              </div>

              <div className="claritySplitLegend">
                <div className="splitLegendItem">
                  <span className="dot dotMagenta" />
                  <span className="splitLabel">Sessions with new users</span>
                  <b className="splitPercent">{newPercent.toFixed(1)}%</b>
                  <span className="splitCount">{overview?.newSessions ?? 0}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                    <path d="M23 7l-7 5 7 5V7z" />
                    <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                  </svg>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="#0284c7" stroke="none">
                    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                  </svg>
                </div>

                <div className="splitLegendItem">
                  <span className="dot dotPurple" />
                  <span className="splitLabel">Sessions with returning users</span>
                  <b className="splitPercent">{returningPercent.toFixed(1)}%</b>
                  <span className="splitCount">{overview?.returningSessions ?? 0}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2">
                    <path d="M23 7l-7 5 7 5V7z" />
                    <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                  </svg>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="#0284c7" stroke="none">
                    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                  </svg>
                </div>
              </div>
            </div>

            {!!overview?.unidentifiedSessions && <p className="clarityBreakdownNote">{overview.unidentifiedSessions} older sessions have no new/returning identity. Percentages use identified sessions only.</p>}
            {/* Top User Spotlight */}
            <div className="clarityTopUserBox">
              <span className="topUserSparkle topUserLeft">✨</span>
              <span className="topUserSparkle topUserRight">✨</span>
              <div className="topUserHead">
                <b>Top user</b>
                <button type="button" className="topUserSeeAll" onClick={() => setDialog('users')}>See all users</button>
              </div>
              <div className="topUserData">
                <span>{overview?.users[0] ? overview.users[0].sessions + " sessions" : "No tracked users"}</span>
                <span>{overview?.users[0]?.country || "—"}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                  <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                  <line x1="12" y1="18" x2="12.01" y2="18" />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Smart Insights */}
        <div className="clarityCard">
          <div className="clarityCardHeaderSimple">
            <div className="clarityCardTitleGroup">
              <span className="clarityCardGrip">:::</span>
              <b>Insights</b>
            </div>
            <div className="clarityCardHeaderActions" role="button" tabIndex={0} aria-label="Insight details" onClick={() => setDialog('insights')} onKeyDown={e => { if(e.key === 'Enter') setDialog('insights'); }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
              <span>...</span>
            </div>
          </div>

          <div className="clarityCardBody space-y-3">
            {/* Insight 1: Rage clicks */}
            <div className="insightRow" role="button" tabIndex={0} onClick={() => setDialog('insight:rageClicks')} onKeyDown={e => { if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDialog('insight:rageClicks'); } }}>
              <div className="insightIcon iconRage">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M16 16s-1.5-2-4-2-4 2-4 2" />
                  <line x1="9" y1="9" x2="9.01" y2="9" />
                  <line x1="15" y1="9" x2="15.01" y2="9" />
                </svg>
              </div>
              <div className="insightText">
                <b>{insightPercent("rageClicks")}</b>
                <small>{insightCount("rageClicks")}</small>
              </div>
              <span className="insightLabel">Rage clicks</span>
            </div>

            {/* Insight 2: Dead clicks */}
            <div className="insightRow" role="button" tabIndex={0} onClick={() => setDialog('insight:deadClicks')} onKeyDown={e => { if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDialog('insight:deadClicks'); } }}>
              <div className="insightIcon iconDead">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <div className="insightText">
                <b>{insightPercent("deadClicks")}</b>
                <small>{insightCount("deadClicks")}</small>
              </div>
              <span className="insightLabel">Dead clicks</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" className="ml-auto">
                <path d="M23 7l-7 5 7 5V7z" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            </div>

            {/* Insight 3: Excessive scrolling */}
            <div className="insightRow" role="button" tabIndex={0} onClick={() => setDialog('insight:excessiveScrolling')} onKeyDown={e => { if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDialog('insight:excessiveScrolling'); } }}>
              <div className="insightIcon iconScroll">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
                  <rect x="7" y="2" width="10" height="20" rx="5" />
                  <line x1="12" y1="6" x2="12" y2="10" />
                </svg>
              </div>
              <div className="insightText">
                <b>{insightPercent("excessiveScrolling")}</b>
                <small>{insightCount("excessiveScrolling")}</small>
              </div>
              <span className="insightLabel">Excessive scrolling</span>
            </div>

            {/* Insight 4: Quick backs */}
            <div className="insightRow" role="button" tabIndex={0} onClick={() => setDialog('insight:quickBacks')} onKeyDown={e => { if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDialog('insight:quickBacks'); } }}>
              <div className="insightIcon iconBacks">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8b5cf6" strokeWidth="2">
                  <polyline points="9 14 4 9 9 4" />
                  <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
                </svg>
              </div>
              <div className="insightText">
                <b>{insightPercent("quickBacks")}</b>
                <small>{insightCount("quickBacks")}</small>
              </div>
              <span className="insightLabel">Quick backs</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0284c7" strokeWidth="2" className="ml-auto">
                <path d="M23 7l-7 5 7 5V7z" />
                <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
              </svg>
            </div>
          </div>
        </div>

        {/* Card 3: Campaigns / Funnels / Platform Health */}
        <div className="clarityCard">
          <div className="clarityCardHeaderSimple">
            <div className="clarityCardTitleGroup">
              <span className="clarityCardGrip">:::</span>
              <b>Google Ads &amp; Campaigns</b>
            </div>
            <div className="clarityCardHeaderActions" role="button" tabIndex={0} aria-label="Campaign details" onClick={() => setDialog('campaigns')} onKeyDown={e => { if(e.key === 'Enter') setDialog('campaigns'); }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2">
                <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                <polyline points="17 6 23 6 23 12" />
              </svg>
              <span>...</span>
            </div>
          </div>

          <div className="clarityCardBody text-center py-6" role="button" tabIndex={0} onClick={() => setDialog('campaigns')} onKeyDown={e => { if(e.key === 'Enter') setDialog('campaigns'); }}>
            <div className="clarityFoxIllustration">
              <svg width="84" height="60" viewBox="0 0 100 70" fill="none">
                <path d="M15 50 Q 50 35 85 50 Q 75 62 50 62 Q 25 62 15 50 Z" fill="#e0e7ff" />
                <path d="M25 45 C 20 30, 45 20, 60 28 C 75 35, 78 48, 65 52 C 50 56, 30 55, 25 45 Z" fill="#d97706" />
                <path d="M60 28 L 68 15 L 72 26 Z" fill="#b45309" />
                <path d="M50 25 L 53 14 L 58 24 Z" fill="#b45309" />
                <circle cx="70" cy="38" r="2.5" fill="#1e293b" />
                <path d="M78 42 Q 74 46 70 43" stroke="#fff" strokeWidth="2" fill="none" />
              </svg>
            </div>
            <h5 className="font-bold text-gray-800 text-sm mt-3 mb-1">{campaigns.length ? campaigns.length + " tracked campaigns" : "No campaign-tagged sessions"}</h5>
            <p className="text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
              Campaign attribution comes from tracked utm_campaign links. Google Ads spend, ROI and heatmaps are not connected.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================
          4. THIRD ROW: SESSIONS LINE CHART & TRAFFIC CHANNEL BAR
          ======================================================== */}
      <div className="clarityChartRow">
        {/* Line Chart */}
        <div className="clarityCard">
          <div className="clarityLineChartHeader">
            <div className="clarityLineHeaderStat">
              <small>Sessions</small>
              <b>{totalSessions}</b>
            </div>
            <div className="clarityLineHeaderStat">
              <small>Session duration</small>
              <b>{overview?.duration == null ? "—" : Math.round(overview.duration) + "s"}</b>
            </div>
          </div>

          <div className="clarityLineChartSvgBox">
            <svg viewBox="0 0 540 140" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#0284c7" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#0284c7" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines */}
              <line x1="30" y1="20" x2="520" y2="20" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="30" y1="50" x2="520" y2="50" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="30" y1="80" x2="520" y2="80" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="30" y1="110" x2="520" y2="110" stroke="#f1f5f9" strokeWidth="1" />

              {/* Area & Line */}
              {areaPathD && <path d={areaPathD} fill="url(#lineGrad)" />}
              {linePathD && <path d={linePathD} fill="none" stroke="#0284c7" strokeWidth="2.5" strokeLinecap="round" />}

              {/* Data Dots & X Labels */}
              {dailyPoints.map((pt, i) => (
                <g key={i}>
                  <circle cx={pt.x} cy={pt.y} r="4" fill="#ffffff" stroke="#0284c7" strokeWidth="2.5"><title>{pt.label}: {pt.visits} sessions</title></circle>
                  <text x={pt.x} y="132" textAnchor="middle" fontSize="9" fill="#94a3b8" fontWeight="600">
                    {dailyPoints.length <= 7 || i % Math.ceil(dailyPoints.length / 7) === 0 || i === dailyPoints.length - 1 ? pt.label : ''}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Stacked Vertical Bar Chart */}
        <div className="clarityCard">
          <div className="clarityCardTabs">
            <button className={`clarityCardTab ${chartTab === "channel" ? "active" : ""}`} type="button" onClick={() => setChartTab("channel")}>
              Traffic channel
            </button>
            <button className={`clarityCardTab ${chartTab === "source" ? "active" : ""}`} type="button" onClick={() => setChartTab("source")}>
              Source / Medium
            </button>
          </div>

          <div className="clarityCardBody">
            <div className="clarityStackedBarsBox">
              {chartTab === 'source' && <div className="clarityBarRows">{sourcesChart.length ? sourcesChart.map(row => <div className="clarityBarRow" key={row.label}><span>{row.label}</span><b>{row.count}</b></div>) : <p>No source data for this period.</p>}</div>}
              {(chartTab === 'channel' ? overview?.daily || [] : []).map((bar, i) => {
                const max = Math.max(1, ...(overview?.daily || []).map(row => row.total));
                const hSearch = (bar.search / max) * 90;
                const hDirect = (bar.direct / max) * 90;
                const hOther = (bar.other / max) * 90;

                return (
                  <div key={i} className="stackedCol">
                    <span className="stackedTotal">{bar.total}</span>
                    <div className="stackedTrack">
                      <div className="stackedSeg segOther" style={{ height: `${hOther}px` }} />
                      <div className="stackedSeg segDirect" style={{ height: `${hDirect}px` }} />
                      <div className="stackedSeg segSearch" style={{ height: `${hSearch}px` }} />
                    </div>
                    <span className="stackedDate">{bar.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>

            <div className="clarityStackedLegend">
              <span className="stackedLegendItem">
                <span className="dot dotSearch" /> Organic Search
              </span>
              <span className="stackedLegendItem">
                <span className="dot dotDirect" /> Direct
              </span>
              <span className="stackedLegendItem">
                <span className="dot dotOther" /> (Other)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          5. FOURTH ROW: TABBED DEEP DIVE CARDS (Clarity Signature)
          ======================================================== */}
      <div className="clarityCardGrid3">
        {/* Deep Dive Card 1: Geographic & Technology Explorer */}
        <div className="clarityCard">
          <div className="clarityCardTabs">
            <button
              className={`clarityCardTab ${geoTab === "browsers" ? "active" : ""}`}
              onClick={() => setGeoTab("browsers")}
              type="button"
            >
              Browsers
            </button>
            <button
              className={`clarityCardTab ${geoTab === "devices" ? "active" : ""}`}
              onClick={() => setGeoTab("devices")}
              type="button"
            >
              Devices
            </button>
            <button
              className={`clarityCardTab ${geoTab === "os" ? "active" : ""}`}
              onClick={() => setGeoTab("os")}
              type="button"
            >
              Operating systems
            </button>
            <button
              className={`clarityCardTab ${geoTab === "region" ? "active" : ""}`}
              onClick={() => setGeoTab("region")}
              type="button"
            >
              Region
            </button>
          </div>

          <div className="clarityCardBody">
            {/* Sub-tabs when Region is selected */}
            {geoTab === "region" && (
              <div className="claritySubTabsPills">
                <button
                  className={`clarityPill ${regionSubTab === "countries" ? "active" : ""}`}
                  onClick={() => setRegionSubTab("countries")}
                  type="button"
                >
                  Countries
                </button>
                <button
                  className={`clarityPill ${regionSubTab === "states" ? "active" : ""}`}
                  onClick={() => setRegionSubTab("states")}
                  type="button"
                >
                  States
                </button>
                <button
                  className={`clarityPill ${regionSubTab === "cities" ? "active" : ""}`}
                  onClick={() => setRegionSubTab("cities")}
                  type="button"
                >
                  Cities
                </button>
              </div>
            )}

            {audienceError && <p role="alert">{audienceError}</p>}
            {!geoRows.length && (geoTab === "region" && unlocatedSessions > 0 ? <div className="clarityLocationEmpty"><span aria-hidden="true">&#9678;</span><strong>Location not available</strong><p>{unlocatedSessions} {unlocatedSessions === 1 ? "session has" : "sessions have"} no {regionSubTab === "countries" ? "country" : regionSubTab === "states" ? "state" : "city"} information.</p><small>Localhost and private networks do not expose a public visitor location. Live visitors use available IP and hosting location data.</small></div> : <p className="text-xs text-gray-400">No visitor data in this period.</p>)}
            {geoTab === "region" && geoRows.length > 0 && unlocatedSessions > 0 && <p className="text-xs text-gray-400">Location unavailable for {unlocatedSessions} sessions.</p>}
            {geoTab === "region" && (audience.localNetwork || []).length > 0 && <p className="text-xs text-gray-400">Local development: approximate network location, not GPS.</p>}
            {/* Content: When Countries is selected -> Donut Chart */}
            {geoTab === "region" && regionSubTab === "countries" && countryDonutSlices.length > 0 && (
              <div className="clarityDonutSection">
                <div className="clarityDonutGraphic">
                  <svg width="110" height="110" viewBox="0 0 100 100">
                    {countryDonutSlices.map((slice, i) => (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r="45"
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="12"
                        strokeDasharray={slice.strokeDasharray}
                        strokeDashoffset={slice.strokeDashoffset}
                      />
                    ))}
                  </svg>
                </div>

                <div className="clarityDonutRows">
                  {countryDonutSlices.map((slice, i) => (
                    <div key={i} className="donutRow">
                      <span className="dot" style={{ backgroundColor: slice.color }} />
                      <span className="donutLabel">{slice.label}</span>
                      <b className="donutPercent">{slice.percent}%</b>
                      <span className="donutCount">{slice.count} sessions</span>
                      
                      
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Content: When States is selected -> Horizontal Progress Bars */}
            {geoTab === "region" && regionSubTab === "states" && (
              <div className="clarityBarRows">
                {statesList.map((state, i) => {
                  const max = Math.max(1, ...[...statesList, ...citiesList].map(row => row.count));
                  const percent = Math.max(8, Math.round((state.count / max) * 100));
                  return (
                    <div key={i} className="clarityBarRow">
                      <div className="barRowLabel">{state.label}</div>
                      <div className="barRowTrack">
                        <div className="barRowFill barTeal" style={{ width: `${percent}%` }} />
                      </div>
                      <div className="barRowCount">
                        <b>{state.count}</b>
                        
                        
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Content: When Cities is selected -> Horizontal Bars in Magenta */}
            {geoTab === "region" && regionSubTab === "cities" && (
              <div className="clarityBarRows">
                {citiesList.map((city, i) => {
                  const max = Math.max(1, ...[...statesList, ...citiesList].map(row => row.count));
                  const percent = Math.max(8, Math.round((city.count / max) * 100));
                  return (
                    <div key={i} className="clarityBarRow">
                      <div className="barRowLabel">{city.label}</div>
                      <div className="barRowTrack">
                        <div className="barRowFill barMagenta" style={{ width: `${percent}%` }} />
                      </div>
                      <div className="barRowCount">
                        <b>{city.count}</b>
                        
                        
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Content: When Operating Systems is selected -> Donut Chart */}
            {metadataKind && unidentifiedMetadataSessions > 0 && (
              <p className="text-xs text-gray-400">
                {metadataKind} not identified for {unidentifiedMetadataSessions} sessions. Some older records have no device information; these sessions remain included in the totals.
              </p>
            )}
            {geoTab === "os" && (
              <div className="clarityDonutSection">
                <div className="clarityDonutGraphic">
                  <svg width="110" height="110" viewBox="0 0 100 100">
                    {osDonutSlices.map((slice, i) => (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r="45"
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="12"
                        strokeDasharray={slice.strokeDasharray}
                        strokeDashoffset={slice.strokeDashoffset}
                      />
                    ))}
                  </svg>
                </div>

                <div className="clarityDonutRows">
                  {osDonutSlices.map((slice, i) => (
                    <div key={i} className="donutRow">
                      <span className="dot" style={{ backgroundColor: slice.color }} />
                      <span className="donutLabel" title={slice.label === "Unknown" ? "Operating system information was unavailable for these sessions." : undefined}>{slice.label === "Unknown" ? "Not identified" : slice.label}</span>
                      <b className="donutPercent">{slice.percent}%</b>
                      <span className="donutCount">{slice.count} sessions</span>
                      
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Content: When Devices is selected -> Donut Chart */}
            {geoTab === "devices" && (
              <div className="clarityDonutSection">
                <div className="clarityDonutGraphic">
                  <svg width="110" height="110" viewBox="0 0 100 100">
                    {deviceDonutSlices.map((slice, i) => (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r="45"
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="12"
                        strokeDasharray={slice.strokeDasharray}
                        strokeDashoffset={slice.strokeDashoffset}
                      />
                    ))}
                  </svg>
                </div>

                <div className="clarityDonutRows">
                  {deviceDonutSlices.map((slice, i) => (
                    <div key={i} className="donutRow">
                      <span className="dot" style={{ backgroundColor: slice.color }} />
                      <span className="donutLabel" title={slice.label === "Unknown" ? "Device information was unavailable for these sessions." : undefined}>{slice.label === "Unknown" ? "Not identified" : slice.label}</span>
                      <b className="donutPercent">{slice.percent}%</b>
                      <span className="donutCount">{slice.count} sessions</span>
                      
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Content: When Browsers is selected -> Donut Chart */}
            {geoTab === "browsers" && (
              <div className="clarityDonutSection">
                <div className="clarityDonutGraphic">
                  <svg width="110" height="110" viewBox="0 0 100 100">
                    {browserDonutSlices.map((slice, i) => (
                      <circle
                        key={i}
                        cx="50"
                        cy="50"
                        r="45"
                        fill="transparent"
                        stroke={slice.color}
                        strokeWidth="12"
                        strokeDasharray={slice.strokeDasharray}
                        strokeDashoffset={slice.strokeDashoffset}
                      />
                    ))}
                  </svg>
                </div>

                <div className="clarityDonutRows">
                  {browserDonutSlices.map((slice, i) => (
                    <div key={i} className="donutRow">
                      <span className="dot" style={{ backgroundColor: slice.color }} />
                      <span className="donutLabel" title={slice.label === "Unknown" ? "Browser information was unavailable for these sessions." : undefined}>{slice.label === "Unknown" ? "Not identified" : slice.label}</span>
                      <b className="donutPercent">{slice.percent}%</b>
                      <span className="donutCount">{slice.count} sessions</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Deep Dive Card 2: Traffic Acquisition & Acquisition Channels */}
        <div className="clarityCard">
          <div className="clarityCardTabs">
            <button
              className={`clarityCardTab ${trafficTab === "referrer" ? "active" : ""}`}
              onClick={() => setTrafficTab("referrer")}
              type="button"
            >
              Referrer
            </button>
            <button
              className={`clarityCardTab ${trafficTab === "channel" ? "active" : ""}`}
              onClick={() => setTrafficTab("channel")}
              type="button"
            >
              Channel
            </button>
            <button
              className={`clarityCardTab ${trafficTab === "campaign" ? "active" : ""}`}
              onClick={() => setTrafficTab("campaign")}
              type="button"
            >
              Campaign
            </button>
            <button
              className={`clarityCardTab ${trafficTab === "source" ? "active" : ""}`}
              onClick={() => setTrafficTab("source")}
              type="button"
            >
              Source
            </button>
          </div>

          <div className="clarityCardBody">
            <p className="clarityBreakdownNote">{trafficDescriptions[trafficTab]}</p>
            <div className="clarityBarRows">
              {!trafficRows.length && <p className="text-xs text-gray-400">{trafficTab === "campaign" ? "No campaign-tagged visits in this period." : "No traffic data in this period."}</p>}
              {trafficRows.map((item, i) => {
                const max = Math.max(1, ...trafficRows.map(row => row.count));
                const percent = Math.round((item.count / max) * 100);
                return (
                  <div key={i} className="clarityBarRow">
                    <div className="barRowLabel">{item.label}</div>
                    <div className="barRowTrack">
                      <div className="barRowFill barTeal" style={{ width: `${percent}%` }} />
                    </div>
                    <div className="barRowCount">
                      <b>{item.count}</b>
                      
                      
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Deep Dive Card 3: Popular Pages & Performance */}
        <div className="clarityCard">
          <div className="clarityCardTabs">
            <button
              className={`clarityCardTab ${pagesTab === "top" ? "active" : ""}`}
              onClick={() => { setPagesTab("top"); setShowAllPages(false); }}
              type="button"
            >
              Top pages
            </button>
            <button
              className={`clarityCardTab ${pagesTab === "entry" ? "active" : ""}`}
              onClick={() => { setPagesTab("entry"); setShowAllPages(false); }}
              type="button"
            >
              Top entry pages
            </button>
            <button
              className={`clarityCardTab ${pagesTab === "exit" ? "active" : ""}`}
              onClick={() => { setPagesTab("exit"); setShowAllPages(false); }}
              type="button"
            >
              Top exit pages
            </button>
          </div>

          <div className="clarityCardBody">
            <p className="clarityBreakdownNote">{pageDescriptions[pagesTab]}</p>
            <div className="clarityBarRows">
              {!visiblePages.length && <p className="text-xs text-gray-400">{pagesTab === "exit" ? "No closed or inactive sessions yet." : "No page visits in this period."}</p>}
              {visiblePages.map((page, i) => {
                const max = Math.max(1, ...allPopularPages.map(row => row.views));
                const percent = Math.round((page.views / max) * 100);
                return (
                  <div key={i} className="clarityBarRow">
                    <div className="barRowLabel font-mono text-[11px] text-gray-700">{page.path}</div>
                    <div className="barRowTrack">
                      <div className="barRowFill barAmber" style={{ width: `${percent}%` }} />
                    </div>
                    <div className="barRowCount">
                      <b>{page.views}</b>
                      
                      
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-3 mt-2 border-t border-gray-100 text-xs">
              {allPopularPages.length > 6 && <button
                type="button"
                onClick={() => setShowAllPages(!showAllPages)}
                className="text-sky-600 hover:text-sky-800 font-bold"
              >
                {showAllPages ? "Show less" : "Show more"}
              </button>}
              <span className="text-gray-400 text-[11px]">Last {rangeDays === "today" ? 1 : rangeDays} days</span>
            </div>
          </div>
        </div>
      </div>

      <WebInsightsPanels days={rangeDays === "today" ? 1 : rangeDays} filterQuery={query} />
      {showFiltersModal && <OverviewFilters filters={filters} choices={report?.availableFilters || {}} apply={applyFilters} close={closeFilters} />}
      {dialog && <OverviewDialog title={selectedInsight ? INSIGHT_LABELS[selectedInsight] : dialog === 'metrics' ? 'Overview metrics' : dialog === 'segment' ? 'Save segment' : dialog === 'google' ? 'Google Analytics' : dialog === 'ai' ? 'AI referral visibility' : dialog === 'intent' ? 'User intent' : dialog === 'insights' ? 'Measured insights' : dialog === 'campaigns' ? 'Campaign sessions' : 'Tracked visitors'} close={closeDialog}>
        {dialog === 'segment' ? <form onSubmit={e => { e.preventDefault(); if(saveSegment(segmentName)) closeDialog(); }}><label>Segment name<input required maxLength={60} value={segmentName} onChange={e => setSegmentName(e.target.value)} /></label><p>Saves current date range and filters in this browser.</p><footer>{saved.some(s => s.id === activeSegment) && <button type="button" onClick={() => { removeSegment(); closeDialog(); }}>Delete saved segment</button>}<button type="submit" className="overviewPrimary">Save segment</button></footer></form>
        : dialog === 'metrics' ? <OverviewMetrics overview={overview} days={rangeDays === 'today' ? 1 : rangeDays} />
        : dialog === 'google' ? <><p>Google Analytics reports are not connected to this dashboard. The overview uses first-party website telemetry.</p><a href="https://analytics.google.com/analytics/web/" target="_blank" rel="noopener noreferrer">Open Google Analytics</a></>
        : dialog === 'ai' ? <><p>Recorded referrals from AI services. This does not measure mentions or search rankings.</p>{(audience.sources || []).filter(r => /chatgpt|openai|perplexity|claude|gemini|copilot/i.test(r.label)).map(r => <p key={r.label}>{r.label}: {r.count} sessions</p>)}{!(audience.sources || []).some(r => /chatgpt|openai|perplexity|claude|gemini|copilot/i.test(r.label)) && <p>No AI referrals recorded for these filters.</p>}</>
        : dialog === 'intent' ? <><p>{overview?.intent.engaged ?? 0} engaged sessions: at least two pages or 30 seconds of measured active time.</p><p>{overview?.intent.singlePage ?? 0} single-page sessions.</p><p>These are measured behaviours, not inferred personal interests.</p></>
        : dialog === 'insights' || selectedInsight ? <OverviewInsightDetails overview={overview} metric={selectedInsight} select={key => setDialog('insight:' + key)} />
        : dialog === 'campaigns' ? <>{campaigns.length ? campaigns.map(r => <p key={r.label}>{r.label}: {r.count} sessions</p>) : <p>No campaign-tagged sessions in this period.</p>}</>
        : <OverviewVisitors overview={overview} />}
      </OverviewDialog>}
    </div>
  );
}
