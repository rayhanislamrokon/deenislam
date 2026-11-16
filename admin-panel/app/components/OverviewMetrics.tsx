import type { Overview } from './useExecutiveOverview';

export default function OverviewMetrics({ overview, days }: { overview?: Overview; days: number }) {
  const count = (value?: number) => value == null ? '—' : value.toLocaleString('en');
  const time = (value: number | null | undefined) => {
    if (value == null) return '—';
    const seconds = Math.round(value);
    const hours = Math.floor(seconds / 3600), minutes = Math.floor(seconds % 3600 / 60);
    return [hours ? `${hours}h` : '', minutes ? `${minutes}m` : '', `${seconds % 60}s`].filter(Boolean).join(' ');
  };
  const metrics = [
    ['Website sessions', count(overview?.sessions), 'Tracked visits in the selected period.'],
    ['Pageviews', count(overview?.pageviews), 'Pages opened across those sessions.'],
    [overview?.legacyIdentity ? 'Visitor / session identifiers' : 'Unique visitors', count(overview?.uniqueUsers), overview?.legacyIdentity ? 'Older events have session IDs only; this is not a count of unique people.' : 'Distinct anonymous browser identifiers.'],
    ['Pages per session', overview ? overview.pagesPerSession.toFixed(2) : '—', 'Total pageviews divided by website sessions.'],
    ['Average scroll depth', overview?.scrollDepth == null ? '—' : `${overview.scrollDepth.toFixed(1)}%`, 'Average maximum scroll across measured pages.'],
    ['Average active time', time(overview?.activeTime), 'Visible, recently active time per measured session.'],
  ];
  return <div className="overviewMetricsDetails">
    <p className="overviewMetricsPeriod">{days === 1 ? 'Today' : `Last ${days} days`} · Current overview filters</p>
    <dl className="overviewMetricsGrid">{metrics.map(([label,value,description]) => <div className="overviewMetricDetail" key={label}>
      <dt>{label}</dt><dd>{value}</dd><p>{description}</p>
    </div>)}</dl>
    <section className="overviewMeasurementNote" aria-label="Measurement coverage">
      <strong>{count(overview?.measuredPages)} measured pages</strong>
      <p>{overview?.measuredPages ? 'Scroll and active-time figures use the pages that sent engagement measurements.' : 'Scroll depth and active time were not recorded for these visits. They will appear after new activity reaches the updated website collector. Older visits cannot be measured retroactively.'}</p>
    </section>
    <p className="overviewDurationNote">Observed average session duration: <b>{time(overview?.duration)}</b>. This includes gaps between recorded events and is different from active time.</p>
  </div>;
}
