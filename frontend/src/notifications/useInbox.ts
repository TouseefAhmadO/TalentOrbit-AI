import { useEffect, useState } from "react";
import { api } from "../shared/client";
import { errorMessage } from "../shared/utils";
import type { Inbox } from "./types";

export function useInbox(org: number) {
  const [inbox, setInbox] = useState<Inbox>(),
    [open, setOpen] = useState(false),
    [error, setError] = useState("");
  async function load(id?: number | string) {
    try {
      setInbox(
        await api<Inbox>(
          "notifications",
          id ? "PATCH" : "GET",
          id ? { id } : undefined,
          org,
        ),
      );
      setError("");
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") load();
    };
    refresh();
    const interval = setInterval(refresh, 30000);
    window.addEventListener("interview-change", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("interview-change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [org]);
  return { inbox, open, setOpen, error, load };
}
