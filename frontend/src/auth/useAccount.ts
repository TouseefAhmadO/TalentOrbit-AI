import { type FormEvent, useEffect, useState } from "react";
import { currentMember, refresh, signIn } from "../shared/client";
import type { Member } from "../shared/types";
import { errorMessage } from "../shared/utils";

const sessionHint = "talentorbit.sessionHint";
export function useAccount() {
  const [restoringWorkspace] = useState(
    () => sessionStorage.getItem(sessionHint) === "1",
  );
  const [user, setUser] = useState<Member | null>(null),
    [loading, setLoading] = useState(true),
    [register, setRegister] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [show, setPasswordVisible] = useState(false);
  useEffect(() => {
    function update() {
      const member = currentMember();
      setUser(member);
      if (member) sessionStorage.setItem(sessionHint, "1");
      else sessionStorage.removeItem(sessionHint);
      setRegister(false);
      setPasswordVisible(false);
      setError("");
    }
    window.addEventListener("account", update);
    refresh()
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => window.removeEventListener("account", update);
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await signIn(
        register ? "register" : "login",
        new FormData(e.currentTarget),
      );
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return {
    user,
    restoringWorkspace,
    loading,
    register,
    setRegister,
    error,
    setError,
    busy,
    show,
    setPasswordVisible,
    submit,
  };
}
