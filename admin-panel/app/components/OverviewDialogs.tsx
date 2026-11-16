"use client";
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { type Filters } from './useExecutiveOverview';
import './overview-functional.css';
export function OverviewDialog({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    ref.current?.querySelector<HTMLElement>('button,input,select')?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key === 'Tab') {
        const items = [...ref.current!.querySelectorAll<HTMLElement>('button:not([disabled]),input,select,a[href]')];
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); previous?.focus(); };
  }, [close]);
  return createPortal(<div className="overviewDialogBackdrop" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}><div ref={ref} className="overviewDialog" role="dialog" aria-modal="true" aria-label={title}><header><h2>{title}</h2><button onClick={close} aria-label="Close dialog">×</button></header>{children}</div></div>, document.body);
}
export function OverviewFilters({ filters, choices, apply, close }: { filters: Filters; choices: Record<string, { label: string; count: number }[]>; apply: (value: Filters) => void; close: () => void }) {
  const [draft, setDraft] = useState(filters);
  return <OverviewDialog title="Filter website sessions" close={close}><form onSubmit={e => { e.preventDefault(); apply(draft); close(); }}>
    {(['country','device','browser','channel'] as const).map(key => <label key={key}>{key[0].toUpperCase() + key.slice(1)}<select value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })}><option value="">All</option>{[...new Set([...(choices[{ country: 'countries', device: 'devices', browser: 'browsers', channel: 'channels' }[key]] || []).map(r => r.label), ...(draft[key] ? [draft[key]] : [])])].map(label => <option key={label}>{label}</option>)}</select></label>)}
    <footer><button type="button" onClick={() => setDraft({ country:'',device:'',browser:'',channel:'' })}>Reset</button><button className="overviewPrimary" type="submit">Apply filters</button></footer>
  </form></OverviewDialog>;
}
