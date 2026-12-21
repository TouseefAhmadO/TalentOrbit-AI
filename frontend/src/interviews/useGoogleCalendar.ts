import { useEffect, useState } from "react";
import { api } from "../shared/client";
import { errorMessage } from "../shared/utils";
import type { CalendarConnection } from "./types";

export function useGoogleCalendar(org: number) {
  const [info, setConnection] = useState<CalendarConnection>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function act(method: string) {
    setBusy(true);
    setError("");
    try {
      const response = await api<CalendarConnection | { url: string }>(
        "google",
        method,
        undefined,
        org,
      );
      if ("url" in response) {
        location.assign(response.url);
        return;
      }
      setConnection(response);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    act("GET");
  }, [org]);
  return { info, busy, error, act };
}
