"use client";
import { useEffect, useState } from "react";
const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
export default function ContentRequests() {
  const [items,setItems] = useState<any[]>([]), [message,setMessage] = useState(""), [working,setWorking] = useState(""), [open,setOpen] = useState("");
  const [loading,setLoading] = useState(true), [loadError,setLoadError] = useState("");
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
    if(!confirm(decision==='approve'?'Publish this change to Web and App?':'Remove this pending change? Existing live content will stay unchanged.')) return;
    setWorking(id); try { const response=await fetch(API+"/api/admin/content-requests/"+id,{method:'PATCH',headers:headers(),body:JSON.stringify({decision})});const body=await readResponse(response);setMessage(body.message);await load(); }catch(e:any){setMessage(e.message);}finally{setWorking("");}
  }
  return <main className='approvalPage'>
    <header><small>SUPER ADMIN REVIEW</small><h1>Add & Edit Requests</h1><p>Review pending changes before publishing to Web and App.</p></header>
    {message && <p role='status'>{message}</p>}
    <section><div className='head'><h2>{loading ? 'Loading requests…' : loadError ? 'Unable to load requests' : `${items.length} pending changes`}</h2><button disabled={loading} onClick={()=>void load()}>Refresh</button></div>
      {loadError && <p role='alert'>{loadError}</p>}
      {!loading && !loadError && !items.length && <p>No changes awaiting approval.</p>}
      {items.map(item=><article key={item.id}><div className='row'><div><small>{item.action.toUpperCase()} · {item.resourceType}</small><h3>{item.payload?.title || item.payload?.name || item.path}</h3><p>{item.requestedBy} · {new Date(item.createdAt).toLocaleString()}</p></div><nav><button onClick={()=>setOpen(open===item.id?"":item.id)}>Review content</button><button disabled={!!working || item.status!=='pending'} onClick={()=>void decide(item.id,'reject')}>Reject</button><button disabled={!!working || item.status!=='pending'} onClick={()=>void decide(item.id,'approve')}>{working===item.id?'Working…':'Approve & Publish'}</button></nav></div>{item.lastError&&<p>{item.lastError}</p>}{open===item.id&&<pre>{JSON.stringify(item.payload,null,2)}</pre>}</article>)}
    </section>
    <style jsx>{`main{padding:28px;background:#f4f8f4;min-height:100vh;color:#204333}header{padding:26px;border-radius:20px;background:linear-gradient(120deg,#064b35,#08835b);color:#fff}small{font-size:10px;letter-spacing:1px;font-weight:700}h1{margin:8px 0}header small{color:#e6c76d}section{margin-top:20px;padding:24px;border:1px solid #dce8de;border-radius:18px;background:#fff}.head,.row,nav{display:flex;align-items:center;justify-content:space-between;gap:12px}nav{flex-wrap:wrap}article{padding:20px 0;border-top:1px solid #e6ede6}h3{font-size:16px;overflow-wrap:anywhere}p{font-size:13px;line-height:1.6}button{cursor:pointer}button:disabled{opacity:.5}pre{white-space:pre-wrap;overflow-wrap:anywhere;max-height:450px;overflow:auto;background:#f5f8f5;padding:16px;border-radius:12px;font-size:12px}@media(max-width:800px){.row{align-items:stretch;flex-direction:column}main{padding:16px}}`}</style>
  </main>;
}
