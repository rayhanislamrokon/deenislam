"use client";
import {useEffect,useRef,useState}from"react";
const API=(process.env.NEXT_PUBLIC_API_URL||"http://localhost:4000").replace(/\/$/,"");
const money=(n:number,c="USD")=>new Intl.NumberFormat("en-US",{style:"currency",currency:c}).format(n||0);
const formatDate = (date: Date, includeTime = false) =>
  Number.isFinite(date.getTime())
    ? date.toLocaleString(undefined, { dateStyle: "medium", ...(includeTime ? { timeStyle: "short" } : {}) })
    : "Unavailable";

function regularPlanEnd(purchasedAt: string, months: number) {
  const end = new Date(purchasedAt);
  if (!Number.isFinite(end.getTime()) || !Number.isInteger(months) || months < 1) return null;
  const day = end.getDate();
  end.setDate(1);
  end.setMonth(end.getMonth() + months);
  end.setDate(Math.min(day, new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate()));
  return end;
}

type BillingAction = "cancel" | "delete" | "revoke";

function subscriptionProgress(row: {
  accessRevokedAt?: string | null;
  purchasedAt: string;
  durationMonths: number;
  expiresAt?: string | null;
  renewalCancelled?: boolean;
}, now: number) {
  if (row.accessRevokedAt) return { label: "Revoked" };
  if (row.renewalCancelled) return { label: "Cancelled" };
  const expiry = row.expiresAt ? new Date(row.expiresAt) : null;
  const planEnd = regularPlanEnd(row.purchasedAt, row.durationMonths);
  const showPlanEnd = planEnd && (!expiry || (expiry < planEnd && formatDate(expiry) !== formatDate(planEnd)));
  const end = showPlanEnd ? planEnd : expiry;
  if (!end || !Number.isFinite(end.getTime())) return { label: "Unavailable" };
  const millisecondsLeft = end.getTime() - now;
  if (millisecondsLeft <= 0) return { label: "Expired" };
  const minutes = Math.ceil(millisecondsLeft / 60_000);
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const time = days > 0 ? `${days}d${hours ? ` ${hours}h` : ""}`
    : hours > 0 ? `${hours}h${minutes % 60 ? ` ${minutes % 60}m` : ""}` : `${minutes}m`;
  return { label: "Active", remaining: `${time} left` };
}

async function hasSuperAdminSession(token: string) {
  if (!token) return false;
  try {
    const response = await fetch(API + "/api/admin/session", {
      headers: { Authorization: "Bearer " + token },
      cache: "no-store",
    });
    return response.ok && (await response.json()).data?.adminRole === "super_admin";
  } catch {
    return false;
  }
}

