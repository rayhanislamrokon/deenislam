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

function equalValue(left: unknown, right: unknown) {
  return Object.is(left, right) ||
    (left != null && right != null && typeof left === "object" && typeof right === "object" &&
      JSON.stringify(left) === JSON.stringify(right));
}

function sameArrayEntry(left: unknown, right: unknown) {
  if (isRecord(left) && isRecord(right) && typeof left.number === "number" && typeof right.number === "number") {
    const { number: leftNumber, ...leftFields } = left;
    const { number: rightNumber, ...rightFields } = right;
    return leftNumber === rightNumber ? equalValue(left, right) : equalValue(leftFields, rightFields);
  }
  return equalValue(left, right);
}

function changesBetween(before: unknown, after: unknown, path = ""): Change[] {
  if (equalValue(before, after)) return [];
  if (Array.isArray(before) && Array.isArray(after)) {
    let start = 0, endBefore = before.length, endAfter = after.length;
    while (start < Math.min(endBefore, endAfter) && sameArrayEntry(before[start], after[start])) start++;
    while (endBefore > start && endAfter > start && sameArrayEntry(before[endBefore - 1], after[endAfter - 1])) {
      endBefore--;
      endAfter--;
    }
    const label = /(?:^| \/ )pages$/.test(path) ? (path === "pages" ? "Part or page" : "Page") : "Item";
    return Array.from({ length: Math.max(endBefore, endAfter) - start }, (_, offset) => {
      const index = start + offset;
      const previous = index < endBefore ? before[index] : undefined;
      const proposed = index < endAfter ? after[index] : undefined;
      const entry = isRecord(proposed) ? proposed : isRecord(previous) ? previous : undefined;
      const title = typeof entry?.title === "string" && entry.title.trim() ? " · " + entry.title.trim() : "";
      return changesBetween(previous, proposed, [path, label + " " + (index + 1) + title].filter(Boolean).join(" / "));
    }).flat();
  }
  if (isRecord(after)) {
    return Object.entries(after)
      .filter(([key]) => !["_id", "id", "createdAt", "updatedAt", "removedCoverImages"].includes(key) &&
        !key.startsWith("_pending") &&
        !(key === "text" && typeof after.markdown === "string" && after.markdown.trim() && after.text === after.markdown))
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

function readableText(text: string) {
  return text
    .replace(/<\/(?:p|h[1-6]|li|blockquote)>/gi, "\n\n")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&")
    .trim();
}

function changedText(before: unknown, after: unknown) {
  if (typeof before !== "string" || typeof after !== "string") return null;
  const previous = readableText(before), proposed = readableText(after);
  if (previous === proposed) return null;
  const oldWords = previous.match(/\S+|\s+/g) || [];
  const newWords = proposed.match(/\S+|\s+/g) || [];
  let start = 0, oldEnd = oldWords.length, newEnd = newWords.length;
  while (start < Math.min(oldEnd, newEnd) && oldWords[start] === newWords[start]) start++;
  while (oldEnd > start && newEnd > start && oldWords[oldEnd - 1] === newWords[newEnd - 1]) {
    oldEnd--;
    newEnd--;
  }
  if (start === 0 && oldEnd === oldWords.length && newEnd === newWords.length) return null;
  return { before: oldWords.slice(start, oldEnd).join("").trim(), after: newWords.slice(start, newEnd).join("").trim() };
}

function PreviewValue({ value }: { value: unknown }) {
  if (value === undefined || value === null || value === "") return <em>Empty</em>;
  if (typeof value === "boolean") return <>{value ? "Yes" : "No"}</>;
  if (Array.isArray(value)) return value.length ? <ul>{value.map((entry, i) => <li key={i}><PreviewValue value={entry} /></li>)}</ul> : <em>Empty list</em>;
  if (isRecord(value)) return <dl>{Object.entries(value).map(([key, entry]) => <div key={key}><dt>{fieldLabel(key)}</dt><dd><PreviewValue value={entry} /></dd></div>)}</dl>;
  const text = String(value);
  const readable = readableText(text);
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
  const hasPageChanges = item.resourceType === "library-books" && rows.some(row => /^pages(?: \/ |$)/.test(row.path));
  const visibleRows = hasPageChanges ? rows.filter(row => row.path !== "content") : rows;
  if (editing && !compared) {
    return <details className="approvalChange">
      <summary>Current content unavailable · View submitted values</summary>
      <PreviewValue value={item.payload} />
    </details>;
  }

  return <>
    {visibleRows.length === 0 && <p className="approvalCompareNote">{editing ? "No differences found in the submitted fields." : "No submitted fields to preview."}</p>}
    {visibleRows.length > 0 && <p className="approvalChangeCount">{visibleRows.length} {visibleRows.length === 1 ? "change" : "changes"} to review</p>}
    {visibleRows.map(({ path, before, after }) => {
      const excerpt = changedText(before, after);
      const added = before === undefined, removed = after === undefined;
      const category = added || (excerpt && !excerpt.before) ? "Added" : removed || (excerpt && !excerpt.after) ? "Removed" : "Edited";
      const showBefore = !added && (!excerpt || Boolean(excerpt.before));
      const showAfter = !removed && (!excerpt || Boolean(excerpt.after));
      return (
      <section className="approvalChange" key={path}>
        <div className="approvalChangeHeading">
          <h4>{path || "Content"}</h4>
          <span className={`approvalBadge approvalChange${category}`}>{category}</span>
        </div>
        <div className={showBefore && showAfter ? "approvalChangeColumns" : undefined}>
          {showBefore && <div className="approvalBefore"><b>{excerpt ? "Previous text" : "Current"}</b><div>{excerpt ? excerpt.before : <PreviewValue value={before} />}</div></div>}
          {showAfter && <div className="approvalAfter"><b>{excerpt ? "New text" : "Proposed"}</b><div>{excerpt ? excerpt.after : <PreviewValue value={after} />}</div></div>}
        </div>
      </section>
      );
    })}
  </>;
}
