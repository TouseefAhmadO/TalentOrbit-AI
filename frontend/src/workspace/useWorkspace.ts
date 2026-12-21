import { type FormEvent, useEffect, useState } from "react";
import { api } from "../shared/client";
import type { Member, Org } from "../shared/types";
import { errorMessage, formValues } from "../shared/utils";

export function useWorkspace(user: Member) {
  const [items, setOrganizations] = useState<Org[]>([]),
    [current, setCurrent] = useState<Org>(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false);
  const key = "organization-" + user.id;
  const initial =
    new URLSearchParams(location.hash.slice(1)).get("invite") || "";
  const [token, setToken] = useState(initial);
  function select(org: Org) {
    sessionStorage.setItem(key, String(org.id));
    history.replaceState(null, "", location.pathname + location.search);
    setToken("");
    setCurrent(org);
    setError("");
  }
  useEffect(() => {
    api<Org[]>("organizations")
      .then((list: Org[]) => {
        setOrganizations(list);
        if (list.length && !initial)
          select(
            list.find((x) => String(x.id) === sessionStorage.getItem(key)) ||
              list[0],
          );
      })
      .catch((e) => setError(e.message))
      .finally(() => setReady(true));
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>, join = false) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const org: Org = await api<Org>(
        join ? "accept" : "organizations",
        "POST",
        join
          ? { token: token.trim().split("#invite=").pop() }
          : formValues(e.currentTarget),
      );
      setOrganizations([...items.filter((o) => o.id !== org.id), org]);
      select(org);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return {
    items,
    current,
    ready,
    token,
    setToken,
    busy,
    error,
    setError,
    setCurrent,
    select,
    submit,
  };
}