export default function BillingHistory(){const[data,setData]=useState<any>({summary:{transactions:0,paid:0,revenue:0,refunded:0},items:[]}),[search,setSearch]=useState(""),[status,setStatus]=useState("all"),[loading,setLoading]=useState(true),[error,setError]=useState("");async function load(){setLoading(true);setError("");try{const q=new URLSearchParams({status});if(search.trim())q.set("search",search.trim());const token=sessionStorage.getItem("deenislam_admin_token")||"",r=await fetch(API+"/api/admin/billing-history?"+q,{headers:{Authorization:"Bearer "+token}}),type=r.headers.get("content-type")||"",j=type.includes("json")?await r.json():null;if(!j)throw Error(r.status===404?"Billing API is not loaded. Restart the backend server.":"Invalid response from backend.");if(!r.ok)throw Error(j.message);const items = j.data.items;
      if (items.some((item: { canDelete?: boolean }) => item.canDelete === undefined) && await hasSuperAdminSession(token)) {
        setData({ ...j.data, items: items.map((item: { canDelete?: boolean }) => ({
          ...item,
          canDelete: item.canDelete ?? true,
        })) });
      } else {
        setData(j.data);
      }
    }catch(e){setError(e instanceof Error?e.message:"Unable to load billing history.")}finally{setLoading(false)}}useEffect(()=>{void load()},[status]);
  const [pending, setPending] = useState<{ id: string; action: BillingAction } | null>(null);
  const [confirmation, setConfirmation] = useState<{ id: string; action: BillingAction; product: string } | null>(null);
  const [refund, setRefund] = useState("");
  const confirmationDialog = useRef<HTMLDialogElement>(null);

  function openConfirmation(id: string, action: BillingAction, product: string) {
    if (pending || !confirmationDialog.current || confirmationDialog.current.open) return;
    setRefund("");
    setConfirmation({ id, action, product });
    confirmationDialog.current.showModal();
  }
  const [actionResult, setActionResult] = useState<{ message: string; error: boolean } | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);
  async function updateRecord(id: string, action: BillingAction) {
    if (pending) return;
    setPending({ id, action });
    setActionResult(null);
    try {
      const token = sessionStorage.getItem("deenislam_admin_token") || "";
      const path = "/api/admin/billing-history/" + encodeURIComponent(id);
      const suffix = action === "cancel" ? "/cancel-renewal" : action === "revoke" ? "/revoke-access" : "";
      const response = await fetch(API + path + suffix, {
        method: action === "delete" ? "DELETE" : "POST",
        headers: { Authorization: "Bearer " + token, ...(action === "revoke" ? { "Content-Type": "application/json" } : {}) },
        body: action === "revoke" ? JSON.stringify({ refund }) : undefined,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        const message = result?.message;
        if (response.status === 404 && (!message || /^not found\.?$/i.test(message))) {
          throw new Error("This action is unavailable on the current backend. Update the billing API to enable it.");
        }
        throw new Error(message || "Unable to update billing record.");
      }
      if (!result?.message) throw new Error("The billing API did not confirm this action.");
      setActionResult({ message: result.message, error: false });
      await load();
    } catch (error) {
      setActionResult({ message: error instanceof Error ? error.message : "Unable to update billing record.", error: true });
    } finally {
      setPending(null);
    }
  }
  return <main><header><div><small>REVENUE & SUBSCRIPTIONS</small><h1>Billing History</h1><p>Verified purchases, subscriptions, refunds and complimentary access.</p></div><button onClick={()=>void load()}>{loading?"Loading…":"Refresh"}</button></header><section className="stats"><article><span>Total transactions</span><b>{data.summary.transactions}</b></article><article><span>Paid purchases</span><b>{data.summary.paid}</b></article><article><span>Gross revenue</span><b>{money(data.summary.revenue)}</b></article><article><span>Refunded</span><b>{money(data.summary.refunded)}</b></article></section><section className="panel"><div className="tools"><form onSubmit={e=>{e.preventDefault();void load()}}><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="User, email, transaction or product"/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All status</option><option value="paid">Paid</option><option value="inactive">Inactive</option><option value="pending">Pending</option><option value="refunded">Refunded</option><option value="failed">Failed</option></select><button>Search</button></form></div>{actionResult && <p className={`billingFeedback ${actionResult.error ? "billingFeedbackError" : ""}`} role={actionResult.error ? "alert" : "status"}>{actionResult.message}</p>}{error?<p className="error">{error}</p>:<div className="table billingTable"><table><thead><tr><th>User</th><th>Product</th><th>Amount</th><th>Provider</th><th>Purchase Date</th><th>Regular Plan End</th><th>Transaction ID</th><th>Actions</th></tr></thead><tbody>{data.items.map((x:any) => {
      const progress = subscriptionProgress(x, now);
      return <tr key={x.id}><td className="billingUser"><b>{x.user.name||"Unknown user"}</b><small>{x.user.email||"No email"}</small></td><td className="billingProduct"><b>{x.productName||x.productId}</b><small>{x.durationMonths?x.durationMonths+" month(s)":x.planId||x.source}</small></td><td className="amount">{money(x.amount,x.currency)}</td><td>{x.provider === "google_play" ? "Google Play" : x.provider}</td><td>{formatDate(new Date(x.purchasedAt), true)}</td><td>{x.durationMonths > 0 ? formatDate(regularPlanEnd(x.purchasedAt, x.durationMonths) ?? new Date(NaN)) : "?"}</td><td className="billingTransaction"><code>{x.transactionId||"—"}</code></td><td><div className="rowActions">
      {x.provider === "google_play" && (
        <div className="planProgress">
          <span className={`status ${progress.label.toLowerCase()}`}>{progress.label}</span>
          {progress.remaining && <small>{progress.remaining}</small>}
        </div>
      )}
      {x.canDelete && <div className="billingButtons">
      {x.provider === "google_play" && (
        <button className="billingCancel" type="button" disabled={pending !== null || x.renewalCancelled || x.accessRevokedAt} onClick={() => openConfirmation(x.id, "cancel", x.productName || x.productId)}>
          {pending?.id === x.id && pending?.action === "cancel" ? "Cancelling..." : "Cancel subscription"}
        </button>
      )}
        {x.provider === "google_play" && !x.accessRevokedAt && (
          <button className="deleteButton" type="button" disabled={pending !== null} onClick={() => openConfirmation(x.id, "revoke", x.productName || x.productId)}>
            {pending?.id === x.id && pending?.action === "revoke" ? "Revoking..." : "Revoke access"}
          </button>
        )}
        <button className="deleteButton" type="button" disabled={pending !== null} onClick={() => openConfirmation(x.id, "delete", x.productName || x.productId)}>
          {pending?.id === x.id && pending?.action === "delete" ? "Deleting..." : "Delete"}
        </button>
      </div>}
    </div></td></tr>;
    })}</tbody></table>{!loading&&!data.items.length&&<p className="empty">No billing transactions recorded yet.</p>}</div>}</section>
    <dialog
      ref={confirmationDialog}
      className="billingDialog"
      aria-labelledby="billing-confirm-title"
      aria-describedby="billing-confirm-description"
      onClose={() => setConfirmation(null)}
    >
      <div className="billingDialogBody">
        <h2 id="billing-confirm-title">{confirmation?.action === "delete" ? "Delete billing record?" : confirmation?.action === "revoke" ? "Revoke subscription access now?" : "Stop subscription renewal?"}</h2>
        {confirmation?.product && <p className="billingDialogProduct">{confirmation.product}</p>}
        <p id="billing-confirm-description">
          {confirmation?.action === "delete"
            ? "This removes the row from admin Billing History. The payment record and subscription are retained."
            : confirmation?.action === "revoke" ? "Access from this purchase ends immediately. Google Play will process the refund you select."
            : "Google Play will stop the next renewal. The user keeps access until the current paid period ends."}
        </p>
        {confirmation?.action === "revoke" && (
          <label className="billingRefund">Refund type
            <select value={refund} onChange={(event) => setRefund(event.target.value)}>
              <option value="">Select refund type</option>
              <option value="prorated">Prorated refund for unused time</option>
              <option value="full">Full refund of the latest charge</option>
            </select>
          </label>
        )}
        <div className="billingDialogActions">
          <button type="button" autoFocus className="billingDialogBack" onClick={() => confirmationDialog.current?.close()}>Go back</button>
          <button
            type="button"
            className={confirmation?.action === "cancel" ? "billingDialogConfirm" : "billingDialogDelete"}
            disabled={!confirmation || pending !== null || (confirmation.action === "revoke" && !refund)}
            onClick={() => {
              if (!confirmation || pending) return;
              const { id, action } = confirmation;
              confirmationDialog.current?.close();
              void updateRecord(id, action);
            }}
          >
            {confirmation?.action === "delete" ? "Delete record" : confirmation?.action === "revoke" ? "Revoke access" : "Stop renewal"}
          </button>
        </div>
      </div>
    </dialog>
    <style>{`*{box-sizing:border-box}body{margin:0;background:#f6f9f7}main{padding:24px;font-family:Arial;color:#183d2f}header{padding:24px 28px;border-radius:20px;background:linear-gradient(135deg,#064a33,#087b50);color:white;display:flex;justify-content:space-between;align-items:center}header small{color:#f0ce57;font-weight:900;letter-spacing:1.2px}h1{margin:6px 0;font:800 30px Georgia}header p{margin:0;color:#dcece3}button{padding:11px 17px;border:0;border-radius:11px;background:#e7bd3d;color:#183d2f;font-weight:900}.stats{margin:15px 0;display:grid;grid-template-columns:repeat(4,1fr);gap:12px}.stats article{padding:17px;border:1px solid #d9e6dd;border-radius:16px;background:white}.stats span,.stats small,td small{display:block;color:#718078;font-size:10px}.stats b{display:block;margin-top:7px;font-size:24px;color:#087a4d}.panel{border:1px solid #d9e6dd;border-radius:18px;background:white;overflow:hidden}.tools{padding:15px;border-bottom:1px solid #e4ece6}.tools form{display:flex;justify-content:flex-end;gap:8px}.tools input,.tools select{min-height:41px;padding:0 12px;border:1px solid #cfdfd3;border-radius:10px}.tools input{width:300px}.table{overflow:auto}table{width:100%;min-width:1100px;border-collapse:collapse}th,td{padding:13px;text-align:left;border-bottom:1px solid #e8eee9;font-size:12px}th{background:#edf6f0;color:#536d60;font-size:10px}.amount{font-weight:900;color:#087a4d}.status{padding:6px 9px;border-radius:9px;text-transform:capitalize;font-weight:800;background:#edf0ee}.status.paid,.status.active{background:#dff4e7;color:#087746}.status.refunded,.status.failed{background:#fde9e6;color:#a03a31}code{font-size:10px;overflow-wrap:anywhere}.rowActions{display:flex;align-items:flex-start;flex-direction:column;gap:7px}.planProgress{display:flex;align-items:center;gap:8px;white-space:nowrap}.rowActions button{padding:8px 10px;white-space:nowrap}.rowActions button:disabled{opacity:.55;cursor:default}.deleteButton{background:#fde9e6;color:#9c342b}
.billingTable table{min-width:990px}
.billingTable tbody td{vertical-align:middle;line-height:1.4;padding:13px}
.billingTable tbody td:first-child{display:table-cell;min-width:152px}
.billingUser b,.billingProduct b{display:block;line-height:1.35}
.billingUser small,.billingProduct small{margin-top:3px}
.billingUser small{overflow-wrap:anywhere}
.billingProduct b{text-transform:capitalize}
.billingTable tbody tr:nth-child(even) td{background:#f8fbf9}
.billingTable tbody tr:hover td{background:#f0f7f3}
.billingTable tbody tr:last-child td{border-bottom:0}
.billingTransaction code{display:block;max-width:205px;line-height:1.45;color:#526b60;overflow-wrap:anywhere}
.billingButtons{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.billingButtons .billingCancel{background:#e7f3eb;color:#07583a}
.billingButtons .deleteButton{background:#fff0ed;color:#9c342b}
.billingFeedback{margin:12px 15px;padding:11px 13px;border:1px solid #cce3d4;border-radius:10px;background:#edf7f0;color:#18553b;font-size:13px;line-height:1.45}
.billingFeedbackError{border-color:#f0d3cb;background:#fff3ef;color:#94352c}
.error,.empty{margin:18px;padding:15px;border-radius:12px;background:#fff0ed;color:#9c342b}dialog.billingDialog{position:fixed;inset:0;margin:auto;height:fit-content;overflow:auto;width:min(440px,calc(100vw - 32px));max-height:calc(100dvh - 32px);padding:0;border:1px solid #cbded2;border-radius:20px;background:#fff;color:#183d2f;box-shadow:0 22px 65px #102e2440}dialog.billingDialog::backdrop{background:#102e2499;backdrop-filter:blur(3px)}.billingDialogBody{padding:24px}.billingDialog h2{margin:0 0 8px;font:700 24px/1.2 Georgia,serif}.billingDialog p{margin:0;color:#48675a;font-size:14px;line-height:1.55}.billingDialog p.billingDialogProduct{margin-bottom:10px;font-weight:700;color:#087746;text-transform:capitalize}.billingRefund{display:grid;gap:6px;margin-top:16px;color:#183d2f;font-weight:700}.billingRefund select{padding:9px;border:1px solid #cbded2;border-radius:8px;background:white;color:#183d2f}.billingDialogActions button:disabled{opacity:.55}.billingDialogActions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:9px;margin-top:22px}.billingDialogActions .billingDialogBack{background:#edf6f0;color:#183d2f}.billingDialogActions .billingDialogConfirm{background:#08734b;color:#fff}.billingDialogActions .billingDialogDelete{background:#ab342a;color:#fff}.billingDialogActions button:focus-visible{outline:2px solid #08734b;outline-offset:3px}@media(max-width:800px){.stats{grid-template-columns:1fr 1fr}.tools form{flex-wrap:wrap}.tools input{width:100%}}`}</style></main>}
