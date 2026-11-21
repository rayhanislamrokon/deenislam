"use client";
import { useEffect, useState } from "react";
import "./approval.css";
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
export default function ContentRequests() {
  const [items,setItems] = useState<any[]>([]), [message,setMessage] = useState(""), [working,setWorking] = useState(""), [open,setOpen] = useState("");
  const [loading,setLoading] = useState(true), [loadError,setLoadError] = useState("");
  const [filter,setFilter] = useState('all');
  const visibleItems = items.filter(item => filter === 'all' || item.action === filter);
  async function readResponse(response:Response) {
    if (!(response.headers.get('content-type') || '').includes('application/json')) throw Error('Approval API is unavailable. Restart the backend server to load the new approval routes.');
    const body = await response.json();
    if (!response.ok) throw Error(body.message || 'Unable to load approval requests.');
    return body;
  }
  const headers = () => ({"Content-Type":"application/json",Authorization:"Bearer "+(sessionStorage.getItem("deenislam_admin_token") || "")});
  async function load() { setLoading(true);setLoadError("");try { const response=await fetch(API+"/api/admin/content-requests",{headers:headers(),cache:'no-store'}); const body=await readResponse(response); setItems(body.data || []); } catch(e:any) { setLoadError(e.message); } finally {setLoading(false);} }
  useEffect(()=>{ void load(); },[]);
  async function decide(id:string, decision:string) {
    const draft = items.find(item=>item.id===id)?.payload?.published === false;
    if(!confirm(decision==='approve'?(draft?'Approve and save this draft? It will not appear on Web or App until Published is enabled.':'Approve this change for Web and App?'):'Remove this pending change? Existing live content will stay unchanged.')) return;
    setWorking(id); try { const response=await fetch(API+"/api/admin/content-requests/"+id,{method:'PATCH',headers:headers(),body:JSON.stringify({decision,revision:items.find(item=>item.id===id)?.revision || 1})});const body=await readResponse(response);setMessage(body.message);await load(); }catch(e:any){setMessage(e.message);await load();}finally{setWorking("");}
  }
  return <main className='approvalPage'>
    <header className='approvalHero'><div><small>SUPER ADMIN REVIEW</small><h1>Add & Edit Requests</h1><p>Review changes before publishing. Existing content stays live until you approve.</p></div><div className='approvalHeroSeal' aria-hidden='true'><svg viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.5'><path d='m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z'/><path d='m8 12 3 3 5-6'/></svg></div></header>
    <div className='approvalStats'>{[{key:'all',label:'Awaiting review',count:items.length},{key:'add',label:'New content',count:items.filter(item=>item.action==='add').length},{key:'edit',label:'Content updates',count:items.filter(item=>item.action==='edit').length}].map(stat=><button key={stat.key} aria-pressed={filter===stat.key} onClick={()=>setFilter(stat.key)} className={filter===stat.key?'selected':''}><span>{stat.label}</span><b>{loading || loadError ? '—' : stat.count}</b><small>{stat.key==='all'?'All requests':stat.key==='add'?'Ready for a first review':'Changes to existing content'}</small></button>)}</div>
    {message && <p className='approvalNotice' role='status'>{message}</p>}
    <section className='approvalList'><div className='approvalListHead'><div><h2>{loading ? 'Loading requests...' : loadError ? 'Unable to load requests' : items.length + ' pending changes'}</h2><p>Check the content, then approve or reject the proposed change.</p></div><button className='approvalButton' disabled={loading} onClick={()=>void load()}>Refresh</button></div>
    {loadError && <p className='approvalNotice approvalError' role='alert'>{loadError}</p>}
    {!loading && !loadError && items.length>0 && !visibleItems.length && <p className='approvalEmpty'>No {filter} requests waiting for review.</p>}
    {!loading && !loadError && !items.length && <p className='approvalEmpty'>All caught up. No changes awaiting approval.</p>}
    {visibleItems.map(item=><article className={`approvalRequest${open===item.id?' expanded':''}`} key={item.id}>
      <div className='approvalRequestTop'><div className='approvalRequestInfo'><span className='approvalBadge'>{item.action} request / {String(item.resourceType).replaceAll('-',' ')}</span><h3>{item.payload?.title || item.payload?.name || item.path}</h3><p>{item.requestedBy}<br/>{new Date(item.updatedAt || item.createdAt).toLocaleString()}</p></div>
        <div className='approvalActions'><button className='approvalButton' aria-expanded={open===item.id} onClick={()=>setOpen(open===item.id?'':item.id)}>{open===item.id?'Hide preview':'Review content'}</button><button className='approvalButton approvalReject' disabled={!!working || item.status!=='pending'} onClick={()=>void decide(item.id,'reject')}>Reject</button><button className='approvalButton approvalApprove' disabled={!!working || item.status!=='pending'} onClick={()=>void decide(item.id,'approve')}>{working===item.id?'Working...':item.payload?.published===false?'Approve Draft':'Approve & Publish'}</button></div>
      </div>
      {item.payload?.published===false&&<p className='approvalNotice'>Draft submission: Published is disabled. Approval will save this change privately.</p>}
      {item.lastError&&<p className='approvalNotice approvalError'>{item.lastError}</p>}
      {open===item.id&&<div className='approvalPreview'><div className='approvalPreviewHeading'><b>Proposed content</b><span>Pending approval · Not published</span></div><PayloadPreview value={item.payload}/><details className='approvalRaw'><summary>Technical details</summary><pre>{JSON.stringify(item.payload,null,2)}</pre></details></div>}
    </article>)}
    </section>
  </main>;
}
function PayloadPreview({value, label}: {value:any;label?:string}) {
  if(value===null || value===undefined || value==='') return null;
  if(typeof value==='object') return <div className={label?'approvalField':undefined}>{label&&<strong>{label.replace(/([A-Z])/g,' $1')}</strong>}{Array.isArray(value)?value.map((entry,index)=><PayloadPreview key={index} label={'Item '+(index+1)} value={entry}/>):Object.entries(value).filter(([key])=>!['id','_id'].includes(key)).map(([key,entry])=><PayloadPreview key={key} label={key} value={entry}/>)}</div>;
  const text=typeof value==='boolean'?(value?'Yes':'No'):String(value).replace(/<\/(?:p|h[1-6]|li|blockquote)>/gi,'\n\n').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
  return <div className='approvalField'><strong>{label?.replace(/([A-Z])/g,' $1')}</strong><p>{text}</p></div>;
}
