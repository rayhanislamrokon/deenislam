"use client";

import { useState } from "react";

type Props = {
  value: string;
  categories: string[];
  onChange: (value: string) => void;
};

export default function DuaCategoryPicker({ value, categories, onChange }: Props) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const options = Array.from(
    new Set(["Dua & Azkar", ...categories, value].map((item) => item.trim()).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b));

  const apply = () => {
    const next = draft.trim();
    if (!next) return;
    onChange(next);
    setDraft("");
    setAdding(false);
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
      {!adding ? (
        <button type="button" onClick={() => setAdding(true)}>
          + Add new category
        </button>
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
            placeholder="Enter a new category name"
          />
          <button type="button" onClick={apply}>Use category</button>
          <button type="button" className="cancel" onClick={() => setAdding(false)}>
            Cancel
          </button>
        </div>
      )}
      <small>
        The category is saved with this Dua and automatically appears in Web,
        App and Daily Prayer selection.
      </small>
      <style jsx>{`
        .categoryPicker{display:grid;gap:8px;padding:12px;border:1px solid #c8dccf;border-radius:12px;background:#f4faf6}
        label{font-size:11px;font-weight:800}
        select,input{width:100%;margin-top:6px;padding:11px;border:1px solid #c8dccf;border-radius:9px;background:#fff;color:#173d2e}
        button{justify-self:start;padding:8px 11px;border:0;border-radius:8px;background:#087a4d;color:#fff;font-size:10px;font-weight:800;cursor:pointer}
        .newCategory{display:grid;grid-template-columns:1fr auto auto;gap:7px;align-items:end}
        .newCategory input{margin:0}
        .cancel{background:#e8f1eb;color:#315847}
        small{color:#66796f;font-size:9px;line-height:1.5}
        @media(max-width:650px){.newCategory{grid-template-columns:1fr}.newCategory button{width:100%}}
      `}</style>
    </div>
  );
}
