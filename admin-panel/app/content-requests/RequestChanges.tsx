import { useEffect, useState } from "react";

interface ReviewRequest {
  path: string;
  resourceType: string;
  action: string;
  payload: unknown;
}

type Fields = Record<string, unknown>;
type Change = { path: string; before: unknown; after: unknown };
type Comparison = { status: "loading" | "unavailable" } | { status: "ready"; record: Fields };

function isRecord(value: unknown): value is Fields {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function fieldLabel(key: string) {
  return key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ");
}

function changesBetween(before: unknown, after: unknown, path = ""): Change[] {
  if (Object.is(before, after)) return [];
  if (Array.isArray(before) && Array.isArray(after)) {
    return Array.from({ length: Math.max(before.length, after.length) }, (_, index) =>
      changesBetween(before[index], after[index], [path, "Item " + (index + 1)].filter(Boolean).join(" / ")),
    ).flat();
  }
  if (isRecord(after)) {
    return Object.entries(after)
      .filter(([key]) => !["_id", "id"].includes(key) && !key.startsWith("_pending"))
      .flatMap(([key, value]) =>
        changesBetween(isRecord(before) ? before[key] : undefined, value, [path, fieldLabel(key)].filter(Boolean).join(" / ")),
      );
  }
  return [{ path, before, after }];
}

async function loadLiveRecord(item: ReviewRequest, api: string, signal: AbortSignal): Promise<Fields | null> {
  const base = new URL(api, window.location.origin);
  const path = new URL(item.path, base);
  const prefix = "/api/admin/" + item.resourceType;
  if (path.origin !== base.origin || (path.pathname !== prefix && !path.pathname.startsWith(prefix + "/"))) return null;

  const token = sessionStorage.getItem("deenislam_admin_token") || "";
  const fetchData = async (url: URL): Promise<unknown> => {
    const response = await fetch(url, {
      headers: { Authorization: "Bearer " + token },
      cache: "no-store",
      redirect: "error",
      signal,
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) return null;
    return (await response.json()).data;
  };
  const direct = await fetchData(path);
  if (isRecord(direct)) return direct;
  if (path.pathname === prefix) return null;

  const listPath = new URL(path);
  const target = decodeURIComponent(listPath.pathname.split("/").pop() || "");
  if (!target) return null;
  listPath.pathname = path.pathname.slice(0, path.pathname.lastIndexOf("/"));
  const list = await fetchData(listPath);
  if (!Array.isArray(list)) return null;
  const payload = isRecord(item.payload) ? item.payload : {};
  const matches = list.filter((row): row is Fields =>
    isRecord(row) && [row.id, row._id, row.slug, row.date].some((id) => id != null && String(id) === target) &&
    (!payload.language || !row.language || payload.language === row.language),
  );
  return matches.length === 1 ? matches[0] : null;
}

function PreviewValue({ value }: { value: unknown }) {
  if (value === undefined || value === null || value === "") return <em>Empty</em>;
  if (typeof value === "boolean") return <>{value ? "Yes" : "No"}</>;
  if (Array.isArray(value)) return value.length ? <ul>{value.map((entry, i) => <li key={i}><PreviewValue value={entry} /></li>)}</ul> : <em>Empty list</em>;
  if (isRecord(value)) return <dl>{Object.entries(value).map(([key, entry]) => <div key={key}><dt>{fieldLabel(key)}</dt><dd><PreviewValue value={entry} /></dd></div>)}</dl>;
  const text = String(value);
  const readable = text
    .replace(/<\/(?:p|h[1-6]|li|blockquote)>/gi, "\n\n")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .trim();
  if (readable === text) return <>{text}</>;
  return <>
    {readable || <em>No visible text</em>}
    <details className="approvalMarkup"><summary>View source</summary><code>{text}</code></details>
  </>;
}

export function RequestChanges({ item, api }: { item: ReviewRequest; api: string }) {
  const [comparison, setComparison] = useState<Comparison>({ status: "loading" });

  useEffect(() => {
    if (item.action !== "edit") return;
    const request = new AbortController();
    void loadLiveRecord(item, api, request.signal).then((record) => {
      if (!request.signal.aborted) setComparison(record ? { status: "ready", record } : { status: "unavailable" });
    }).catch(() => {
      if (!request.signal.aborted) setComparison({ status: "unavailable" });
    });
    return () => request.abort();
  }, [api, item]);

  const editing = item.action === "edit";
  if (editing && comparison.status === "loading") return <p role="status">Checking the current content…</p>;
  const compared = editing && comparison.status === "ready";
  const rows = changesBetween(compared ? comparison.record : undefined, item.payload);

  return <>
    {editing && !compared && <p className="approvalCompareNote">Current content is unavailable for comparison. These are the submitted values.</p>}
    {compared && rows.length === 0 && <p className="approvalCompareNote">No differences found in the submitted fields.</p>}
    {rows.map(({ path, before, after }) => (
      <section className="approvalChange" key={path}>
        <h4>{path || "Content"}</h4>
        <div className={compared ? "approvalChangeColumns" : undefined}>
          {compared && <div className="approvalBefore"><b>Current</b><div><PreviewValue value={before} /></div></div>}
          <div className="approvalAfter"><b>{compared ? "Proposed" : editing ? "Submitted" : "New"}</b><div><PreviewValue value={after} /></div></div>
        </div>
      </section>
    ))}
  </>;
}
