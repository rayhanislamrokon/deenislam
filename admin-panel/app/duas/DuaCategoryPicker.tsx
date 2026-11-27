"use client";

import { useState } from "react";

type Props = {
  value: string;
  categories: string[];
  onChange: (value: string) => void;
  onRename: (from: string, to: string) => Promise<boolean>;
};

export default function DuaCategoryPicker({ value, categories, onChange, onRename }: Props) {
  const [mode, setMode] = useState<"add" | "edit" | null>(null);
  const [draft, setDraft] = useState("");
  const [working, setWorking] = useState(false);
  const options = Array.from(
    new Set(["Dua & Azkar", ...categories, value].map((item) => item.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const apply = async () => {
    const next = draft.trim();
    if (!next || working || (mode === "edit" && next === value)) return;
    if (mode === "edit") {
      setWorking(true);
      try { if (!await onRename(value, next)) return; }
      finally { setWorking(false); }
    } else {
      onChange(next);
    }
    setDraft("");
    setMode(null);
  };

  return (
    <div className="categoryPicker">
      <label>
        Dua category
        <select value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </label>
      {!mode ? (
        <div className="categoryActions">
          <button type="button" onClick={() => { setDraft(""); setMode("add"); }}>
            + Add new category
          </button>
          <button type="button" disabled={!value.trim()} onClick={() => { setDraft(value); setMode("edit"); }}>
            Edit category
          </button>
        </div>
      ) : (
        <div className="newCategory">
          <input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                apply();
              }
            }}
            aria-label="Category name"
            maxLength={200}
            disabled={working}
            placeholder="Enter a category name"
          />
          <button type="button" onClick={apply} disabled={working || !draft.trim() || (mode === "edit" && draft.trim() === value)}>{mode === "edit" ? "Rename category" : "Use category"}</button>
          <button type="button" className="cancel" disabled={working} onClick={() => setMode(null)}>
            Cancel
          </button>
        </div>
      )}
      <small>
        A new category is saved with this Dua. Editing an existing category renames it for all saved Duas. Categories appear in Web,
        App and Daily Prayer selection.
      </small>
      <style jsx>{`
        .categoryPicker{display:grid;gap:8px;padding:12px;border:1px solid #c8dccf;border-radius:12px;background:#f4faf6}
        label{font-size:11px;font-weight:800}
        select,input{width:100%;margin-top:6px;padding:11px;border:1px solid #c8dccf;border-radius:9px;background:#fff;color:#173d2e}
        button{justify-self:start;padding:8px 11px;border:0;border-radius:8px;background:#087a4d;color:#fff;font-size:10px;font-weight:800;cursor:pointer}
        .categoryActions{display:flex;gap:8px;flex-wrap:wrap}
        button:disabled{opacity:.55;cursor:default}
        .newCategory{display:grid;grid-template-columns:1fr auto auto;gap:7px;align-items:end}
        .newCategory input{margin:0}
        .cancel{background:#e8f1eb;color:#315847}
        small{color:#66796f;font-size:9px;line-height:1.5}
        @media(max-width:650px){.newCategory{grid-template-columns:1fr}.newCategory button{width:100%}}
      `}</style>
    </div>
  );
}
