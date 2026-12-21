import { useState } from "react";
import type { Profile } from "../shared/types";
import { dailyApplications } from "./metrics";

export function Activity({ people }: { people: Profile[] }) {
  const [days, setDays] = useState(7);
  const series = dailyApplications(people, days);
  const peak = Math.max(2, ...series.map((item) => item.count));
  const total = series.reduce((sum, item) => sum + item.count, 0);
  const points = series
    .map(({ count }, index) =>
      [(100 * index) / (days - 1), 100 - (95 * count) / peak].join(","),
    )
    .join(" ");
  return (
    <article className="overview-panel">
      <section>
        <h2>Application activity</h2>
        <select
          aria-label="Activity period"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
        >
          {[7, 14, 30].map((n) => (
            <option key={n} value={n}>
              Last {n} days
            </option>
          ))}
        </select>
      </section>
      <p>
        <strong>{total}</strong> {total === 1 ? "application" : "applications"}
      </p>
      <div className="activity-plot" data-days={days}>
        {[0, Math.floor(peak / 2), peak].map((n) => (
          <span
            key={n}
            className="y-tick"
            style={{ bottom: (95 * n) / peak + "%" }}
          >
            {n}
          </span>
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="activity-fill" x2="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".32" />
              <stop offset="1" stopColor="currentColor" stopOpacity=".02" />
            </linearGradient>
          </defs>
          <polygon
            points={"0,100 " + points + " 100,100"}
            fill="url(#activity-fill)"
          />
          <polyline
            points={points}
            vectorEffect="non-scaling-stroke"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
        {series.map(({ date, count }, i) => {
          const label = date.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          });
          return (
            <span
              key={date.getTime()}
              className="data-point"
              tabIndex={0}
              aria-label={label + ", " + count + " applications"}
              style={{
                left: (100 * i) / (days - 1) + "%",
                bottom: (95 * count) / peak + "%",
              }}
            >
              <b>
                {label} · {count}
              </b>
            </span>
          );
        })}
      </div>
      <div className="axis">
        {series.map(({ date }, i) =>
          i === days - 1 ||
          (i % (days === 7 ? 1 : days === 14 ? 3 : 6) === 0 && days - i > 2) ? (
            <span style={{ left: (100 * i) / (days - 1) + "%" }} key={i}>
              {days === 7
                ? date.toLocaleDateString("en-US", { weekday: "short" })
                : date.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
            </span>
          ) : null,
        )}
      </div>
    </article>
  );
}
