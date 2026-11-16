"use client";
import { useEffect, useState } from 'react';
export default function OverviewSyncStatus() {
  const [status, setStatus] = useState('Waiting for telemetry');
  useEffect(() => {
    const update = (event: Event) => {
      const detail = (event as CustomEvent<{ status: string; updatedAt?: string }>).detail;
      setStatus(detail.status === 'Synced' ? 'Telemetry synced' : detail.status === 'Unavailable' ? 'Telemetry unavailable' : 'Refreshing telemetry');
    };
    window.addEventListener('deenislam-overview-status', update);
    return () => window.removeEventListener('deenislam-overview-status', update);
  }, []);
  return <span aria-live="polite">{status}</span>;
}
