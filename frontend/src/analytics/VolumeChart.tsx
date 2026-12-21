import { useState } from "react";
import type { Stats } from "./types";
import { dailyApplications, weeklyTotals } from "./utils";

const formatDay = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
export function VolumeChart({ data }: { data: Stats }) {
  const [period, setPeriod] = useState(14);
  const days = dailyApplications(data);
  const { current, previous, change } = weeklyTotals(days);
  const visible = days.slice(-period);
  const peak = Math.max(1, ...visible.map((d) => d.n));
  return (
    <article className="overview-panel volume">
      <section>
        <div>
          <h2>Application volume</h2>
          <small>Daily submissions in UTC</small>
        </div>
        <select
          value={period}
          aria-label="Chart range"
          onChange={(e) => setPeriod(Number(e.target.value))}
        >
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
        </select>
      </section>
      <div className="volume-bars">
        {visible.map(({ iso, n }, i) => {
          const label = formatDay.format(new Date(iso));
          return (
            <div
              key={iso}
              title={label + " · " + n}
              aria-label={label + ", " + n + " applications"}
            >
              <b>{n}</b>
              <i
                style={{
                  height: n ? (100 * n) / peak + "px" : 2,
                  opacity: n ? 1 : 0.2,
                }}
              />
              <time dateTime={iso}>
                {period === 7 || i % 2 === 0 ? label : ""}
              </time>
            </div>
          );
        })}
      </div>
      <div className="week-compare">
        <span>
          Last 7 days <b>{current}</b>
        </span>
        <span>
          Previous 7 days <b>{previous}</b>
        </span>
        <strong>
          {change > 0 ? "+" : ""}
          {change} net change
        </strong>
      </div>
    </article>
  );
}
