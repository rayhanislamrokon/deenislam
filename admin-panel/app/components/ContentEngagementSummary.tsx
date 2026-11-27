"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import "./content-engagement.css";
import SectionActivityCharts, { type ActivityDay } from "./SectionActivityCharts";
import EngagementTabReport from "./EngagementTabReport";
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
type Row = { section: string; views: number; readers: number; staySeconds: number; completions?: number };
type Content = Row & { contentId: string; title: string };
type Report = {
  scope: string[]; superAdmin: boolean; selectedSection: string; days: number;
  totals: { views: number; readers: number; webViews: number; webReaders: number; appViews: number; appReaders: number; staySeconds: number; completions: number };
  sections: Row[]; topContent: Content[];
  daily: ActivityDay[];
  dailyBySection?: Record<string, ActivityDay[]>;
  endDate: string;
};
const labels: Record<string,string> = {
  quran: "Quran", tafsir: "Tafsir & Commentary", hadith: "Hadith", books: "Islamic Books Library", pdf_books: "PDF Books",
  blogs: "Blogs & Articles", masala: "Masala", duas: "Duas & Supplications", amol: "Daily Amol", sahaba: "Sahaba",
  prophets: "Prophets", islamic_history: "Islamic History", islamic_lifestyle: "Islamic Lifestyle", daily_prayer: "Daily Prayer",
};
const duration = (n: number) => n < 60 ? `${Math.round(n)}s` : n < 3600 ? `${Math.round(n/60)}m` : `${(n/3600).toFixed(1)}h`;
const number = (n: number) => n.toLocaleString();
type Tab = "performance" | "readers" | "duration";
export default function ContentEngagementSummary() {
  const [days,setDays] = useState<7|30|90>(7);
  const [section,setSection] = useState("all");
  const [tab,setTab] = useState<Tab>("performance");
  const [data,setData] = useState<Report|null>(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [detail,setDetail] = useState<string|null>(null);
  const [detailData,setDetailData] = useState<Report|null>(null);
  const [detailTarget,setDetailTarget] = useState<{section:string;contentId:string}|null>(null);
  const [detailError,setDetailError] = useState("");
  const sequence = useRef(0);
  const detailRef = useRef<HTMLElement>(null);
  const load = useCallback(async () => {
    const id = ++sequence.current;
    setLoading(true); setError("");
    try {
      const query = new URLSearchParams({days:String(days),metric:tab === "readers" ? "readers" : tab === "duration" ? "staySeconds" : "views"});
      if(section !== "all") query.set("section",section);
      const response = await fetch(`${API}/api/admin/content-engagement?${query}`, {
        headers:{Authorization:`Bearer ${sessionStorage.getItem("deenislam_admin_token") || ""}`},cache:"no-store",
      });
      const body = await response.json();
      if(!response.ok) throw Error(body.message || "Unable to load analytics.");
      if (id === sequence.current) {
        const reportedDate: unknown = body.data.endDate;
        const timestamp = typeof reportedDate === "string" ? Date.parse(reportedDate + "T00:00:00Z") : NaN;
        const endDate = Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === reportedDate
          ? reportedDate
          : new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);
        setData({ ...body.data, endDate });
      }
    } catch(e) {
      if(id === sequence.current) { setData(null); setDetail(null); setDetailData(null); setError(e instanceof Error ? e.message : "Unable to load analytics."); }
    } finally { if(id === sequence.current) setLoading(false); }
  },[days,section,tab]);
  useEffect(()=>{void load(); return ()=>{sequence.current++;};},[load]);
  useEffect(()=>{
    const timer=window.setInterval(()=>{if(document.visibilityState === "visible") void load();},60000);
    const refresh=()=>{if(document.visibilityState === "visible") void load();};
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("deenislam-admin-session",refresh);
    return ()=>{window.clearInterval(timer);document.removeEventListener("visibilitychange",refresh);window.removeEventListener("deenislam-admin-session",refresh);};
  },[load]);
  const inspect=(label:string,target:Content|null=null)=>{setDetailTarget(target?{section:target.section,contentId:target.contentId}:null);setDetailData(null);setDetail(label);setTimeout(()=>detailRef.current?.scrollIntoView({behavior:"smooth",block:"nearest"}),0);};
  useEffect(()=>{
    if(!detailTarget || !detail) return;
    const abort=new AbortController();setDetailError("");
    const query=new URLSearchParams({days:String(days),section:detailTarget.section,contentId:detailTarget.contentId});
    fetch(`${API}/api/admin/content-engagement?${query}`,{signal:abort.signal,cache:"no-store",headers:{Authorization:`Bearer ${sessionStorage.getItem("deenislam_admin_token") || ""}`}})
      .then(async response=>{const body=await response.json();if(!response.ok)throw Error(body.message || "Unable to load details.");if(!abort.signal.aborted)setDetailData(body.data);})
      .catch(e=>{if(!abort.signal.aborted)setDetailError(e.message);});
    return ()=>abort.abort();
  },[detailTarget,detail,days]);
  const detailReport=detailTarget?detailData:data;
  const totals=data?.totals;
  const average=totals?.readers ? totals.staySeconds/totals.readers : 0;
  const metric=tab === "readers" ? "readers" : tab === "duration" ? "staySeconds" : "views";
  const display=(n:number)=>metric === "staySeconds" ? duration(n) : number(n);
  const sections=[...(data?.sections || [])].sort((a,b)=>b[metric]-a[metric]);
  const content=[...(data?.topContent || [])].sort((a,b)=>b[metric]-a[metric]);
  const maximum=Math.max(1,...sections.map(r=>r[metric]));
  const kpis:[string,number,string,boolean?][] = [
    ["Content Views",totals?.views || 0,"Web and app content opens"],
    ["Unique Readers",totals?.readers || 0,"Distinct visitor/device IDs"],
    ["Web Views",totals?.webViews || 0,"Content opened in browser"],
    ["Web Readers",totals?.webReaders || 0,"Distinct browser visitors"],
    ["App Views",totals?.appViews || 0,"Content opened in app"],
    ["App Readers",totals?.appReaders || 0,"Distinct app readers"],
    ["Total Reading Time",totals?.staySeconds || 0,"Recorded active reading time",true],
    ["Avg. Time / Reader",average,"Reading time divided by readers",true],
  ];
  return <div className="ceOverview" aria-busy={loading}>
    <div className="ceToolbar">
      <div className="ceTabs" role="tablist" aria-label="Content analytics">
        {([["performance","Content Performance"],["readers","Reader Engagement"],["duration","Dwell & Stay Duration"]] as const).map(([id,label])=><button type="button" key={id} role="tab" aria-selected={tab===id} className={tab===id?"active":""} onClick={()=>{setTab(id);setDetail(null);}}><span className="ceTabIcon" aria-hidden="true">{id==="performance"?<>&#9636;</>:id==="readers"?<>&#9678;</>:<>&#9687;</>}</span>{label}</button>)}
      </div>
      <div className="ceFilters">
        <label><span className="ceSrOnly">Content category</span><select value={section} onChange={e=>{setSection(e.target.value);setDetail(null);}} disabled={loading&&!data}>
          <option value="all">All assigned categories</option>
          {data?.scope.map(key=><option key={key} value={key}>{labels[key] || key}</option>)}
        </select></label>
        <div className="ceRanges">{([7,30,90] as const).map(d=><button type="button" key={d} aria-pressed={days===d} className={days===d?"active":""} onClick={()=>setDays(d)}>{d}D</button>)}</div>
        <button type="button" onClick={()=>void load()} disabled={loading}>{loading?"Loading...":"Refresh"}</button>
      </div>
    </div>
    {error && <p role="alert" className="ceError">{error} <button type="button" onClick={()=>void load()}>Retry</button></p>}
    {data && !data.scope.length ? <section className="cePanel ceEmpty"><h3>No content sections assigned</h3><p>Your account can use the sections granted by Super Admin. Content analytics will appear when a content section is assigned.</p></section> : <>
      {tab === "performance" && <div className="ceKpis">{kpis.map(([label,n,hint,time],index)=><button type="button" className="ceKpi" key={label} disabled={!data} onClick={()=>inspect(label)}><span><span className="ceMetricLabel"><em className={`ceMetricIcon ceMetricIcon${index}`} aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="5" y="4" width="14" height="16" rx="3"/><path d="M9 9h6M9 13h6M9 17h3"/></svg></em>{label}</span><i aria-hidden="true"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M14 3h7v7M21 3l-9 9M10 3H3v18h18v-7"/></svg></i></span><b>{data ? time?duration(n):number(n) : "--"}</b><small>{hint}</small></button>)}</div>}
      {tab !== "performance" && <EngagementTabReport key={`${tab}:${section}:${days}`} mode={tab} totals={totals} daily={data?.daily || []} days={days} ready={Boolean(data) && !loading} onInspect={inspect}/>}
      <div className="ceColumns">
        <section className="cePanel"><header><h3><span className="ceGrip" aria-hidden="true">&#8801;</span>{tab==="duration"?"Reading time by category":tab==="readers"?"Readers by category":"Category Performance"}</h3><small>Assigned categories</small></header><div className="ceRows">
          {sections.map(row=><button type="button" key={row.section} className="ceCategory" onClick={()=>{setSection(row.section);setDetail(null);}}><span><strong>{labels[row.section] || row.section}</strong><small>{row.readers} readers &middot; {duration(row.staySeconds)}</small></span><span className="ceTrack"><i style={{width:`${row[metric]/maximum*100}%`}}/></span><b>{display(row[metric])}</b></button>)}
          {!loading&&!sections.length&&<p className="ceEmpty">No activity recorded for this period.</p>}
        </div></section>
        <section className="cePanel"><header><h3><span className="ceGrip" aria-hidden="true">&#8801;</span>{tab==="duration"?"Longest-read content":tab==="readers"?"Content by readers":"Most-Read Content"}</h3><small>Top 20 &middot; {days}D</small></header><div className="ceRows">
          {content.slice(0,7).map((row,i)=><button type="button" className="ceContent" key={`${row.section}:${row.contentId}:${i}`} onClick={()=>inspect(row.title,row)}><span className="ceRank">{i+1}</span><span><strong>{row.title}</strong><small>{labels[row.section] || row.section} &middot; {row.readers} readers &middot; {duration(row.staySeconds)}</small></span><b>{display(row[metric])}</b></button>)}
          {!loading&&!content.length&&<p className="ceEmpty">{(totals?.views ?? 0) > 0 ? "Category activity was recorded, but no matching content items are available for this period." : "No content activity recorded yet."}</p>}
        </div></section>
      </div>
      {data && data.days === days && data.selectedSection === section && (
        <SectionActivityCharts
          sections={sections.map(row => ({ key: row.section, label: labels[row.section] || row.section }))}
          daily={data.dailyBySection ?? (sections.length === 1 ? { [sections[0].section]: data.daily } : {})}
          days={days}
          endDate={data.endDate}
          metric={metric}
          format={display}
        />
      )}
      {detail && <section ref={detailRef} className="cePanel ceDetail"><header><div><h3>{detail}</h3><small>Daily activity &middot; {section==="all"?"All assigned categories":labels[section] || section}</small></div><button type="button" onClick={()=>setDetail(null)}>Close</button></header><p className="ceNote">{detailTarget?"Daily activity for this content item.":"Daily totals for the selected categories and period."}</p>{detailError && <p role="alert" className="ceError">{detailError}</p>}<div className="ceTable"><table><thead><tr><th>Date</th><th>Views</th><th>Readers</th><th>Reading time</th><th>Completed visits</th></tr></thead><tbody>{detailReport?.daily.map(row=><tr key={row.date}><td>{row.date}</td><td>{row.views}</td><td>{row.readers}</td><td>{duration(row.staySeconds)}</td><td>{row.completions}</td></tr>)}{!detailReport?.daily.length&&<tr><td colSpan={5}>{detailTarget&&!detailData&&!detailError?"Loading content details...":"No recorded activity for this period."}</td></tr>}</tbody></table></div></section>}
    </>}
    <p className="ceNote">Only your assigned content categories are included. Global audience, installs and advertising reports require Overview access. Refreshes automatically every minute while this page is visible.</p>
  </div>;
}
