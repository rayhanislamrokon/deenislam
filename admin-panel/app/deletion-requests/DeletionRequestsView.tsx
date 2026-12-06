"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import './deletion-requests.css';
const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
type Item = { id: string; status: string; resourceType?: string; resourceId?: string; path?: string; title?: string; resourceTitle?: string; requestedBy?: string; reviewedBy?: string; createdAt?: string; reviewedAt?: string; result?: string };
const invalid = (item: Item) => !item.path || /(?:^|\/)(?:undefined|null)(?:[/?]|$)/.test(item.path) || (item.resourceId != null && ['undefined','null'].includes(String(item.resourceId).trim()));
const clean = (value?: string) => !value || ['undefined','null'].includes(value.trim()) ? '' : value;
const identifier = (item: Item) => invalid(item) ? 'Invalid content ID · request must be resubmitted' : clean(item.resourceId) || clean(item.path)?.split('/').pop() || 'Content identifier unavailable';
const label = (item: Item) => clean(item.resourceTitle) || clean(item.title) || clean(item.resourceType)?.replace(/-/g, ' ') || 'Content';
const date = (value?: string) => value && Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleString('en-GB', { timeZone:'Asia/Dhaka', dateStyle:'medium', timeStyle:'short' }) : 'Date unavailable';
export default function DeletionRequests() {
  const [items,setItems] = useState<Item[]>([]), [loading,setLoading] = useState(true), [working,setWorking] = useState(''), [message,setMessage] = useState(''), [error,setError] = useState('');
  const [query,setQuery] = useState(''), [filter,setFilter] = useState('all');
  const [confirmation,setConfirmation] = useState<{item: Item; decision:'approve'|'reject'} | null>(null);
  const sequence = useRef(0);
  const headers = () => ({ 'Content-Type':'application/json', Authorization:'Bearer '+(sessionStorage.getItem('deenislam_admin_token') || '') });
  const load = useCallback(async (silent=false) => {
    const current=++sequence.current;
    if(!silent)setLoading(true);
    try {
      const response=await fetch(API+'/api/admin/deletion-requests',{headers:headers(),cache:'no-store',signal:AbortSignal.timeout(12000)});
      if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Deletion API unavailable. Restart the backend and try again.');
      const body=await response.json();
      if(!response.ok)throw Error(body.message || 'Unable to load deletion requests.');
      if(!Array.isArray(body.data))throw Error('Invalid deletion report received.');
      if(current===sequence.current){setItems(body.data);setError('');}
    } catch(reason) { if(current===sequence.current)setError(reason instanceof Error?reason.message:'Unable to load requests.'); }
    finally { if(current===sequence.current)setLoading(false); }
  },[]);
  useEffect(()=>{
    void load();
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void load(true);},15000);
    return ()=>{sequence.current++;window.clearInterval(timer);};
  },[load]);
  async function decide() {
    if(!confirmation || working)return;
    const {item,decision}=confirmation;
    setWorking(item.id);setError('');setMessage('');
    try {
      const response=await fetch(API+'/api/admin/deletion-requests/'+encodeURIComponent(item.id),{method:'PATCH',headers:headers(),body:JSON.stringify({decision}),signal:AbortSignal.timeout(20000)});
      if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Deletion API unavailable. Please refresh.');
      const body=await response.json();
      if(!response.ok)throw Error(body.message || 'Review failed.');
      setMessage(body.message || 'Request reviewed.');setConfirmation(null);
      window.parent.postMessage("deen-content-requests-updated", window.location.origin);
      await load(true);
    } catch(reason) {setError(reason instanceof Error?reason.message:'Unable to review request.');}
    finally {setWorking('');}
  }
  const pending=items.filter(item=>item.status==='pending'), reviewed=items.filter(item=>item.status!=='pending');
  const matches=(item:Item)=> (filter==='all'||item.status===filter) && [label(item),identifier(item),item.requestedBy,item.reviewedBy,item.status].join(' ').toLowerCase().includes(query.trim().toLowerCase());
  const pendingRows=pending.filter(matches), historyRows=reviewed.filter(matches);
  const metadata=(item:Item)=><><b>{label(item)}</b><code>{identifier(item)}</code><p>Requested by <strong>{clean(item.requestedBy)||'Unknown administrator'}</strong> · {date(item.createdAt)}</p></>;
  return <main className="deletionRequests" aria-busy={loading}>
    <header><div><a href="/">‹ Back to Dashboard</a><small>PROTECTED OPERATIONS</small><h1>Content Deletion Requests</h1><p>Review content removal requests. Content is deleted only after an authorized reviewer confirms approval.</p></div><b>{pending.length}<span>WAITING</span></b></header>
    {error&&<div role="alert" className="message reviewError">{error}<button onClick={()=>void load()} disabled={loading}>Retry</button></div>}
    {message&&<div role="status" className="message">{message}</div>}
    <section className="summary" aria-label="Request totals">{([['pending','Pending approval',pending.length],['approved','Approved',items.filter(x=>x.status==='approved').length],['rejected','Rejected',items.filter(x=>x.status==='rejected').length]] as const).map(([status,title,count])=><article key={status}><button className="summaryFilter" aria-pressed={filter===status} onClick={()=>setFilter(filter===status?'all':status)}><b>{count}</b><span>{title}</span></button></article>)}</section>
    <div className="requestFilters"><label>Search requests<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Content, identifier or administrator…"/></label><label>Status<select value={filter} onChange={event=>setFilter(event.target.value)}><option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>{(query||filter!=='all')&&<button onClick={()=>{setQuery('');setFilter('all');}}>Clear filters</button>}</div>
    {confirmation&&<section className="decisionConfirmation" role="alertdialog" aria-label="Confirm deletion review"><div><b>{confirmation.decision==='reject'?'Reject this deletion request?':'Approve permanent deletion?'}</b><p>{label(confirmation.item)} · {identifier(confirmation.item)}</p><p>{confirmation.decision==='reject'?'Existing content will remain unchanged.':'This permanently deletes the selected content and its stored media.'}</p></div><div><button disabled={!!working} onClick={()=>setConfirmation(null)}>Cancel</button><button disabled={!!working} onClick={()=>void decide()}>{working?'Working…':confirmation.decision==='reject'?'Confirm rejection':'Confirm deletion'}</button></div></section>}
    <section className="panel"><div className="panelHead"><div><small>ACTION REQUIRED</small><h2>Pending content requests <span>({pendingRows.length})</span></h2></div><button disabled={loading||!!working} onClick={()=>void load()}>{loading?'Refreshing…':'Refresh'}</button></div>
      {loading&&!items.length?<p className="empty" role="status">Loading requests…</p>:pendingRows.length?pendingRows.map(item=><article className="request" key={item.id}><div className="deleteIcon" aria-hidden="true">⌫</div><div>{metadata(item)}{invalid(item)&&<p className="invalidNote">Approval is blocked for this malformed request. Reject it and request a new submission.</p>}</div><nav aria-label={`Review ${label(item)}`}><button className="reject" disabled={!!working} onClick={()=>setConfirmation({item,decision:'reject'})}>Reject</button><button disabled={!!working||invalid(item)} onClick={()=>setConfirmation({item,decision:'approve'})}>Approve Delete</button></nav></article>):<p className="empty">{error?'Requests could not be loaded. Use Retry above.':query||filter!=='all'?'No pending requests match these filters.':'No deletion requests are waiting.'}</p>}
    </section>
    <section className="panel history"><div className="panelHead"><div><small>AUDIT HISTORY</small><h2>Reviewed requests <span>({historyRows.length})</span></h2></div></div>{historyRows.length?historyRows.map(item=><article className="request" key={item.id}><span className={item.status}>{item.status}</span><div>{metadata(item)}<p>Reviewed by <strong>{clean(item.reviewedBy)||'Unknown reviewer'}</strong> · {date(item.reviewedAt)}</p>{item.result&&<p>{item.result}</p>}</div></article>):<p className="empty">No reviewed requests match this view.</p>}</section>
  </main>;
}
