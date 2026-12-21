import { useState } from "react";
import { api } from "../shared/client";
import type { RunAction } from "../shared/types";

export function useResume(org: number, initialSummary: string, run: RunAction) {
  const [summary, setSummary] = useState(initialSummary);
  const [mode, setMode] = useState("");
  const [previous, setPrevious] = useState<{ summary: string; mode: string }>();
  function undo() {
    if (previous) {
      setSummary(previous.summary);
      setMode(previous.mode);
      setPrevious(undefined);
    }
  }
  const [pdf, setPdf] = useState<File>();
  const [summarizing, setSummarizing] = useState(false);
  function generateSummary() {
    if (!pdf || (summary && !confirm("Replace this summary with a new draft?")))
      return;
    const fd = new FormData();
    fd.append("file", pdf);
    run(async () => {
      setSummarizing(true);
      try {
        const r = await api<{ summary: string; mode: string }>(
          "summary",
          "POST",
          fd,
          org,
        );
        setPrevious({ summary, mode });
        setSummary(r.summary);
        setMode(r.mode);
      } finally {
        setSummarizing(false);
      }
    });
  }
  return {
    summary,
    undo,
    canUndo: !!previous,
    setSummary,
    mode,
    pdf,
    setPdf,
    summarizing,
    generateSummary,
  };
}
