import type { Overview } from './useExecutiveOverview';

export const INSIGHT_LABELS: Record<string,string> = {
  rageClicks: 'Rage clicks', deadClicks: 'Dead clicks', excessiveScrolling: 'Excessive scrolling', quickBacks: 'Quick backs',
};
const descriptions: Record<string,string> = {
  rageClicks: 'Three clicks on the same target, with less than 800ms between consecutive clicks.',
  deadClicks: 'An eligible button or link click followed by 1.5 seconds with no detected UI change, navigation, scrolling or focus change. New-tab links, downloads, disabled controls and form inputs are excluded.',
  excessiveScrolling: 'At least five scroll direction changes and two viewport lengths of travel within eight seconds. One episode is counted per eight-second window.',
  quickBacks: 'Returning to the immediately previous page within ten seconds of opening the current page.',
};

export default function OverviewInsightDetails({ overview, metric, select }: { overview?: Overview; metric?: string; select: (key: string) => void }) {
  if(!metric) return <><p className="overviewInsightIntro">Explore interaction patterns from measured website sessions.</p><div className="overviewInsightMenu">{Object.entries(INSIGHT_LABELS).map(([key,label]) => <button type="button" key={key} onClick={() => select(key)}><strong>{label}</strong><span>{overview?.insights[key] ? `${overview.insights[key]!.count} affected sessions` : 'Awaiting measurements'}<i aria-hidden="true"> →</i></span></button>)}</div></>;
  const data = overview?.insights[metric];
  return <div className="overviewInsightDetails">
    <p className="overviewInsightIntro">{descriptions[metric]}</p>
    <dl className="overviewMetricsGrid overviewInsightMetrics">
      <div className="overviewMetricDetail"><dt>Affected sessions</dt><dd>{data?.count ?? '—'}</dd></div>
      <div className="overviewMetricDetail"><dt>Measured session rate</dt><dd>{data ? `${(100*data.count/Math.max(1,data.measuredSessions)).toFixed(1)}%` : '—'}</dd></div>
      <div className="overviewMetricDetail"><dt>Occurrences</dt><dd>{data?.occurrences ?? '—'}</dd></div>
    </dl>
    <p className="overviewInsightCoverage">{data ? `${data.measuredSessions} sessions sent this measurement. Older unsupported sessions are excluded from the percentage.` : 'No supported measurements in this period. Refresh the website after the updated collector is available; new measurements will appear automatically. Older visits cannot be measured retroactively.'}</p>
    <h3 className="overviewInsightPagesTitle">Affected pages</h3>
    {data?.pages?.length ? <div className="overviewTableWrap"><table><thead><tr><th>Page</th><th>Sessions</th><th>Occurrences</th></tr></thead><tbody>{data.pages.map(row => <tr key={row.path}><td>{row.path}</td><td>{row.sessions}</td><td>{row.occurrences}</td></tr>)}</tbody></table></div> : <p className="overviewInsightEmpty">{data ? 'No matching interactions detected in measured sessions.' : 'No page measurements available yet.'}</p>}
    <section className="overviewMeasurementNote"><strong>Interaction heuristics</strong><p>These patterns can also reflect normal behaviour. They are not Microsoft Clarity metrics, confirmed errors or session recordings. No form values or clicked text are collected.</p></section>
  </div>;
}
