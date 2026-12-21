import { FileText, Sparkles, Undo2, UploadCloud } from "lucide-react";
import type { RunAction } from "../shared/types";
import { useResume } from "./useResume";
import "./resume.css";

type Props = {
  org: number;
  busy: boolean;
  initialSummary: string;
  run: RunAction;
};
export function ResumeFields({ org, initialSummary, busy, run }: Props) {
  const {
    summary,
    setSummary,
    mode,
    pdf,
    setPdf,
    summarizing,
    generateSummary,
    undo,
    canUndo,
  } = useResume(org, initialSummary, run);
  return (
    <div className="resume-tool">
      <label className="pdf-drop">
        {pdf ? <FileText /> : <UploadCloud />}
        <strong>{pdf ? pdf.name : "Choose or drop a résumé"}</strong>
        <small>
          {pdf
            ? Math.ceil(pdf.size / 1000) + " KB · Choose another file"
            : "Text-based PDF · Up to 3 MB"}
        </small>
        <input
          aria-label="Résumé PDF"
          type="file"
          accept=".pdf,application/pdf"
          disabled={busy}
          onChange={(e) => setPdf(e.target.files?.[0])}
        />
      </label>
      <button
        type="button"
        className="generate"
        disabled={busy || !pdf}
        onClick={generateSummary}
      >
        <Sparkles />
        {summarizing ? "Reading résumé…" : "Generate AI summary"}
      </button>
      <small>
        Processes the first 5 pages, up to 12,000 characters, on the app server.
        Check details against the original.
      </small>
      <div role="status">
        {summarizing ? (
          <progress aria-label="Generating summary" />
        ) : (
          mode && <span>{mode}</span>
        )}
      </div>
      <label>
        Résumé summary
        <textarea
          name="summary"
          readOnly={summarizing}
          rows={7}
          placeholder="Generate a draft or write a summary…"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
        />
      </label>
      {canUndo && (
        <button type="button" disabled={busy} onClick={undo}>
          <Undo2 />
          Restore previous summary
        </button>
      )}
    </div>
  );
}
