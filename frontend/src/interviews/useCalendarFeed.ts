import { useEffect, useState } from "react";
import { api } from "../shared/client";
import { errorMessage } from "../shared/utils";

export function useCalendarFeed(org: number) {
  const [active, setActive] = useState(false),
    [open, setOpen] = useState(false),
    [link, show] = useState(""),
    [error, setError] = useState(""),
    [copied, copy] = useState(false),
    [busy, setBusy] = useState(false);
  async function change(method: string) {
    setBusy(true);
    setError("");
    try {
      const r = await api<{ path?: string; active?: boolean }>(
        "calendar",
        method,
        undefined,
        org,
      );
      setActive(Boolean(r.path || r.active));
      show(r.path ? location.origin + r.path : "");
      copy(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    change("GET");
  }, [org]);
  return {
    active,
    open,
    setOpen,
    link,
    show,
    error,
    setError,
    copied,
    copy,
    busy,
    change,
  };
}
