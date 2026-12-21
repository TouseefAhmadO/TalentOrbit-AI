import { ThemeToggle } from "../shared/ThemeToggle";
import { ResumeQueue } from "../candidates/ResumeQueue";
import { Dashboard } from "../dashboard/Dashboard";
import { LoadingRows, WorkspaceSkeleton } from "../shared/Skeleton";
import { X } from "lucide-react";
import { lazy, useState } from "react";
import { LoadBoundary } from "../shared/LoadBoundary";
import { Editor } from "../candidates/Editor";
import { PipelineView } from "../candidates/PipelineView";
import { InboxProvider } from "../notifications/InboxProvider";
import { InboxButton } from "../notifications/Inbox";
import { SessionLoader } from "../auth/SessionLoader";
import { useSignOut } from "../auth/useSignOut";
import type { Member, Org } from "../shared/types";
import { TeamAccess } from "../workspace/TeamAccess";
import { Navigation } from "./Navigation";
import { useRecruiting } from "./useRecruiting";

const Interviews = lazy(() => import("../interviews/Interviews"));
const Analytics = lazy(() => import("../analytics/Analytics"));

export default function App({
  user,
  org,
  switcher,
}: {
  user: Member;
  org: Org;
  switcher: React.ReactNode;
}) {
  const [calendarResult, clearCalendar] = useState(
    new URLSearchParams(location.search).get("calendar"),
  );
  const admin = user.role === "Admin";
  const state = useRecruiting(org.id);
  const {
    loading,
    team,
    setTeam,
    jobs,
    people,
    page,
    go,
    error,
    busy,
    run,
    loadTeam,
    loadingTeam,
    opening,
    draft,
    save,
    close,
  } = state;
  const { signingOut, signOut } = useSignOut();
  if (signingOut) return <SessionLoader label="Signing out" />;
  const warning = error && <p role="alert">{error}</p>;
  return (
    <>
      <button
        className="skip-link"
        onClick={() => document.getElementById("workspace")?.focus()}
      >
        Skip to content
      </button>
      <Navigation
        page={page}
        user={user}
        viewingTeam={loadingTeam || !!team}
        busy={busy}
        onSelect={(next) => {
          if (loadingTeam) return;
          setTeam(null);
          go(next);
        }}
        onTeam={loadTeam}
        onLogout={() => run(signOut)}
      />
      <InboxProvider org={org.id}>
        <div className="workspace-content">
          <div className="workspace-top">
            {switcher}
            <ThemeToggle />
            <InboxButton />
          </div>
          <div id="workspace" tabIndex={-1}>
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
            {state.loadError ? (
              <main>
                <h1>Workspace unavailable</h1>
                <p role="alert">{state.loadError}</p>
                <button className="primary" onClick={state.retry}>
                  Retry
                </button>
              </main>
            ) : loadingTeam ? (
              <main>
                <LoadingRows label="Loading team" />
              </main>
            ) : loading ? (
              <WorkspaceSkeleton page={page} />
            ) : !team && page === "Dashboard" ? (
              <Dashboard
                state={state}
                org={org.id}
                user={user}
                warning={draft || opening ? null : warning}
              />
            ) : !team && page === "Interviews" ? (
              <LoadBoundary
                fallback={
                  <main>
                    <LoadingRows label="Loading interviews" />
                  </main>
                }
              >
                <Interviews org={org.id} jobs={jobs} people={people} />
              </LoadBoundary>
            ) : !team && page === "AI Résumés" ? (
              <ResumeQueue state={state} warning={draft ? null : warning} />
            ) : !team && page === "Analytics" ? (
              <LoadBoundary
                fallback={
                  <main>
                    <LoadingRows label="Loading analytics" />
                  </main>
                }
              >
                <Analytics org={org.id} jobs={jobs} />
              </LoadBoundary>
            ) : team ? (
              <TeamAccess
                org={org}
                team={team}
                busy={busy}
                warning={warning}
                setTeam={setTeam}
                run={run}
                onBack={() => {
                  setTeam(null);
                  go("Pipeline");
                }}
              />
            ) : (
              <PipelineView state={state} admin={admin} warning={warning} />
            )}
          </div>
          {(opening || draft) && (
            <Editor
              organizationId={org.id}
              resumeOnly={page === "AI Résumés"}
              draft={draft}
              opening={opening}
              busy={busy}
              warning={warning}
              jobs={jobs}
              save={save}
              close={close}
              run={run}
            />
          )}
        </div>
      </InboxProvider>
    </>
  );
}
