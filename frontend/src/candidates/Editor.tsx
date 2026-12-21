import { useRef, useEffect } from "react";
import { Avatar, StageBadge } from "./ProfileParts";
import { Check, X } from "lucide-react";
import type { Job, Profile } from "../shared/types";
import { ResumeFields } from "./ResumeFields";
import { stages } from "./constants";

type Props = {
  organizationId: number;
  resumeOnly: boolean;
  draft: Profile | null;
  opening: boolean;
  busy: boolean;
  warning: React.ReactNode;
  jobs: Job[];
  save: React.FormEventHandler<HTMLFormElement>;
  close: () => void;
  run: (action: () => Promise<void>) => Promise<void>;
};
export function Editor({
  organizationId,
  resumeOnly,
  draft,
  opening,
  busy,
  warning,
  jobs,
  save,
  close,
  run,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className={opening ? "job-dialog" : "profile-drawer"}
      aria-labelledby="editor-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <form
        aria-labelledby="editor-title"

        onSubmit={save}
      >
        <section>
          {draft?.id ? <Avatar person={draft} /> : null}
          <h2 id="editor-title">
            {opening ? "New job" : draft?.name || "Add candidate"}
          </h2>
          {draft?.id ? <StageBadge stage={draft.stage} /> : null}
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
        ) : resumeOnly && draft ? (
          <>
            {" "}
            <h3>Résumé review</h3>
            <small>
              {jobs.find((j) => j.id === draft.job)?.title} · {draft.email}
            </small>
            <ResumeFields
              org={organizationId}
              busy={busy}
              initialSummary={draft.summary}
              run={run}
            />
          </>
        ) : (
          draft && (
            <>
              <h3>Candidate details</h3>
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
              <h3>Résumé & notes</h3>
              <ResumeFields
                org={organizationId}
                busy={busy}
                initialSummary={draft.summary}
                run={run}
              />{" "}
              <label>
                Recruiter notes
                <textarea name="notes" defaultValue={draft.notes} />
              </label>
            </>
          )
        )}
        <footer>
          {warning}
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
    </dialog>
  );
}
