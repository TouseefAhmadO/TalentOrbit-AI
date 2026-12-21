import type { Session } from "./types";

let active: Session | null = null;
let refreshing: Promise<Session> | null = null;
const channel = new BroadcastChannel("talentorbit-account");
function change(value: Session | null) {
  active = value;
  window.dispatchEvent(new Event("account"));
}
channel.onmessage = () => change(null);

async function read<T>(res: Response): Promise<T> {
  const data = await res
    .json()
    .catch(() => ({ detail: "Server unavailable. Please try again." }));
  if (!res.ok) throw Error(Object.values(data).flat().join(" "));
  return data as T;
}
function auth(action: "logout"): Promise<{ ok: boolean }>;
function auth(
  action: "register" | "login" | "refresh",
  body?: object,
): Promise<Session>;
async function auth(
  action: "register" | "login" | "refresh" | "logout",
  body = {},
): Promise<Session | { ok: boolean }> {
  const res = await fetch("/api/auth/" + action + "/", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-TalentOrbit": "1" },
    body: JSON.stringify(body),
  });
  return read<Session | { ok: boolean }>(res);
}
export function refresh(): Promise<Session> {
  if (!refreshing) {
    const prev = active;
    refreshing = auth("refresh")
      .then((result: Session) => {
        if (active !== prev || (prev && prev.user.id !== result.user.id))
          throw Error("Session changed. Sign in again.");
        change(result);
        return result;
      })
      .catch((e) => {
        if (active === prev) change(null);
        throw e;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}
export async function logout() {
  if (refreshing) await refreshing.catch(() => {});
  await auth("logout");
  change(null);
  channel.postMessage("logout");
}
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  org?: number,
) {
  const send = (s: Session) => {
    const headers = new Headers({ Authorization: "Bearer " + s.access });
    if (org) headers.set("X-Organization", String(org));
    if (!(body instanceof FormData))
      headers.set("Content-Type", "application/json");
    const [route, query] = path.split("?");
    return fetch("/api/" + route + "/" + (query ? "?" + query : ""), {
      method,
      headers,
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  };
  const session = active;
  if (!session) throw Error("Sign in first.");
  let res = await send(session);
  if (res.status === 401 && active?.user.id === session.user.id)
    res = await send(active === session ? await refresh() : active);
  return read<T>(res);
}

export function currentMember() {
  return active?.user ?? null;
}
export async function signIn(action: "register" | "login", data: FormData) {
  change(await auth(action, Object.fromEntries(data)));
  channel.postMessage("account changed");
}
