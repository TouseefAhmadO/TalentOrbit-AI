import type { InterviewProps } from "./types";
import { MonthPicker } from "./MonthPicker";
import { InterviewDialog } from "./InterviewDialog";
import "./schedule.css";
import { LoadingRows } from "../shared/Skeleton";
import { CalendarDays, Check, Download, Plus } from "lucide-react";
import { MailStatus } from "../notifications/Inbox";
import { CalendarSettings } from "./CalendarSettings";
import { calendar, date, localDay, time } from "./calendar";
import { meetingStatuses } from "./constants";
import { useInterviews } from "./useInterviews";

export default function Interviews({ org, people, jobs }: InterviewProps) {
  const state = useInterviews(org);
  const { selected, setSelected, month, setMonth } = state;
  const {
    loading,
    draft,
    setDraft,
    events,
    error,
    setError,
    busy,
    filter,
    setFilter,
    group,
    save,
  } = state;
  const visible = group.filter(
    (m) => !selected || localDay(new Date(m.start)) === selected,
  );
  return (
    <main className="report schedule">
      <section className="page-title">
        <div>
          <h1>Interviews</h1>
          <small>
            Times shown in {Intl.DateTimeFormat().resolvedOptions().timeZone}
          </small>
        </div>
        <button
          className="primary"
          disabled={loading || !people.length}
          onClick={() => {
            setError("");
            setDraft(null);
          }}
        >
          <Plus />
          Schedule interview
        </button>
      </section>
      <div className="delivery">
        <CalendarSettings org={org} />
        <MailStatus />
      </div>
      {loading ? (
        <LoadingRows label="Loading interviews" />
      ) : (
        <div className="tabs">
          {meetingStatuses.map((f) => (
            <button
              key={f}
              className={filter === f ? "active" : ""}
              aria-pressed={filter === f}
              onClick={() => {
                setFilter(f);
                setSelected("");
              }}
            >
              {f} · {events.filter((m) => m.status === f).length}
            </button>
          ))}
        </div>
      )}
      <div className="agenda">
        <div>
          {!loading && (
            <MonthPicker
              month={month}
              setMonth={setMonth}
              events={group}
              selected={selected}
              onSelect={setSelected}
            />
          )}
        </div>
        <div>
          {!loading && (
            <section>
              <h2>{selected ? date(selected + "T12:00") : "All dates"}</h2>
              <small>
                {visible.length}{" "}
                {visible.length === 1 ? "interview" : "interviews"}
              </small>
            </section>
          )}
          {error && draft === undefined && <p role="alert">{error}</p>}
          {!loading && !error && !visible.length && (
            <div className="panel empty">
              <CalendarDays />
              <h3>
                {people.length
                  ? "No " + filter.toLowerCase() + " interviews"
                  : "Add a candidate to get started"}
              </h3>
            </div>
          )}
          {visible.map((m) => {
            const p = people.find((x) => x.id === m.candidate);
            const started = Date.parse(m.start) <= Date.now();
            return (
              <article
                className="panel meeting"
                data-status={m.status}
                key={m.id}
              >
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
                      disabled={busy}
                      onClick={() => {
                        setError("");
                        setDraft(m);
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
        </div>
      </div>
      {draft !== undefined && (
        <InterviewDialog
          state={state}
          people={people}
          jobs={jobs}
          org={org}
          selected={selected}
        />
      )}
    </main>
  );
}
