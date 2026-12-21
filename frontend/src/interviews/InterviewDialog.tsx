import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { MailStatus } from "../notifications/Inbox";
import { local } from "./calendar";
import type { InterviewProps } from "./types";
import type { useInterviews } from "./useInterviews";

type Props = InterviewProps & {
  state: ReturnType<typeof useInterviews>;
  selected: string;
};
export function InterviewDialog({ people, jobs, state, selected }: Props) {
  const { draft, setDraft, setError, error, busy, submit } = state;
  const defaultStart =
    selected && selected + "T09:00" > local(new Date())
      ? selected + "T09:00"
      : "";
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="interview-dialog"
      aria-labelledby="meeting-title"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) {
          setDraft(undefined);
          setError("");
        }
      }}
    >
      <form onSubmit={submit}>
        <section>
          <h2 id="meeting-title">
            {draft ? "Reschedule" : "Schedule interview"}
          </h2>
          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={() => {
              setDraft(undefined);
              setError("");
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
                {p.name} · {jobs.find((j) => j.id === p.job)?.title} · {p.email}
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
            defaultValue={draft ? local(new Date(draft.start)) : defaultStart}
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
        <MailStatus />
        {error && <p role="alert">{error}</p>}
        <footer>
          <button disabled={busy} className="primary">
            Save interview
          </button>
        </footer>
      </form>
    </dialog>
  );
}
