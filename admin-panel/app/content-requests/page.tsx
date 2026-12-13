"use client";
import { adminConfirm } from "../components/adminDialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { RequestChanges } from "./RequestChanges";
import "./approval.css";
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:6002").replace(/\/$/, "");
const headers = () => ({"Content-Type":"application/json",Authorization:"Bearer "+(sessionStorage.getItem("deenislam_admin_token") || "")});
type ReviewedRequest = { id: string; contentTitle?: string; path: string; resourceType: string; requestedBy: string; status: "approved" | "rejected"; reviewedAt?: string };
async function readResponse(response: Response) {
  if (!(response.headers.get("content-type") || "").includes("application/json")) throw Error("Approval API is unavailable.");
  const body = await response.json();
  if (!response.ok) throw Error(body.message || "Unable to load approval requests.");
  return body;
}
export default function ContentRequests() {
  const [items,setItems] = useState<any[]>([]), [message,setMessage] = useState(""), [working,setWorking] = useState(""), [open,setOpen] = useState("");
  const [loading,setLoading] = useState(true), [loadError,setLoadError] = useState("");
  const [filter,setFilter] = useState('all');
  const [reviewed, setReviewed] = useState<ReviewedRequest[]>([]);
  const [preview, setPreview] = useState<{ id: string; revision: number; item?: any; error?: string } | null>(null);
  const visibleItems = items.filter(item => filter === 'all' || item.action === filter);
  const activeLoad = useRef<AbortController | null>(null);
  const load = useCallback(async (background = false) => {
    if (background && activeLoad.current) return;
    activeLoad.current?.abort();
    const request = new AbortController();
    activeLoad.current = request;
    if (!background) setLoading(true);
    try {
      const response = await fetch(API + "/api/admin/content-requests?summary=1", {
        headers: headers(), cache: "no-store", signal: request.signal,
      });
      const body = await readResponse(response);
      if (request.signal.aborted) return;
      setItems(body.data || []);
      setReviewed(body.reviewed || []);
      setLoadError("");
    } catch (error) {
      if (!request.signal.aborted && !background) {
        setLoadError(error instanceof Error ? error.message : "Unable to load approval requests.");
      }
    } finally {
      if (activeLoad.current === request) {
        activeLoad.current = null;
        setLoading(false);
      }
    }
  }, []);
  useEffect(() => {
    void load();
    const refresh = () => { if (document.visibilityState === "visible") void load(true); };
    const timer = window.setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
      activeLoad.current?.abort();
      activeLoad.current = null;
    };
  }, [load]);
  const previewRevision = items.find(item => item.id === open)?.revision || 1;
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    async function loadPreview() {
      try {
        const response = await fetch(API + "/api/admin/content-requests/" + encodeURIComponent(open), {
          headers: headers(), cache: "no-store", signal: controller.signal,
        });
        const result = await readResponse(response);
        if (!controller.signal.aborted) setPreview({ id: open, revision: previewRevision, item: result.data });
      } catch (error) {
        if (!controller.signal.aborted) setPreview({
          id: open, revision: previewRevision,
          error: error instanceof Error ? error.message : "Unable to load the request preview.",
        });
      }
    }
    void loadPreview();
    return () => controller.abort();
  }, [open, previewRevision]);
  const activePreview = preview?.id === open && preview.revision === previewRevision ? preview : null;
  async function decide(id:string, decision:string) {
    const draft = items.find(item=>item.id===id)?.payload?.published === false;
    if(!await adminConfirm(decision==='approve'?(draft?'Approve and save this draft? It will not appear on Web or App until Published is enabled.':'Approve this change for Web and App?'):'Remove this pending change? Existing live content will stay unchanged.')) return;
    setWorking(id); try { const response=await fetch(API+"/api/admin/content-requests/"+id,{method:'PATCH',headers:headers(),body:JSON.stringify({decision,revision:items.find(item=>item.id===id)?.revision || 1})});const body=await readResponse(response);setMessage(body.message);window.parent.postMessage("deen-content-requests-updated",window.location.origin);await load(); }catch(e:any){setMessage(e.message);await load();}finally{setWorking("");}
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
      <div className='approvalRequestTop'><div className='approvalRequestInfo'><span className={'approvalBadge approvalBadge-' + (item.action === 'add' ? 'add' : 'edit')}>{item.action === 'add' ? 'New content' : 'Edited content'} / {String(item.resourceType).replaceAll('-',' ')}</span><h3>{item.payload?.title || item.payload?.name || item.path}</h3><p>{item.requestedBy}<br/>{new Date(item.updatedAt || item.createdAt).toLocaleString()}</p></div>
        <div className='approvalActions'><button className='approvalButton' aria-expanded={open===item.id} onClick={()=>setOpen(open===item.id?'':item.id)}>{open===item.id?'Hide preview':'Review content'}</button><button className='approvalButton approvalReject' disabled={!!working || item.status!=='pending'} onClick={()=>void decide(item.id,'reject')}>Reject</button><button className='approvalButton approvalApprove' disabled={!!working || item.status!=='pending'} onClick={()=>void decide(item.id,'approve')}>{working===item.id?'Working...':item.payload?.published===false?'Approve Draft':'Approve & Publish'}</button></div>
      </div>
      {item.payload?.published===false&&<p className='approvalNotice'>Draft submission: Published is disabled. Approval will save this change privately.</p>}
      {item.lastError&&<p className='approvalNotice approvalError'>{item.lastError}</p>}
      {open===item.id&&<div className='approvalPreview'>
        <div className='approvalPreviewHeading'><b>{item.action === 'add' ? 'New content' : 'Changes requested'}</b><span>Pending approval</span></div>
        {activePreview?.item ? <RequestChanges key={item.id + ':' + previewRevision} item={activePreview.item} api={API} />
          : activePreview?.error ? <p role="alert">{activePreview.error}</p> : <p role="status">Loading request content…</p>}
      </div>}
    </article>)}
    </section>
    {reviewed.length > 0 && <section className="approvalList" aria-labelledby="recently-reviewed-title">
      <div className="approvalListHead"><div><h2 id="recently-reviewed-title">Reviewed requests · Last 30 days</h2></div></div>
      {reviewed.map(item => <article className="approvalRequest" key={item.id}>
        <div className="approvalRequestTop">
          <div className="approvalRequestInfo">
            <span className={`approvalBadge approvalBadge-${item.status === "approved" ? "add" : "edit"}`}>{item.status === "approved" ? "Approved" : "Rejected"}</span>
            <h3>{item.contentTitle || item.path}</h3>
            <p>{item.requestedBy}{item.reviewedAt && <> · <time dateTime={item.reviewedAt}>{new Date(item.reviewedAt).toLocaleString()}</time></>}</p>
          </div>
        </div>
      </article>)}
    </section>}
  </main>;
}
