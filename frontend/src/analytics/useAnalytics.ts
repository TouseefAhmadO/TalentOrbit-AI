import { useEffect, useState } from "react";
import { api } from "../shared/client";
import type { Stats } from "./types";

export function useAnalytics(org: number) {
  const [job, setJob] = useState(""),
    [data, setStats] = useState<Stats>(),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    setStats(undefined);
    setError("");
    api<Stats>("analytics" + (job ? "?job=" + job : ""), "GET", undefined, org)
      .then((d) => {
        if (alive) setStats(d);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [job, org]);
  return { job, setJob, data, error };
}
