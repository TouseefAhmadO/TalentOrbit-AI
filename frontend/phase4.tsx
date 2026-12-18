import { CalendarSettings, MailStatus } from "./communications";
import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarDays,
  Plus,
  X,
  Download,
  Check,
  Users,
  BriefcaseBusiness,
  Clock,
} from "lucide-react";
import { api } from "./auth";
type Props = {
  org: number;
  people: { id: number; name: string; job: number; email: string }[];
  jobs: { id: number; title: string }[];
};
type Meeting = {
  id: number;
  title: string;
  candidate: number;
  start: string;
  end: string;
  minutes: number;
  status: string;
  location: string;
  interviewer: string;
};
const local = (d: Date) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
const date = (s: string) =>
  new Date(s).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const time = (s: string) =>
  new Date(s).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
function calendar(m: Meeting, name: string) {
  const stamp = (s: string) =>
    new Date(s).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const clean = (s: string) =>
    s.replace(/[\\;,]/g, "\\$&").replace(/[\r\n]+/g, " ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TalentOrbit AI//Interviews//EN",
    "BEGIN:VEVENT",
    "UID:hireflow-" + m.id + "@localhost",
    "DTSTAMP:" + stamp(new Date().toISOString()),
    "DTSTART:" + stamp(m.start),
    "DTEND:" + stamp(m.end),
    "SUMMARY:" + clean(m.title + " – " + name),
    "LOCATION:" + clean(m.location),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar" }),
  );
  link.download = "interview-" + m.id + ".ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export function Interviews({ org, people, jobs }: Props) {
  const [events, set] = useState<Meeting[]>([]),
    [draft, edit] = useState<Meeting | null | undefined>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [filter, tab] = useState("Scheduled");
  useEffect(() => {
    api("interviews", "GET", undefined, org)
      .then(set)
      .catch((e) => warn(e.message));
  }, [org]);
  async function save(body: object, patch: boolean) {
    wait(true);
    warn("");
    try {
      const item: Meeting = await api(
        "interviews",
        patch ? "PATCH" : "POST",
        body,
        org,
      );
      set((old) =>
        [...old.filter((m) => m.id !== item.id), item].sort(
          (a, b) => Date.parse(a.start) - Date.parse(b.start),
        ),
      );
      edit(undefined);
      tab(item.status);
      window.dispatchEvent(new Event("interview-change"));
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    save(
      {
        ...fields,
        id: draft?.id,
        start: new Date(String(fields.start)).toISOString(),
      },
      !!draft,
    );
  }
  const group = events.filter((m) => m.status === filter);
  return (
    <main className="phase">
      <section>
        <div>
          <h1>Interviews</h1>
          <small>
            Times shown in {Intl.DateTimeFormat().resolvedOptions().timeZone}
          </small>
        </div>
        <button
          className="primary"
          disabled={!people.length}
          onClick={() => {
            warn("");
            edit(null);
          }}
        >
          <Plus />
          Schedule interview
        </button>
      </section>
      <div className="delivery">
        <CalendarSettings org={org} />
        <MailStatus org={org} />
      </div>
      <div className="tabs">
        {["Scheduled", "Completed", "Cancelled"].map((f) => (
          <button
            key={f}
            className={filter === f ? "active" : ""}
            onClick={() => tab(f)}
          >
            {f} · {events.filter((m) => m.status === f).length}
          </button>
        ))}
      </div>
      {error && draft === undefined && <p role="alert">{error}</p>}
      {!group.length && (
        <div className="panel empty">
          <CalendarDays />
          <h3>
            {people.length
              ? "No " + filter.toLowerCase() + " interviews"
              : "Add a candidate to get started"}
          </h3>
        </div>
      )}
      {group.map((m) => {
        const p = people.find((x) => x.id === m.candidate);
        const started = Date.parse(m.start) <= Date.now();
        return (
          <article className="panel meeting" key={m.id}>
            <div>
              <b>{date(m.start)}</b>
              <small>
                {time(m.start)} – {time(m.end)}
              </small>
            </div>
            <div>
              <h3>
                {p?.name} · {m.title}
              </h3>
              <small>
                {jobs.find((j) => j.id === p?.job)?.title} · Interviewer:{" "}
                {m.interviewer}
              </small>
              {m.location &&
                (/^https:\/\//i.test(m.location) ? (
                  <a href={m.location} rel="noreferrer" target="_blank">
                    Meeting link
                  </a>
                ) : (
                  <small>{m.location}</small>
                ))}
            </div>
            {filter === "Scheduled" && (
              <div className="actions">
                <button
                  title="Download calendar event"
                  aria-label="Download calendar event"
                  onClick={() => calendar(m, p?.name || "Candidate")}
                >
                  <Download />
                </button>
                {started && (
                  <button
                    disabled={busy}
                    onClick={() =>
                      save({ id: m.id, status: "Completed" }, true)
                    }
                  >
                    <Check />
                    Complete
                  </button>
                )}
                <button
                  onClick={() => {
                    warn("");
                    edit(m);
                  }}
                >
                  Reschedule
                </button>
                <button
                  disabled={busy}
                  onClick={() =>
                    confirm("Cancel this interview?") &&
                    save({ id: m.id, status: "Cancelled" }, true)
                  }
                >
                  Cancel
                </button>
              </div>
            )}
          </article>
        );
      })}
      {draft !== undefined && (
        <div className="overlay">
          <form role="dialog" onSubmit={submit}>
            <section>
              <h2>{draft ? "Reschedule" : "Schedule interview"}</h2>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  edit(undefined);
                  warn("");
                }}
              >
                <X />
              </button>
            </section>
            <label>
              Candidate
              <select
                name="candidate"
                required
                defaultValue={draft?.candidate || ""}
                disabled={!!draft}
              >
                <option value="">Choose a candidate</option>
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {jobs.find((j) => j.id === p.job)?.title} ·{" "}
                    {p.email}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Interview title
              <input
                name="title"
                required
                maxLength={100}
                defaultValue={draft?.title || "Technical interview"}
              />
            </label>
            <label>
              Start · {Intl.DateTimeFormat().resolvedOptions().timeZone}
              <input
                type="datetime-local"
                required
                name="start"
                min={local(new Date())}
                defaultValue={draft ? local(new Date(draft.start)) : ""}
              />
            </label>
            <label>
              Duration in minutes
              <input
                type="number"
                min="10"
                max="240"
                name="minutes"
                required
                defaultValue={draft?.minutes || 45}
              />
            </label>
            <label>
              Room or meeting URL
              <input
                name="location"
                maxLength={300}
                defaultValue={draft?.location}
              />
            </label>
            <p>
              Interviewer: {draft?.interviewer || "You"}. Calendar downloads are
              available after saving.
            </p>
            <MailStatus org={org} />
            {error && <p role="alert">{error}</p>}
            <footer>
              <button disabled={busy} className="primary">
                Save interview
              </button>
            </footer>
          </form>
        </div>
      )}
    </main>
  );
}
type Stats = {
  total: number;
  upcoming: number;
  completed: number;
  stages: Record<string, number>;
  positions: { name: string; count: number }[];
  recent: { applied: string; count: number }[];
  today: string;
};
export function Analytics({ org, jobs }: Props) {
  const [job, choose] = useState(""),
    [data, set] = useState<Stats>(),
    [error, warn] = useState("");
  useEffect(() => {
    let alive = true;
    set(undefined);
    warn("");
    api("analytics" + (job ? "?job=" + job : ""), "GET", undefined, org)
      .then((d) => {
        if (alive) set(d);
      })
      .catch((e) => {
        if (alive) warn(e.message);
      });
    return () => {
      alive = false;
    };
  }, [job, org]);
  function bar(name: string, n: number) {
    return (
      <div className="bar" key={name}>
        <span>{name}</span>
        <div>
          <i
            style={{ width: (100 * n) / Math.max(1, data?.total || 1) + "%" }}
          />
        </div>
        <b>{n}</b>
      </div>
    );
  }
  const days = data
    ? Array.from({ length: 14 }, (_, i) => {
        const iso = new Date(Date.parse(data.today) + (i - 13) * 86400000)
          .toISOString()
          .slice(0, 10);
        return {
          iso,
          n: data.recent.find((r) => r.applied === iso)?.count || 0,
        };
      })
    : [];
  return (
    <main className="phase">
      <section>
        <div>
          <h1>Hiring analytics</h1>
          <small>Current totals for applications you can access</small>
        </div>
        <select
          aria-label="Position"
          value={job}
          onChange={(e) => choose(e.target.value)}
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
      {data && (
        <>
          <div className="metrics">
            {[Users, Clock, CalendarDays, BriefcaseBusiness].map((Icon, i) => (
              <div className="panel" key={i}>
                <Icon />
                <small>
                  {
                    [
                      "Applications",
                      "Upcoming interviews",
                      "Completed interviews",
                      "Hired",
                    ][i]
                  }
                </small>
                <h2>
                  {
                    [
                      data.total,
                      data.upcoming,
                      data.completed,
                      data.stages.Hired || 0,
                    ][i]
                  }
                </h2>
              </div>
            ))}
          </div>
          <div className="panel">
            <h3>New applications · 14 days</h3>
            <small>Daily counts in UTC</small>
            <div className="trend">
              {days.map((d) => (
                <div title={d.iso} key={d.iso}>
                  <b>{d.n}</b>
                  <i
                    style={{
                      height: Math.max(
                        2,
                        (92 * d.n) / Math.max(1, ...days.map((x) => x.n)),
                      ),
                    }}
                  />
                  <small>{d.iso.slice(8)}</small>
                </div>
              ))}
            </div>
          </div>
          <div className="charts">
            <div className="panel">
              <h3>Current stage</h3>
              {[
                "Applied",
                "Screening",
                "Interview",
                "Offer",
                "Hired",
                "Rejected",
              ].map((s) => bar(s, data.stages[s] || 0))}
            </div>
            <div className="panel">
              <h3>Applications by position</h3>
              {data.positions.map((j) => bar(j.name, j.count))}
            </div>
          </div>
        </>
      )}
    </main>
  );
}
