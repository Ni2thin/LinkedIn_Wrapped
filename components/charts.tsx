import { useState } from "react";
import type { Report } from "../lib/archive";
import { dayMs, months, number, weekdays, type StoryDetails } from "../lib/slides";

export function RhythmChart({ report, detail }: { report: Report; detail: StoryDetails }) {
  const max = Math.max(1, ...report.heat.flat());
  const high = detail.peakWeekdayCount;

  if (!detail.timedTotal) return (
    <figure className="chart-block">
      <figcaption className="micro">Recorded activity by weekday</figcaption>
      <div className="weekday-bars">
        {report.weekday.map((count, i) => (
          <div key={weekdays[i]} className="weekday-entry">
            <span>{weekdays[i]}</span><span className="chart-line"><i style={{ width: `${count / high * 100}%` }} data-peak={count === high}/></span><span>{number.format(count)}</span>
          </div>
        ))}
      </div>
    </figure>
  );

  return (
    <figure className="chart-block">
      <figcaption className="micro">Recorded activity by hour · UTC</figcaption>
      <svg viewBox="0 0 530 183" role="img" aria-label={`Hourly activity heatmap, with its peak at ${detail.peakHour} UTC`}>
        <g className="svg-monolabel" fill="currentColor">
          {weekdays.map((day, i) => <text key={day} x="0" y={18 + i * 21}>{day}</text>)}
          {[0, 6, 12, 18, 23].map((h) => <text key={h} x={36 + h * 20} y="171" textAnchor={h === 0 ? "start" : "middle"}>{String(h).padStart(2, "0")}</text>)}
        </g>
        {report.heat.flatMap((row, weekday) => row.map((value, hour) => (
          <rect key={weekday * 24 + hour} x={36 + hour * 20} y={5 + weekday * 21} width="16" height="16" rx="3"
            fill={hour === detail.busiestHour ? "var(--accent)" : "currentColor"} opacity={value ? .25 + .75 * value / max : .12}>
            <title>{weekdays[weekday]} {String(hour).padStart(2, "0")}:00 · {value} activities</title>
          </rect>
        )))}
      </svg>
    </figure>
  );
}

export function YearGrid({ report }: { report: Report }) {
  const max = Math.max(1, ...Object.values(report.dayCounts));
  return (
    <figure className="year-grid" aria-label={`Calendar with activity on ${report.days} days. The longest streak lasted ${report.longest} days.`}>
      {months.map((month, index) => {
        const offset = new Date(Date.UTC(report.year, index, 1)).getUTCDay();
        const days = new Date(Date.UTC(report.year, index + 1, 0)).getUTCDate();
        return (
          <div key={month} aria-hidden="true">
            <p className="micro">{month}</p>
            <div className="month-grid">
              {Array.from({ length: offset }, (_, i) => <i key={`blank-${i}`} className="blank"/> )}
              {Array.from({ length: days }, (_, i) => {
                const date = Date.UTC(report.year, index, i + 1);
                const count = report.dayCounts[date] ?? 0;
                const inStreak = date >= report.streakStart && date <= report.streakEnd;
                return <i key={date} data-streak={inStreak} style={{ opacity: count ? .35 + .65 * count / max : .115 }}
                  title={`${month} ${i + 1} · ${count} activities${inStreak ? " · longest streak" : ""}`}/>;
              })}
            </div>
          </div>
        );
      })}
    </figure>
  );
}

export function NetworkPlot({ ranking, hideNames }: { ranking: Report["companyRank"]; hideNames: boolean }) {
  const [selected, setSelected] = useState(0);
  const list = ranking.slice(0, 7);
  if (!list.length) return null;
  const active = list[selected] ?? list[0];
  return (
    <figure className="network-figure">
      <svg viewBox="0 0 540 380" aria-hidden="true">
        <g stroke="currentColor" fill="none" opacity=".24" transform="rotate(-18 270 190)">
          {[46, 79, 117, 153, 190, 225].map((radius) => <ellipse key={radius} cx="270" cy="190" rx={radius} ry={radius * .57}/>)}
        </g>
        <circle cx="270" cy="190" r="16" fill="var(--accent)"/>
      </svg>
      {list.map(([company, count], i) => {
        const angle = (i * 137.5 + 38) * Math.PI / 180;
        const x = 50 + (20 + i * 3.5) * Math.cos(angle);
        const y = 50 + (18 + i * 2.6) * Math.sin(angle);
        return <button type="button" key={company} className="network-pin" style={{ left: `${x}%`, top: `${y}%`, width: 22 + 43 * Math.sqrt(count / list[0][1]) }}
          aria-label={hideNames ? `Company ${i + 1}` : company} aria-pressed={selected === i} onClick={() => setSelected(i)}/>;
      })}
      <figcaption aria-live="polite"><strong>{hideNames ? `Company ${selected + 1}` : active[0]}</strong><span>{number.format(active[1])} new {active[1] === 1 ? "connection" : "connections"}</span></figcaption>
    </figure>
  );
}
