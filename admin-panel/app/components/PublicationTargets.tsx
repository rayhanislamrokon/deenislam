"use client";

const options = [["mobile", "Mobile App"], ["web", "Web"], ["desktop", "Desktop"]] as const;
export type PublicationTarget = (typeof options)[number][0];

export default function PublicationTargets({ value, published, onChange, disabled }: {
  value?: PublicationTarget[];
  published: boolean;
  onChange: (targets: PublicationTarget[]) => void;
  disabled?: boolean;
}) {
  const selected = value ?? (published ? options.map(([target]) => target) : []);
  return <fieldset disabled={disabled} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
    <legend style={{ fontWeight: 700, marginBottom: 5 }}>Publish on</legend>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {options.map(([target, label]) => <label key={target} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
        <input type="checkbox" checked={selected.includes(target)} onChange={event => onChange(event.target.checked ? [...selected, target] : selected.filter(item => item !== target))} />
        {label}
      </label>)}
    </div>
  </fieldset>;
}
