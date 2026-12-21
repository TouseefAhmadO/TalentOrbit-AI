import { localDay } from "./calendar";
import { type FormEvent, useEffect, useState } from "react";
import { api } from "../shared/client";
import { errorMessage, formValues } from "../shared/utils";
import type { Meeting } from "./types";

export function useInterviews(org: number) {
  const [selected, setSelected] = useState("");
  const [month, setMonth] = useState(() => new Date());
  const [loading, setLoading] = useState(true);
  const [events, setMeetings] = useState<Meeting[]>([]),
    [draft, setDraft] = useState<Meeting | null | undefined>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [filter, setFilter] = useState("Scheduled");
  useEffect(() => {
    api<Meeting[]>("interviews", "GET", undefined, org)
      .then(setMeetings)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [org]);
  async function save(body: object, patch: boolean) {
    setBusy(true);
    setError("");
    try {
      const item: Meeting = await api<Meeting>(
        "interviews",
        patch ? "PATCH" : "POST",
        body,
        org,
      );
      setMeetings((old) =>
        [...old.filter((m) => m.id !== item.id), item].sort(
          (a, b) => Date.parse(a.start) - Date.parse(b.start),
        ),
      );
      setDraft(undefined);
      setFilter(item.status);
      const start = new Date(item.start);
      setMonth(start);
      if (selected) setSelected(localDay(start));
      window.dispatchEvent(new Event("interview-change"));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = formValues(e.currentTarget);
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
  return {
    month,
    setMonth,
    selected,
    setSelected,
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
    submit,
  };
}
