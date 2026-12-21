import { ProfileBatch } from "./ProfileBatch";
import { CandidateTable } from "./CandidateTable";
import "./directory.css";
import {
  Plus,
  Inbox,
  ScanSearch,
  MessagesSquare,
  Send,
  CircleCheck,
  CircleX,
} from "lucide-react";
import type { useRecruiting } from "../app/useRecruiting";
import { JobGrid } from "../jobs/JobGrid";
import type { Profile } from "../shared/types";
import { CandidateCard } from "./CandidateCard";
import { Filters } from "./Filters";
import { colors, stages } from "./constants";

const stageIcons = [
  Inbox,
  ScanSearch,
  MessagesSquare,
  Send,
  CircleCheck,
  CircleX,
];
export function PipelineView({
  state,
  admin,
  warning,
}: {
  state: ReturnType<typeof useRecruiting>;
  admin: boolean;
  warning: React.ReactNode;
}) {
  const {
    roles,
    moveCandidate,
    add,
    open,
    setJobDialogOpen,
    board,
    showJobs,
    list,
    filters,
    people,
    jobs,
    go,
    page,
    opening,
    draft,
  } = state;

  const { stage } = filters;
  const positions = new Set(list.map((person) => person.job)).size;
  function card(profile: Profile) {
    return (
      <CandidateCard
        key={profile.id}
        candidate={profile}
        busy={state.busy}
        onMove={moveCandidate}
        jobTitle={roles.get(profile.job)}
        onEdit={open}
      />
    );
  }
  return (
    <main>
      <section className="page-title">
        <div>
          <h1>{board ? "Hiring pipeline" : page}</h1>
          <small>
            {showJobs
              ? jobs.length + " open positions"
              : list.length +
                (list.length === 1
                  ? " application across "
                  : " applications across ") +
                positions +
                (positions === 1 ? " position" : " positions")}
          </small>
        </div>
        <button
          className="primary"
          style={{ display: showJobs && !admin ? "none" : undefined }}
          disabled={!showJobs && !jobs.length && !admin}
          onClick={() =>
            showJobs || !jobs.length
              ? setJobDialogOpen(true)
              : add(stage || "Applied")
          }
        >
          <Plus />{" "}
          {showJobs || (!jobs.length && admin) ? "New job" : "Add candidate"}
        </button>
      </section>
      {!opening && !draft && warning}
      {!jobs.length && (
        <p>
          {admin
            ? "Create your first job to start building a pipeline."
            : "Ask your organization admin to create a position."}
        </p>
      )}
      {showJobs ? (
        <JobGrid
          jobs={jobs}
          people={people}
          onSelect={(id) => go("Pipeline", id)}
        />
      ) : (
        <>
          <Filters jobs={jobs} filters={filters} />
          {filters.query || filters.job || stage ? (
            <button className="clear-filters" onClick={() => filters.reset()}>
              Clear filters
            </button>
          ) : null}
          {board ? (
            <div className="board">
              {stages
                .filter((s) => (stage ? s === stage : s !== "Rejected"))
                .map((s) => {
                  const Icon = stageIcons[stages.indexOf(s)];
                  const group = list.filter((p) => p.stage === s);
                  return (
                    <div
                      key={s}
                      className="lane"
                      data-stage={s}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        const id = Number(e.dataTransfer.getData("text/plain"));
                        moveCandidate(id, s);
                      }}
                    >
                      <div className="lanehead">
                        <Icon color={colors[stages.indexOf(s)]} />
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
                      <ProfileBatch
                        key={JSON.stringify([
                          filters.job,
                          filters.query,
                          stage,
                          filters.sort,
                        ])}
                        items={group}
                        size={12}
                        label={s + " candidates"}
                      >
                        {card}
                      </ProfileBatch>
                      {!group.length && (
                        <div className="empty">No candidates</div>
                      )}
                    </div>
                  );
                })}
            </div>
          ) : (
            <CandidateTable
              key={JSON.stringify([
                filters.job,
                filters.query,
                stage,
                filters.sort,
              ])}
              state={state}
            />
          )}
        </>
      )}
    </main>
  );
}
