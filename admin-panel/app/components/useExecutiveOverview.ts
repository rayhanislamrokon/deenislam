"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
export type Filters = { country: string; device: string; browser: string; channel: string };
export const EMPTY_FILTERS: Filters = { country: '', device: '', browser: '', channel: '' };
export type Overview = {
  sessions: number; uniqueUsers: number; pageviews: number; liveUsers: number; pagesPerSession: number;
  scrollDepth: number | null; activeTime: number | null; duration: number | null;
  newSessions: number; returningSessions: number; unidentifiedSessions: number;
  measuredPages: number; legacyIdentity: boolean;
  users: { id: string; sessions: number; pages: number; country: string; device: string; lastSeen: number }[];
  intent: { engaged: number; singlePage: number };
  insights: Record<string, { count: number; measuredSessions: number; occurrences: number; pages: { path: string; sessions: number; occurrences: number }[] } | null>;
  daily: { date: string; webVisits: number; search: number; direct: number; other: number; total: number }[];
  sourceMedium: { label: string; count: number }[];
};
type Row = { label: string; count: number };
type Segment = { id: string; name: string; days: 'today' | 3 | 7 | 30; filters: Filters };
const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:6002').replace(/\/$/, '');
export function useExecutiveOverview() {
  const [rangeDays, setRangeDays] = useState<'today' | 3 | 7 | 30>(7);
  const [filters, setFilters] = useState<Filters>({ ...EMPTY_FILTERS });
  const [report, setReport] = useState<{ overview: Overview; audience: Record<string, Row[]>; availableFilters: Record<string, Row[]>; generatedAt: string; limited: boolean } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState<Segment[]>([]);
  const [activeSegment, setActiveSegment] = useState('all');
  const [notice, setNotice] = useState('');
  const [status, setStatus] = useState('Connecting');
  const sequence = useRef(0);
  const storageKey = () => 'deen_overview_segments:' + (sessionStorage.getItem('deenislam_admin_email') || 'admin');
  useEffect(() => {
    try { const value = JSON.parse(localStorage.getItem(storageKey()) || '[]'); if (Array.isArray(value)) setSaved(value.filter(s => s.id && s.name && s.filters && ['today',3,7,30].includes(s.days)).slice(0,20)); } catch {}
  }, []);
  const query = new URLSearchParams({ days: String(rangeDays === 'today' ? 1 : rangeDays), ...filters }).toString();
  const loadAll = useCallback(async () => {
    const current = ++sequence.current;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    setLoading(true); setStatus('Refreshing');
    try {
      const response = await fetch(`${API}/api/admin/web-insights?${query}`, { signal: controller.signal, cache: 'no-store', headers: { Authorization: `Bearer ${sessionStorage.getItem('deenislam_admin_token') || ''}` } });
      if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Analytics API is unavailable. Restart the backend.');
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || 'Unable to load overview.');
      if (!body.data?.overview) throw new Error('Restart the API server to enable the updated overview.');
      if (current !== sequence.current) return;
      setReport(body.data); setError(''); setStatus('Synced');
    } catch (reason) {
      if (current !== sequence.current) return;
      setError(reason instanceof Error ? reason.message : 'Unable to load overview.'); setStatus('Unavailable');
    } finally { window.clearTimeout(timeout); if (current === sequence.current) setLoading(false); }
  }, [query]);
  useEffect(() => {
    setReport(null); void loadAll();
    const timer = window.setInterval(() => { if (document.visibilityState === 'visible') void loadAll(); }, 15000);
    return () => { sequence.current++; window.clearInterval(timer); };
  }, [loadAll]);
  useEffect(() => { window.dispatchEvent(new CustomEvent('deenislam-overview-status', { detail: { status, updatedAt: report?.generatedAt } })); }, [status, report?.generatedAt]);
  const chooseSegment = (id: string) => {
    setActiveSegment(id);
    const segment = saved.find(s => s.id === id);
    if (segment) { setFilters(segment.filters); setRangeDays(segment.days); }
    else setFilters({ ...EMPTY_FILTERS, ...(id === 'web' ? { device: 'Mobile' } : id === 'desktop' ? { device: 'Desktop' } : id === 'bd' ? { country: 'BD' } : {}) });
  };
  const applyFilters = (value: Filters) => { setFilters(value); setActiveSegment('custom'); };
  const saveSegment = (name: string) => {
    if (!name.trim()) return false;
    const next = [...saved.filter(s => s.name !== name.trim()), { id: crypto.randomUUID(), name: name.trim().slice(0,60), filters, days: rangeDays }].slice(-20);
    try { localStorage.setItem(storageKey(), JSON.stringify(next)); setSaved(next); setActiveSegment(next[next.length - 1].id); setNotice('Segment saved in this browser.'); return true; }
    catch { setNotice('Browser storage is unavailable. Segment could not be saved.'); return false; }
  };
  const removeSegment = () => {
    const next = saved.filter(s => s.id !== activeSegment);
    try { localStorage.setItem(storageKey(), JSON.stringify(next)); setSaved(next); chooseSegment('all'); setNotice('Segment removed.'); }
    catch { setNotice('Unable to remove segment from browser storage.'); }
  };
  const changeDays = (value: 'today' | 3 | 7 | 30) => { setRangeDays(value); setActiveSegment('custom'); };
  return { rangeDays, setRangeDays: changeDays, filters, applyFilters, report, error, loading, loadAll, activeSegment, chooseSegment, saved, saveSegment, removeSegment, notice, setNotice, query };
}
