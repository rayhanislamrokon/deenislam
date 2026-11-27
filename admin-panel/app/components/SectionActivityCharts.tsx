export type ActivityDay = {
  date: string;
  views: number;
  readers: number;
  staySeconds: number;
  completions: number;
};

type Metric = "views" | "readers" | "staySeconds";
const metricNames = { views: "Views", readers: "Readers", staySeconds: "Reading time" };

export default function SectionActivityCharts({ sections, daily, days, endDate, metric, format }: {
  sections: { key: string; label: string }[];
  daily: Record<string, ActivityDay[]>;
  days: number;
  endDate: string;
  metric: Metric;
  format: (value: number) => string;
}) {
  if (!sections.length) return null;
  const lastDate = endDate;
  const lastDay = Date.parse(lastDate + "T00:00:00Z");
  if (!Number.isFinite(lastDay)) {
    return <p className="ceEmpty" role="status">Waiting for the activity date range…</p>;
  }
  const dates = Array.from({ length: days }, (_, index) =>
    new Date(lastDay - (days - 1 - index) * 86400000).toISOString().slice(0, 10),
  );
  const plotStart = 12;
  const plotEnd = 98;
  const step = (plotEnd - plotStart) / dates.length;

  return <section className="ceSectionActivity" aria-label="Activity by assigned section">
    <h3>Activity by section</h3>
    <div className="ceSectionCharts">
      {sections.map(({ key, label }) => {
        const sectionData = daily[key];
        const recorded = new Map(sectionData?.map(day => [day.date, day[metric]]));
        const values = dates.map(date => recorded.get(date) ?? 0);
        const maximum = Math.max(1, ...values);
        return <section className="cePanel" key={key}>
          <header><h3>{label}</h3><small>{metricNames[metric]} · {days}D</small></header>
          {!sectionData ? <p className="ceEmpty">Activity graph is unavailable.</p>
            : !values.some(Boolean) ? <p className="ceEmpty">No {metricNames[metric].toLowerCase()} recorded in this period.</p>
            : <svg className="ceSectionChart" role="img" aria-label={label + " daily " + metricNames[metric].toLowerCase()}>
              {[0, 1].map(ratio => <g key={ratio}>
                <line x1={plotStart + "%"} x2={plotEnd + "%"} y1={(87 - ratio * 77) + "%"} y2={(87 - ratio * 77) + "%"} stroke="#dce9e2" />
                <text x={plotStart + "%"} dx="-8" y={(87 - ratio * 77) + "%"} dy="4" textAnchor="end">{format(maximum * ratio)}</text>
              </g>)}
              {values.map((value, index) => {
                const height = value / maximum * 77;
                return <rect key={dates[index]} x={(plotStart + index * step + step * 0.1) + "%"} y={(87 - height) + "%"} width={(step * 0.8) + "%"} height={height + "%"} rx="2" fill="#087b57">
                  <title>{dates[index] + " - " + format(value)}</title>
                </rect>;
              })}
              <text x={plotStart + "%"} y="96%">{dates[0]}</text>
              <text x={plotEnd + "%"} y="96%" textAnchor="end">{lastDate}</text>
            </svg>}
        </section>;
      })}
    </div>
  </section>;
}
