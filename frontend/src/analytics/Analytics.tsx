import {
  BriefcaseBusiness,
  CalendarCheck,
  CalendarClock,
  Users,
} from "lucide-react";
import { colors, stages } from "../candidates/constants";
import { AnalyticsSkeleton } from "../shared/Skeleton";
import type { Props } from "./types";
import { useAnalytics } from "./useAnalytics";
import { share } from "./utils";
import { VolumeChart } from "./VolumeChart";
import "./analytics.css";

type DistributionProps = {
  title: string;
  total: number;
  items: { name: string; count: number; color?: string }[];
};
function Distribution({ title, total, items }: DistributionProps) {
  return (
    <article className="overview-panel">
      <h2>{title}</h2>
      {!items.length && <p>No positions yet</p>}
      {items.map(({ name, count, color }, i) => (
        <div className="report-line" key={name + i}>
          <div>
            {name}
            <span>
              <b>{count}</b> · {share(count, total)}%
            </span>
          </div>
          <div>
            <i
              style={{ background: color, width: share(count, total) + "%" }}
            />
          </div>
        </div>
      ))}
    </article>
  );
}
export default function Analytics({ org, jobs }: Props) {
  const { job, setJob, data, error } = useAnalytics(org);
  const cards = data
    ? [
        { icon: Users, label: "Applications", value: data.total },
        {
          icon: CalendarClock,
          label: "Upcoming interviews",
          value: data.upcoming,
        },
        {
          icon: CalendarCheck,
          label: "Completed interviews",
          value: data.completed,
        },
        {
          icon: BriefcaseBusiness,
          label: "Hired",
          value: data.stages.Hired ?? 0,
        },
      ]
    : [];
  return (
    <main className="overview analytics">
      <section className="page-title">
        <div>
          <h1>Hiring analytics</h1>
          <small>Application volume, interviews and hiring outcomes</small>
        </div>
        <select
          aria-label="Position"
          value={job}
          onChange={(e) => setJob(e.target.value)}
        >
          <option value="">All positions</option>
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title}
            </option>
          ))}
        </select>
      </section>
      {error && <p role="alert">{error}</p>}
      {!data && !error && <AnalyticsSkeleton />}
      {data && (
        <>
          <div className="overview-stats">
            {cards.map(({ icon: Icon, label, value }) => (
              <article key={label}>
                <Icon />
                <span>{label}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
          <div className="analytics-grid">
            <VolumeChart data={data} />
            <Distribution
              title="Current stage"
              total={data.total}
              items={stages.map((name, i) => ({
                name,
                count: data.stages[name] ?? 0,
                color: colors[i],
              }))}
            />
            <Distribution
              title="Applications by position"
              total={data.total}
              items={[...data.positions].sort((a, b) => b.count - a.count)}
            />
          </div>
        </>
      )}
    </main>
  );
}
