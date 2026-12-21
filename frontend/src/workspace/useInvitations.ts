import { useEffect, useState } from "react";
import { api } from "../shared/client";
import type { Org } from "../shared/types";
import { errorMessage } from "../shared/utils";
import type { Invite } from "./types";

export function useInvitations(org: Org) {
  const [pending, setInvites] = useState<Invite[]>(),
    [link, show] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [copied, copy] = useState(false);
  function load() {
    return api<Invite[]>("invites", "GET", undefined, org.id).then(setInvites);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, [org.id]);
  async function action(method: string, body: object) {
    setBusy(true);
    setError("");
    show("");
    copy(false);
    try {
      if (method === "PATCH") {
        await api("organizations", method, body, org.id);
        location.reload();
        return;
      }
      const result = await api<{ token?: string }>(
        "invites",
        method,
        body,
        org.id,
      );
      if (result.token) show(location.origin + "/#invite=" + result.token);
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return { pending, link, error, setError, copied, copy, busy, action };
}
