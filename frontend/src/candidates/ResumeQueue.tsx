import { ProfileBatch } from "./ProfileBatch";
import { FileCheck2, FilePlus2, Search, Sparkles } from "lucide-react";
import { useState } from "react";
import type { useRecruiting } from "../app/useRecruiting";
import { Avatar, StageBadge } from "./ProfileParts";
import "./resume.css";

const views = ["All", "Needs summary", "With summary"] as const;
export function ResumeQueue({
  state,
  warning,
}: {
  state: ReturnType<typeof useRecruiting>;
  warning: React.ReactNode;
}) {
  const { list, roles, open, filters, people, go } = state;
  const [view, setView] = useState<(typeof views)[number]>("All");
  const ready = people.filter((p) => p.summary.trim()).length;
  const shown = list.filter(
    (p) =>
      view === "All" || Boolean(p.summary.trim()) === (view === "With summary"),
  );
  return (
    <main className="overview resume-queue">
      <section className="page-title">
        <div>
          <h1>AI résumé review</h1>
          <small>Draft and verify a summary for each application.</small>
        </div>
      </section>
      {warning}
      <section className="resume-banner">
        <Sparkles />
        <div>
          <h2>
            {ready} of {people.length} applications have a summary
          </h2>
          <p>
            Open a profile to upload a PDF. Review the draft against the résumé
            before saving.
          </p>
        </div>
        <progress
          aria-label="Summary coverage"
          max={people.length || 1}
          value={ready}
        />
      </section>
      <div className="tools">
        {views.map((option) => (
          <button
            key={option}
            aria-pressed={view === option}
            onClick={() => setView(option)}
          >
            {option}
          </button>
        ))}
        <label className="search">
          <Search />
          <input
            type="search"
            placeholder="Search candidates"
            aria-label="Search candidates"
            value={filters.query}
            onChange={(e) => filters.setQuery(e.target.value)}
          />
        </label>
      </div>
      {!people.length ? (
        <button className="primary" onClick={() => go("Candidates")}>
          Open candidates
        </button>
      ) : !shown.length ? (
        <p className="empty">No matching applications</p>
      ) : null}
      <div className="summary-grid">
        <ProfileBatch
          key={JSON.stringify([view, filters.query])}
          items={shown}
          size={24}
          label="résumés"
        >
          {(person) => (
            <article className="overview-panel" key={person.id}>
              <section>
                <Avatar person={person} />
                <div>
                  {person.name}
                  <small>{roles.get(person.job)}</small>
                </div>
                <StageBadge stage={person.stage} />
              </section>
              <p>{person.summary.trim() || "No summary saved yet."}</p>
              <button onClick={() => open(person)}>
                {person.summary.trim() ? (
                  <>
                    <FileCheck2 />
                    Review summary
                  </>
                ) : (
                  <>
                    <FilePlus2 />
                    Add summary
                  </>
                )}
              </button>
            </article>
          )}
        </ProfileBatch>
      </div>
    </main>
  );
}
