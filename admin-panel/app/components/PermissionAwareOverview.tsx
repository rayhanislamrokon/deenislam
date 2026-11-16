"use client";

import { useEffect, useState } from "react";
import { hasPermission, tokenPermissions } from "../lib/adminPermissions";
import ClarityAnalyticsOverview from "./ClarityAnalyticsOverview";
import VisitorAnalyticsSummary from "./VisitorAnalyticsSummary";
import ContentEngagementSummary from "./ContentEngagementSummary";
import OverviewSyncStatus from './OverviewSyncStatus';

export default function PermissionAwareOverview({ onNavigate }: { onNavigate?: (view: 'ads') => void }) {
  const [showAudience, setShowAudience] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "clarity" | "daily_log" | "content"
  >("clarity");

  useEffect(() => {
    const refresh = () => {
      const permissions = tokenPermissions(sessionStorage.getItem("deenislam_admin_token") || "");
      const audience = hasPermission(permissions, "dashboard.view");
      setShowAudience(audience);
      if (!audience) setActiveTab("content");
    };
    refresh();
    window.addEventListener("deenislam-admin-session", refresh);
    return () => window.removeEventListener("deenislam-admin-session", refresh);
  }, []);

  return (
    <div className='overviewMasterContainer'>
      {/* Top Modern Clarity Segmented Switcher */}
      <div hidden={!showAudience} className='overviewViewSwitchBar mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-gray-200/90 pb-3.5'>
        <div className='flex items-center gap-2 p-1 bg-gray-100/80 rounded-2xl border border-gray-200/70 shadow-inner'>
          <button
            type='button'
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
              activeTab === "clarity"
                ? "bg-[#06513f] text-white shadow-md shadow-emerald-950/15 scale-[1.01]"
                : "bg-transparent hover:bg-white/80 text-gray-700 hover:text-gray-900"
            }`}
            onClick={() => setActiveTab("clarity")}
          >
            <span className="text-sm">📊</span>
            <span>Clarity Executive Analytics</span>
            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
              activeTab === "clarity"
                ? "bg-emerald-500/30 text-emerald-100"
                : "bg-gray-200 text-gray-600"
            }`}>Live</span>
          </button>

          <button
            type='button'
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
              activeTab === "daily_log"
                ? "bg-[#06513f] text-white shadow-md shadow-emerald-950/15 scale-[1.01]"
                : "bg-transparent hover:bg-white/80 text-gray-700 hover:text-gray-900"
            }`}
            onClick={() => setActiveTab("daily_log")}
          >
            <span className="text-sm">📅</span>
            <span>Daily Activity Log &amp; Timeline</span>
          </button>

          <button
            type='button'
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-2 cursor-pointer ${
              activeTab === "content"
                ? "bg-[#06513f] text-white shadow-md shadow-emerald-950/15 scale-[1.01]"
                : "bg-transparent hover:bg-white/80 text-gray-700 hover:text-gray-900"
            }`}
            onClick={() => setActiveTab("content")}
          >
            <span className="text-sm">📖</span>
            <span>Content Engagement &amp; Readers</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <span className='inline-flex items-center gap-2 text-[11px] font-bold text-emerald-800 bg-emerald-50/90 px-3.5 py-1.5 rounded-full border border-emerald-200/80 shadow-sm'>
            <span className="livePulseDot" />
            {activeTab === 'clarity' ? <OverviewSyncStatus /> : <span>{activeTab === 'daily_log' ? 'Daily activity report' : 'Content engagement report'}</span>}
          </span>
        </div>
      </div>

      {showAudience && activeTab === "clarity" && <ClarityAnalyticsOverview onNavigate={onNavigate} />}
      {showAudience && activeTab === "daily_log" && <VisitorAnalyticsSummary />}
      {activeTab === "content" && <ContentEngagementSummary />}
    </div>
  );
}
