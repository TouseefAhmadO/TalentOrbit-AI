import { InboxButton } from "./communications";
import { Interviews, Analytics } from "./phase4";
import { ChartColumn } from "lucide-react";
import { Workspace, Invitations } from "./workspace";
import { Account, api as request, logout, type Member } from "./auth";
import { useState, useEffect, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Users,
  BriefcaseBusiness,
  Columns3,
  Search,
  Plus,
  CalendarDays,
  ChevronRight,
  ChevronDown,
  X,
  MapPin,
  ArrowUpDown,
  Check,
  FileText,
  SlidersHorizontal,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
type Job = { id: number; title: string; location: string };
type Profile = {
  id: number;
  name: string;
  job: number;
  stage: string;
  email: string;
  skills: string;
  notes: string;
  summary: string;
  applied: string;
};
const stages = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
];
const colors = [
  "#6086ec",
  "#9861de",
  "#e79a2c",
  "#ed749c",
  "#24af88",
  "#9a9ca8",
];
const blank: Profile = {
  id: 0,
  name: "",
  job: 0,
  stage: "Applied",
  email: "",
  skills: "",
  notes: "",
  summary: "",
  applied: "",
};
function App({
  user,
  org,
  switcher,
}: {
  user: Member;
  org: { id: number; name: string; role: Member["role"] };
  switcher: React.ReactNode;
}) {
  function api(path: string, method = "GET", body?: unknown) {
    return request(path, method, body, org.id);
  }

  const [calendarResult, clearCalendar] = useState(
    new URLSearchParams(location.search).get("calendar"),
  );
  const admin = user.role === "Admin";
  const [pdf, setPdf] = useState<File>(),
    [summarizing, setSummarizing] = useState(false);
  const [team, setTeam] = useState<Member[] | null>(null);
  const [jobs, J] = useState<Job[]>([]),
    [people, P] = useState<Profile[]>([]),
    [page, V] = useState("Pipeline"),
    [job, F] = useState(0),
    [q, Q] = useState(""),
    [sort, S] = useState("Newest"),
    [stage, T] = useState(""),
    [draft, D] = useState<Profile | null>(null),
    [opening, O] = useState(false),
    [error, E] = useState(""),
    [busy, B] = useState(false),
    [mode, M] = useState("");
  useEffect(() => {
    Promise.all([api("jobs"), api("candidates")])
      .then(([jobs, people]) => {
        J(jobs);
        P(people);
      })
      .catch((e) => E(e.message));
  }, []);
  const role = (id: number) => jobs.find((j) => j.id === id)?.title;
  const showJobs = page === "Jobs",
    board = page === "Pipeline";
  const list = people
    .filter(
      (p) =>
        (!board || stage || p.stage !== "Rejected") &&
        (!job || p.job === job) &&
        (!stage || p.stage === stage) &&
        [p.name, p.skills, p.email, role(p.job)]
          .join(" ")
          .toLowerCase()
          .includes(q.trim().toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Name"
        ? a.name.localeCompare(b.name)
        : (sort === "Newest" ? 1 : -1) *
          (b.applied.localeCompare(a.applied) || b.id - a.id),
    );
  function go(v: string, id = 0) {
    V(v);
    F(id);
    Q("");
    T("");
    E("");
  }
  function open(p: Profile) {
    D(p);
    E("");
    M("");
    setPdf(undefined);
  }
  function close() {
    if (!busy) {
      D(null);
      O(false);
      E("");
    }
  }
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.key === "Escape" && !busy) {
        D(null);
        O(false);
      }
    }
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [busy]);
  async function run(fn: () => Promise<void>) {
    B(true);
    E("");
    try {
      await fn();
    } catch (e) {
      E((e as Error).message);
    } finally {
      B(false);
    }
  }
  function update(p: Profile) {
    P((old) => [p, ...old.filter((x) => x.id !== p.id)]);
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      if (opening) {
        const j = await api("jobs", "POST", data);
        J((old) => [...old, j]);
        O(false);
      } else if (draft) {
        const p = await api(
          draft.id ? "candidates/" + draft.id : "candidates",
          draft.id ? "PATCH" : "POST",
          data,
        );
        update(p);
        D(null);
        if (!draft.id) {
          F(0);
          T("");
          Q("");
          S("Newest");
        }
      }
    });
  }
  const add = (s = "Applied") =>
    open({ ...blank, stage: s, job: job || jobs[0]?.id });
  function card(p: Profile) {
    return (
      <button
        key={p.id}
        className="card"
        draggable={board}
        onDragStart={(e) => e.dataTransfer.setData("text/plain", String(p.id))}
        onClick={() => open(p)}
      >
        <div className="row">
          <b className={"avatar c" + (p.id % 6)}>
            {p.name
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)}
          </b>
          <div className="title">
            {p.name}
            <small>{role(p.job)}</small>
          </div>
          <ChevronRight className="right" size={16} />
        </div>
        <div className="tags">
          {p.skills
            .split(",")
            .filter((x) => x.trim())
            .slice(0, 3)
            .map((x, i) => (
              <span key={i}>{x.trim()}</span>
            ))}
        </div>
        <small className="date">
          <CalendarDays />
          {new Date(p.applied + "T00:00").toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
          {!board && (
            <strong style={{ color: colors[stages.indexOf(p.stage)] }}>
              {p.stage}
            </strong>
          )}
          {p.summary && <FileText className="right" />}
        </small>
      </button>
    );
  }
  const warning = error && <p role="alert">{error}</p>;
  return (
    <>
      <header>
        <div className="brand">
          <i>
            <Layers />
          </i>
          TalentOrbit <em>AI</em>
        </div>
        <nav>
          {[Columns3, Users, BriefcaseBusiness, CalendarDays, ChartColumn].map(
            (Icon, i) => {
              const v = [
                "Pipeline",
                "Candidates",
                "Jobs",
                "Interviews",
                "Analytics",
              ][i];
              return (
                <button
                  key={v}
                  className={page === v ? "active" : ""}
                  onClick={() => (setTeam(null), go(v))}
                >
                  <Icon />
                  {v}
                </button>
              );
            },
          )}
        </nav>
        <div className="user">
          <InboxButton org={org.id} />
          <b className="avatar c1" title={user.name + " · " + user.role}>
            {user.name.slice(0, 1).toUpperCase()}
          </b>
          <div>
            {user.name}
            <small>{user.role}</small>
          </div>
          {admin && (
            <button onClick={() => run(async () => setTeam(await api("team")))}>
              Team
            </button>
          )}
          <button disabled={busy} onClick={() => run(logout)}>
            Sign out
          </button>
        </div>
      </header>
      {switcher}
      {calendarResult && (
        <section className="calendar-status" role="status">
          {calendarResult === "connected"
            ? "Google Calendar connected. Check sync status under Interviews."
            : "Google Calendar could not connect. Check the account and retry."}
          <button
            aria-label="Dismiss"
            onClick={() => {
              clearCalendar(null);
              history.replaceState(null, "", location.pathname);
            }}
          >
            <X />
          </button>
        </section>
      )}
      {!team && page === "Interviews" ? (
        <Interviews org={org.id} jobs={jobs} people={people} />
      ) : !team && page === "Analytics" ? (
        <Analytics org={org.id} jobs={jobs} people={people} />
      ) : team ? (
        <main>
          <section>
            <h1>Team access</h1>
            <button
              onClick={() => {
                setTeam(null);
                E("");
              }}
            >
              Back to pipeline
            </button>
          </section>
          {warning}
          <p>
            Admins can manage all candidates, create jobs and change team roles.
          </p>
          <Invitations org={org} />
          {team.map((member) => (
            <div className="member" key={member.id}>
              <div>
                {member.name}
                <small>{member.email}</small>
              </div>
              <select
                aria-label={"Role for " + member.name}
                disabled={member.locked || busy}
                value={member.role}
                onChange={(e) => {
                  const role = e.target.value;
                  if (
                    window.confirm(
                      "Change " + member.email + " to " + role + "?",
                    )
                  )
                    run(async () =>
                      setTeam(
                        await api("team", "PATCH", { id: member.id, role }),
                      ),
                    );
                }}
              >
                <option>Recruiter</option>
                <option>Admin</option>
              </select>
              {!member.locked && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Remove " + member.email + " from this organization?",
                      )
                    )
                      run(async () =>
                        setTeam(await api("team", "DELETE", { id: member.id })),
                      );
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </main>
      ) : (
        <main>
          <section>
            <div>
              <h1>{board ? "Hiring pipeline" : page}</h1>
              <small>
                {showJobs
                  ? jobs.length + " open positions"
                  : list.length +
                    " applications across " +
                    new Set(list.map((p) => p.job)).size +
                    " positions"}
              </small>
            </div>
            <button
              className="primary"
              style={{ display: showJobs && !admin ? "none" : undefined }}
              disabled={!showJobs && !jobs.length}
              onClick={() => (showJobs ? O(true) : add(stage || "Applied"))}
            >
              <Plus /> {showJobs ? "New job" : "Add candidate"}
            </button>
          </section>
          {!opening && !draft && warning}
          {!jobs.length && (
            <p>
              {admin
                ? "Open Jobs to create your first position."
                : "Ask your organization admin to create a position."}
            </p>
          )}
          {showJobs ? (
            <div className="jobs">
              {jobs.map((j) => (
                <button
                  className="card"
                  key={j.id}
                  onClick={() => go("Pipeline", j.id)}
                >
                  <BriefcaseBusiness />
                  <h3>{j.title}</h3>
                  <small className="row">
                    <MapPin />
                    {j.location}
                  </small>
                  <p>
                    {people.filter((p) => p.job === j.id).length} candidates{" "}
                    <ChevronRight />
                  </p>
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="tools">
                <label>
                  <BriefcaseBusiness />
                  <select
                    aria-label="Position"
                    value={job}
                    onChange={(e) => F(+e.target.value)}
                  >
                    <option value={0}>All positions</option>
                    {jobs.map((j) => (
                      <option value={j.id} key={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
                <label className="search">
                  <Search />
                  <input
                    type="search"
                    placeholder="Search candidates..."
                    value={q}
                    onChange={(e) => Q(e.target.value)}
                  />
                </label>
                <label>
                  <SlidersHorizontal />
                  <select
                    aria-label="Stage"
                    value={stage}
                    onChange={(e) => T(e.target.value)}
                  >
                    <option value="">All stages</option>
                    {stages.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
                <label>
                  <ArrowUpDown />
                  <select
                    aria-label="Sort"
                    value={sort}
                    onChange={(e) => S(e.target.value)}
                  >
                    {["Newest", "Oldest", "Name"].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
              </div>
              {board ? (
                <div className="board">
                  {stages
                    .filter((s) => (stage ? s === stage : s !== "Rejected"))
                    .map((s) => {
                      const group = list.filter((p) => p.stage === s);
                      return (
                        <div
                          key={s}
                          className="lane"
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            const id = Number(
                              e.dataTransfer.getData("text/plain"),
                            );
                            if (!busy && people.some((p) => p.id === id))
                              run(async () =>
                                update(
                                  await api("candidates/" + id, "PATCH", {
                                    stage: s,
                                  }),
                                ),
                              );
                          }}
                        >
                          <div className="lanehead">
                            <span
                              style={{ background: colors[stages.indexOf(s)] }}
                            />
                            {s}
                            <b>{group.length}</b>
                            <button
                              aria-label={"Add to " + s}
                              disabled={!jobs.length}
                              onClick={() => add(s)}
                            >
                              <Plus />
                            </button>
                          </div>
                          {group.map(card)}
                          {!group.length && (
                            <div className="empty">No candidates</div>
                          )}
                        </div>
                      );
                    })}
                </div>
              ) : (
                <div className="list">
                  {list.map(card)}
                  {!list.length && "No candidates found"}
                </div>
              )}
            </>
          )}
        </main>
      )}
      {(opening || draft) && (
        <div
          className="overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <form role="dialog" aria-modal="true" onSubmit={save}>
            <section>
              <h2>{opening ? "New job" : draft?.name || "Add candidate"}</h2>
              <button type="button" aria-label="Close" onClick={close}>
                <X />
              </button>
            </section>
            {opening ? (
              <>
                <label>
                  Job title
                  <input name="title" required autoFocus />
                </label>
                <label>
                  Location
                  <input name="location" required />
                </label>
              </>
            ) : (
              draft && (
                <>
                  <label>
                    Full name
                    <input
                      autoFocus
                      name="name"
                      required
                      defaultValue={draft.name}
                    />
                  </label>
                  <label>
                    Email
                    <input
                      name="email"
                      type="email"
                      required
                      defaultValue={draft.email}
                    />
                  </label>
                  <div className="pair">
                    <label>
                      Position
                      <select name="job" required defaultValue={draft.job}>
                        {jobs.map((j) => (
                          <option key={j.id} value={j.id}>
                            {j.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Stage
                      <select name="stage" defaultValue={draft.stage}>
                        {stages.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label>
                    Skills, separated by commas
                    <input name="skills" defaultValue={draft.skills} />
                  </label>
                  <label>
                    Résumé · text PDF, up to 3 MB
                    <input
                      type="file"
                      accept=".pdf"
                      disabled={busy}
                      onChange={(e) => setPdf(e.target.files?.[0])}
                    />
                  </label>
                  <button
                    type="button"
                    className="generate"
                    disabled={busy || !pdf}
                    onClick={() => {
                      if (
                        !pdf ||
                        (draft.summary &&
                          !confirm("Replace this summary with a new draft?"))
                      )
                        return;
                      const fd = new FormData();
                      fd.append("file", pdf);
                      run(async () => {
                        setSummarizing(true);
                        try {
                          const r = await api("summary", "POST", fd);
                          D({ ...draft, summary: r.summary });
                          M(r.mode);
                        } finally {
                          setSummarizing(false);
                        }
                      });
                    }}
                  >
                    <FileText />
                    {summarizing ? "Reading résumé…" : "Generate AI summary"}
                  </button>
                  <small>
                    Processed on the app server. Check the draft against the original
                    résumé.
                  </small>
                  <label>
                    {mode || "Résumé summary"} · review before saving
                    <textarea
                      name="summary"
                      readOnly={summarizing}
                      rows={6}
                      value={draft.summary}
                      onChange={(e) => D({ ...draft, summary: e.target.value })}
                    />
                  </label>
                  <label>
                    Recruiter notes
                    <textarea name="notes" defaultValue={draft.notes} />
                  </label>
                </>
              )
            )}
            {warning}
            <footer>
              <button type="button" onClick={close}>
                Cancel
              </button>
              <button className="primary" disabled={busy}>
                <Check />
                {busy
                  ? "Working…"
                  : opening
                    ? "Create job"
                    : draft?.id
                      ? "Save changes"
                      : "Add candidate"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <Account>
    {(user) => (
      <Workspace key={user.id} user={user}>
        {(org, switcher) => (
          <App
            key={org.id}
            org={org}
            switcher={switcher}
            user={{ ...user, role: org.role }}
          />
        )}
      </Workspace>
    )}
  </Account>,
);
