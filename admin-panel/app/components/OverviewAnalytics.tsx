"use client";
import { useEffect, useRef, useState } from 'react';
import './overview-analytics.css';
type Day = { date:string; installs:number; joins:number; opens:number; activeUsers:number; webVisitors:number; webVisits:number; adImpressions:number; adClicks:number };
type Report = {daily:Day[];totals:Record<string,number>;range:{from:string;to:string;days:number}};
const date = (back=0) => new Date(Date.now()+21600000-back*86400000).toISOString().slice(0,10);
const fmt = (n:number) => Number(n || 0).toLocaleString();
const metrics = [{key:'webVisits',name:'Web visits',color:'#635bca'},{key:'opens',name:'App opens',color:'#008b81'},{key:'installs',name:'New installs',color:'#db8c32'},{key:'joins',name:'New accounts',color:'#4c8d50'}] as const;
export default function OverviewAnalytics({api,token}:{api:string;token:string}) {
  const [from,setFrom]=useState(date(13)),[to,setTo]=useState(date()),[report,setReport]=useState<Report|null>(null),[stats,setStats]=useState<any>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[metric,setMetric]=useState<keyof Day>('webVisits'),[updated,setUpdated]=useState(''),[hover,setHover]=useState<number|null>(null),[preset,setPreset]=useState('14');
  const sequence=useRef(0);
  async function load(start=from,end=to,all=false) {
    if(!all&&(!start||!end||start>end)){setError('Choose a valid date range.');return;}
    const request=++sequence.current;setBusy(true);setError('');
    try {
      const query=all?'all=true':new URLSearchParams({from:start,to:end}).toString();
      const get=async(path:string)=>{const r=await fetch(api.replace(/\/$/,'')+path,{cache:'no-store',headers:{Authorization:'Bearer '+token}});if(!(r.headers.get('content-type')||'').includes('json'))throw Error('Analytics API unavailable. Check the backend connection.');const body=await r.json();if(!r.ok)throw Error(body.message||'Unable to load analytics.');return body.data;};
      const [analytics,dashboard]=await Promise.all([get('/api/admin/analytics?'+query),get('/api/admin/dashboard')]);
      if(request!==sequence.current)return;
      setReport(analytics);setStats(dashboard.stats);setFrom(analytics.range.from);setTo(analytics.range.to);setUpdated(new Date().toLocaleTimeString());setHover(null);
    }catch(e:any){if(request===sequence.current)setError(e.message);}finally{if(request===sequence.current)setBusy(false);}
  }
  useEffect(()=>{void load();return()=>{sequence.current++;};},[api,token]);
  const sum=(key:keyof Day)=>report?.daily.reduce((n,d)=>n+(Number(d[key])||0),0)||0;
  const days=report?.daily||[], max=Math.max(1,...days.map(d=>Number(d[metric])||0));
  const points=days.map((d,i)=>`${days.length===1?400:40+i/(days.length-1)*720},${190-(Number(d[metric])||0)/max*155}`).join(' ');
  const selected=metrics.find(m=>m.key===metric)!;
  const ctr=sum('adImpressions')?sum('adClicks')/sum('adImpressions')*100:0;
  function exportCsv(){if(!report)return;const keys=['date','webVisits','webVisitors','opens','activeUsers','installs','joins','adImpressions','adClicks'] as (keyof Day)[];const blob=new Blob([keys.join(',')+'\n'+days.map(d=>keys.map(k=>d[k]??0).join(',')).join('\n')],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`deen-islam-analytics-${from}-${to}.csv`;a.click();URL.revokeObjectURL(url);}
  const value=(n:number)=>report?fmt(n):'—';
  return <div className='clarityOverview' aria-busy={busy}>
    <div className='oa-heading'><div><span className='oa-eyebrow'>DEEN ISLAM INSIGHTS</span><h1>Analytics overview</h1><p>Understand how people discover and use your Web & App.</p></div><div className='oa-headingActions'><button onClick={exportCsv} disabled={!report||busy}>↓ Export CSV</button><button className='oa-primary' disabled={busy} onClick={()=>void load(from,to,preset==='all')}>{busy?'Refreshing…':'↻ Refresh'}</button></div></div>
    <form className='oa-filters' onSubmit={e=>{e.preventDefault();setPreset('custom');void load();}}><div className='oa-presets'>{[7,14,30,90].map(n=><button type='button' aria-pressed={preset===String(n)} className={preset===String(n)?'active':''} disabled={busy} key={n} onClick={()=>{setPreset(String(n));void load(date(n-1),date());}}>{n} days</button>)}<button type='button' disabled={busy} className={preset==='all'?'active':''} onClick={()=>{setPreset('all');void load('','',true);}}>All time</button></div><div className='oa-dateInputs'><label>From<input type='date' value={from} max={to} required onChange={e=>{setFrom(e.target.value);setPreset('custom');}}/></label><label>To<input type='date' value={to} min={from} max={date()} required onChange={e=>{setTo(e.target.value);setPreset('custom');}}/></label><button disabled={busy}>Apply</button></div></form>
    {error&&<div className='oa-error' role='alert'>{error} {report&&'Showing the last successfully loaded report.'}</div>}
    <div className='oa-reportMeta'><span>{report?`${report.range.from} — ${report.range.to} · ${report.range.days} days`:'Loading analytics…'}</span><span>{updated&&`Updated ${updated} · Asia/Dhaka`}</span></div>
    <div className='oa-metrics'>{metrics.map(m=><button key={m.key} className={metric===m.key?'selected':''} onClick={()=>{setMetric(m.key);setHover(null);}} aria-pressed={metric===m.key}><span><i style={{background:m.color}}/>{m.name}</span><b>{value(sum(m.key))}</b><small>Selected period <span>View trend ↗</span></small></button>)}</div>
    <div className='oa-grid'><section className='oa-panel oa-trend'><div className='oa-panelHeading'><div><h2>{selected.name} over time</h2><p>Daily activity · Hover or tap a point to inspect</p></div><span className='oa-legend'><i style={{background:selected.color}}/>{selected.name}</span></div>
      {days.length?<><svg className='oa-chart' viewBox='0 0 800 230' role='img' aria-label={`${selected.name}, ${sum(metric)} in the selected period`}>
        {[0,.25,.5,.75,1].map(v=><g key={v}><line x1='40' x2='760' y1={190-v*155} y2={190-v*155} stroke='#edf0f4'/><text x='32' y={194-v*155} textAnchor='end' fill='#8b94a7' fontSize='10'>{Math.round(max*v)}</text></g>)}
        <polygon points={`40,190 ${points} 760,190`} fill={selected.color} opacity='.07'/><polyline points={points} fill='none' stroke={selected.color} strokeWidth='2.5' strokeLinejoin='round'/>
        {days.map((d,i)=><circle key={d.date} cx={days.length===1?400:40+i/(days.length-1)*720} cy={190-(Number(d[metric])||0)/max*155} r={hover===i?6:4} fill={selected.color} opacity={hover===i?1:.5} onMouseEnter={()=>setHover(i)} onClick={()=>setHover(i)}><title>{d.date}: {d[metric]}</title></circle>)}
        <text x='40' y='220' fill='#8b94a7' fontSize='11'>{days[0].date}</text><text x='760' y='220' textAnchor='end' fill='#8b94a7' fontSize='11'>{days[days.length-1].date}</text>
      </svg><div className='oa-chartReadout'>{hover!==null?`${days[hover].date} · ${selected.name}: ${fmt(Number(days[hover][metric]))}`:`${fmt(sum(metric))} total · ${fmt(Math.round(sum(metric)/days.length))} daily average`}</div></>:<div className='oa-chartEmpty'>{busy?'Loading trend…':'No activity data for this period.'}</div>}
    </section><section className='oa-panel'><div className='oa-panelHeading'><div><h2>Audience & content</h2><p>Current totals · All time</p></div></div><div className='oa-audience'>{[['Registered users',stats?.users],['Joined today',stats?.joinedToday],['Joined this week',stats?.joinedThisWeek],['Library books',stats?.books],['Published books',stats?.published]].map(([name,n])=><div key={name}><span>{name}</span><b>{stats?fmt(n):'—'}</b></div>)}</div></section></div>
    <div className='oa-grid oa-lower'><section className='oa-panel'><div className='oa-panelHeading'><div><h2>Web & App acquisition</h2><p>New devices recorded during this period</p></div></div>{[{label:'New web visitors',n:sum('webVisitors'),color:'#635bca'},{label:'App installs',n:sum('installs'),color:'#008b81'},{label:'Account sign-ups',n:sum('joins'),color:'#4c8d50'}].map(x=><div className='oa-breakdown' key={x.label}><div><span>{x.label}</span><b>{value(x.n)}</b></div><div className='oa-progress'><i style={{background:x.color,width:`${x.n/Math.max(1,sum('webVisitors'),sum('installs'),sum('joins'))*100}%`}}/></div></div>)}</section><section className='oa-panel'><div className='oa-panelHeading'><div><h2>Advertising performance</h2><p>Recorded events · Selected period</p></div></div><div className='oa-adMetrics'><div><b>{value(sum('adImpressions'))}</b><span>Impressions</span></div><div><b>{value(sum('adClicks'))}</b><span>Clicks</span></div><div><b>{report?ctr.toFixed(2)+'%':'—'}</b><span>Click-through rate</span></div></div></section></div>
    <section className='oa-panel oa-tablePanel'><div className='oa-panelHeading'><div><h2>Daily activity</h2><p>Recorded metrics behind this report</p></div></div><div className='oa-tableScroll'><table><thead><tr>{['Date','Web visits','New web visitors','App opens','Active signed-in users','Installs','Sign-ups','Ad impressions','Ad clicks'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{[...days].reverse().map(d=><tr key={d.date}><td>{d.date}</td>{['webVisits','webVisitors','opens','activeUsers','installs','joins','adImpressions','adClicks'].map(k=><td key={k}>{fmt(Number(d[k as keyof Day]))}</td>)}</tr>)}</tbody></table></div></section>
    <p className='oa-footnote'>Based on recorded analytics events, not session recordings. Web visits and app opens are event counts; new visitors and installs are first-seen devices. All dates use Asia/Dhaka.</p>
  </div>;
}
