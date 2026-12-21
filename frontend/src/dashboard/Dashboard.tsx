import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  Plus,
  UserCheck,
  Users,
  MessagesSquare,
} from "lucide-react";
import type { useRecruiting } from "../app/useRecruiting";
import { stages, colors } from "../candidates/constants";
import { Avatar, StageBadge } from "../candidates/ProfileParts";
import { useInterviews } from "../interviews/useInterviews";
import { Skeleton } from "../shared/Skeleton";
import type { Member } from "../shared/types";
import { Activity } from "./Activity";
import { upcoming } from "./metrics";
import "./dashboard.css";

type Props = {
  state: ReturnType<typeof useRecruiting>;
  org: number;
  user: Member;
  warning: React.ReactNode;
};
export function Dashboard({ state, org, user, warning }: Props) {
  const { people, jobs, go, add, setJobDialogOpen, roles, list, open } = state;
  const { events, loading, error } = useInterviews(org);
  const schedule = upcoming(events);
  let offset = 0;
  const breakdown = stages.map((stage, index) => {
    const count = people.filter((p) => p.stage === stage).length;
    const start = offset;
    offset += (100 * count) / (people.length || 1);
    return {
      stage,
      count,
      color: colors[index],
      segment: colors[index] + " " + start + "% " + offset + "%",
    };
  });
  const cards = [
    {
      label: "Applications",
      value: people.length,
      icon: Users,
      action: () => go("Candidates"),
    },
    {
      label: "Open positions",
      value: jobs.length,
      icon: BriefcaseBusiness,
      action: () => go("Jobs"),
    },
    {
      label: "Interview stage",
      value: people.filter((p) => p.stage === "Interview").length,
      icon: MessagesSquare,
      action: () => go("Pipeline", 0, "Interview"),
    },
    {
      label: "Hired",
      value: people.filter((p) => p.stage === "Hired").length,
      icon: UserCheck,
      action: () => go("Candidates", 0, "Hired"),
    },
  ];
  return (
    <main className="overview">
      <section className="page-title">
        <div>
          <h1>Welcome back, {user.name.trim().split(/\s+/)[0]}</h1>
          <small>
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </small>
        </div>
        {jobs.length || user.role === "Admin" ? (
          <button
            className="primary"
            onClick={() => (jobs.length ? add() : setJobDialogOpen(true))}
          >
            <Plus />
            {jobs.length ? "Add candidate" : "New job"}
          </button>
        ) : null}
      </section>
      {warning}
      <div className="overview-stats">
        {cards.map(({ label, icon: Icon, value, action }) => (
          <button key={label} onClick={action}>
            <Icon />
            <ArrowUpRight />
            {label}
            <strong>{value}</strong>
          </button>
        ))}
      </div>
      <div className="overview-grid">
        <Activity people={people} />
        <article className="overview-panel">
          <section>
            <h2>Pipeline overview</h2>
            <button aria-label="View pipeline" onClick={() => go("Pipeline")}>
              <ArrowUpRight />
            </button>
          </section>
          <div className="distribution">
            <div
              className="ring"
              aria-hidden="true"
              style={{
                background: people.length
                  ? "conic-gradient(" +
                    breakdown.map((item) => item.segment).join(",") +
                    ")"
                  : undefined,
              }}
            >
              <div>
                {people.length}
                <small>Total</small>
              </div>
            </div>
            <div>
              {breakdown.map(({ stage, count, color }) => (
                <button key={stage} onClick={() => go("Candidates", 0, stage)}>
                  <i style={{ background: color }} />
                  {stage}
                  <b>{count}</b>
                </button>
              ))}
            </div>
          </div>
        </article>
        <article className="overview-panel">
          <section>
            <h2>Recent applications</h2>
            <button onClick={() => go("Candidates")}>
              View all <ChevronRight />
            </button>
          </section>
          {!list.length && (
            <p className="empty">New applications will appear here.</p>
          )}
          {list.slice(0, 5).map((p) => (
            <button className="overview-row" key={p.id} onClick={() => open(p)}>
              <Avatar person={p} />
              <span>
                {p.name}
                <small>{roles.get(p.job)}</small>
              </span>
              <StageBadge stage={p.stage} />
            </button>
          ))}
        </article>
        <article className="overview-panel">
          <section>
            <h2>Upcoming interviews</h2>
            <button onClick={() => go("Interviews")}>
              View all <ChevronRight />
            </button>
          </section>
          {loading ? (
            <Skeleton height={86} />
          ) : error ? (
            <p role="alert">{error}</p>
          ) : !schedule.length ? (
            <div className="schedule-empty">
              <CalendarDays />
              No upcoming interviews
              <button onClick={() => go("Interviews")}>
                Open schedule <ChevronRight />
              </button>
            </div>
          ) : (
            schedule.map((event) => (
              <button
                className="overview-row"
                key={event.id}
                onClick={() => go("Interviews")}
              >
                <CalendarDays />
                <span>
                  {people.find((p) => p.id === event.candidate)?.name ||
                    event.title}
                  <small>{event.title}</small>
                </span>
                <time dateTime={event.start}>
                  {new Date(event.start).toLocaleString("en-US", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </time>
              </button>
            ))
          )}
        </article>
      </div>
    </main>
  );
}
