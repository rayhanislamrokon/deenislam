"use client";
import { useState } from "react";

type Day = {date:string;views:number;readers:number;staySeconds:number;completions:number};
type Totals = {views:number;readers:number;webViews:number;webReaders:number;appViews:number;appReaders:number;staySeconds:number;completions:number};
const time = (n:number) => n < 60 ? `${Math.round(n)}s` : n < 3600 ? `${Math.round(n/60)}m` : `${(n/3600).toFixed(1)}h`;
export default function EngagementTabReport({mode,totals,daily,days,ready,onInspect}:{mode:"readers"|"duration";totals?:Totals;daily:Day[];days:number;ready:boolean;onInspect:(label:string)=>void}) {
  const [selected,setSelected]=useState<string|null>(null);
  const [expanded,setExpanded]=useState(false);
  const reading=mode==="readers";
  const end=new Date(Date.now()+6*3600000).toISOString().slice(0,10);
  const rows=Array.from({length:days},(_,i)=>{
    const date=new Date(Date.parse(end+"T00:00:00Z")-(days-1-i)*86400000).toISOString().slice(0,10);
    return daily.find(d=>d.date===date) || {date,views:0,readers:0,staySeconds:0,completions:0};
  });
  const chosen=rows.find(d=>d.date===selected);
  const max=Math.max(1,...rows.map(d=>reading?d.readers:d.staySeconds));
  const format=(n:number)=>reading?n.toLocaleString():time(n);
  const activeDays=rows.filter(d=>d.views || d.staySeconds).length;
  const average=totals?.readers ? totals.staySeconds/totals.readers : 0;
  const cards=reading?[
    {label:"Unique Readers",value:(totals?.readers || 0).toLocaleString(),hint:"Distinct visitor/device IDs"},
    {label:"Views per Reader",value:totals?.readers?((totals.views || 0)/totals.readers).toFixed(1):"0",hint:"Content opens divided by readers"},
    {label:"Completed Visits",value:(totals?.completions || 0).toLocaleString(),hint:"Recorded completion events"},
    {label:"Active Days",value:String(activeDays),hint:`Days with activity out of ${days}`},
  ]:[
    {label:"Total Reading Time",value:time(totals?.staySeconds || 0),hint:"Recorded active reading time"},
    {label:"Avg. Time / Reader",value:time(average),hint:"Total time divided by distinct readers"},
    {label:"Avg. Time / View",value:time(totals?.views?totals.staySeconds/totals.views:0),hint:"Total time divided by content opens"},
    {label:"Daily Average",value:time((totals?.staySeconds || 0)/days),hint:`Average across all ${days} selected days`},
  ];
  const points=rows.map((d,i)=>`${rows.length===1?400:40+i/(rows.length-1)*720},${165-(reading?d.readers:d.staySeconds)/max*125}`).join(" ");
  return <div className="ceTabReport" role="tabpanel" aria-label={reading?"Reader Engagement":"Dwell & Stay Duration"}>
    <div className="ceKpis">{cards.map((card,i)=><button type="button" className="ceKpi" key={card.label} disabled={!ready} onClick={()=>onInspect(card.label)}><span><span className="ceMetricLabel"><em className={`ceMetricIcon ceMetricIcon${i}`} aria-hidden="true">{i+1}</em>{card.label}</span><i aria-hidden="true">&#8599;</i></span><b>{ready?card.value:"--"}</b><small>{card.hint}</small></button>)}</div>
    <div className="ceColumns ceTrendColumns">
      <section className="cePanel"><header><div><h3>{reading?"Daily Reader Activity":"Daily Reading Time"}</h3><small>{days} days · Asia/Dhaka · Select a point for details</small></div><span className="ceTrendBadge">{reading?"Readers":"Reading time"}</span></header>
        <div className="ceTrendBody">
          {!ready?<p className="ceEmpty">Waiting for report data…</p>:!daily.length?<p className="ceEmpty">No activity recorded in this period.</p>:<svg viewBox="0 0 800 205" className="ceTrendChart" role="img" aria-label={reading?"Readers each day":"Reading time each day"}>
            <defs><linearGradient id={`ceTrend-${mode}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#008e77" stopOpacity=".2"/><stop offset="1" stopColor="#008e77" stopOpacity="0"/></linearGradient></defs>
            {[0,.5,1].map(p=><g key={p}><line x1="40" x2="760" y1={165-p*125} y2={165-p*125} stroke="#e6edf2"/><text x="30" y={169-p*125} textAnchor="end" fill="#75869a" fontSize="11">{format(max*p)}</text></g>)}
            <polygon points={`40,165 ${points} 760,165`} fill={`url(#ceTrend-${mode})`}/><polyline points={points} fill="none" stroke="#008e77" strokeWidth="2.5" strokeLinejoin="round"/>
            {rows.map((d,i)=><circle key={d.date} cx={rows.length===1?400:40+i/(rows.length-1)*720} cy={165-(reading?d.readers:d.staySeconds)/max*125} r={selected===d.date?6:4} fill="#fff" stroke="#008e77" strokeWidth="2" role="button" tabIndex={0} aria-label={`${d.date}: ${format(reading?d.readers:d.staySeconds)}`} onClick={()=>setSelected(d.date)} onKeyDown={e=>{if(e.key==="Enter" || e.key===" "){e.preventDefault();setSelected(d.date);}}}><title>{d.date}: {format(reading?d.readers:d.staySeconds)}</title></circle>)}
            <text x="40" y="195" fill="#75869a" fontSize="11">{rows[0].date}</text><text x="760" y="195" textAnchor="end" fill="#75869a" fontSize="11">{rows[rows.length-1].date}</text>
          </svg>}
          {chosen && <div className="ceDayReadout"><strong>{chosen.date}</strong><span>{chosen.readers} readers</span><span>{chosen.views} views</span><span>{time(chosen.staySeconds)} reading time</span><button type="button" onClick={()=>setSelected(null)} aria-label="Clear selected day">&#215;</button></div>}
        </div>
      </section>
      <section className="cePanel"><header><h3>{reading?"Web & App Readers":"Reading Time Summary"}</h3><small>Selected period</small></header><div className="ceBreakdown">
        {reading?<>{[{name:"Web readers",value:totals?.webReaders || 0,color:"#008dcc"},{name:"App readers",value:totals?.appReaders || 0,color:"#009a76"}].map(item=><div key={item.name}><div className="ceBreakdownLabel"><span>{item.name}</span><b>{ready?item.value:"--"}</b></div><div className="ceBreakdownTrack"><i style={{background:item.color,width:`${item.value/Math.max(1,(totals?.webReaders || 0)+(totals?.appReaders || 0))*100}%`}}/></div></div>)}<p>A reader using both platforms can appear in both groups. Unique readers are deduplicated by visitor/device ID.</p></>:<><div className="ceTimeHighlight"><span>Average time per reader</span><b>{ready?time(average):"--"}</b><small>Across the selected categories</small></div><div className="ceBreakdownLabel"><span>Days with activity</span><b>{ready?`${activeDays} / ${days}`:"--"}</b></div><p>Based on recorded reading heartbeats, not total browser tab duration. Older events may include idle time.</p></>}
      </div></section>
    </div>
    <section className="cePanel ceDailyReport"><header><div><h3>{reading?"Reader Activity by Day":"Reading Duration by Day"}</h3><small>Daily readers are unique within each day</small></div><button type="button" className="ceReportToggle" onClick={()=>setExpanded(v=>!v)} aria-expanded={expanded}>{expanded?"Show recent days":`View all ${days} days`}</button></header><div className="ceTable"><table><thead><tr><th>Date</th><th>Readers</th><th>Views</th><th>Reading time</th><th>Time / reader</th><th>Completed visits</th></tr></thead><tbody>{ready?[...rows].reverse().slice(0,expanded?days:7).map(d=><tr key={d.date} className={selected===d.date?"ceSelectedDay":""}><td>{d.date}</td><td>{d.readers}</td><td>{d.views}</td><td>{time(d.staySeconds)}</td><td>{time(d.readers?d.staySeconds/d.readers:0)}</td><td>{d.completions}</td></tr>):<tr><td colSpan={6}>Loading report…</td></tr>}</tbody></table></div></section>
  </div>;
}
