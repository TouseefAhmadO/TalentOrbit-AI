import { useState, useEffect, type FormEvent } from "react";
import { Layers, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
export type Member = {
  id: number;
  name: string;
  email: string;
  role: "Admin" | "Recruiter";
  locked?: boolean;
};
type Session = { access: string; user: Member };
let active: Session | null = null;
let refreshing: Promise<Session> | null = null;
const channel = new BroadcastChannel("talentorbit-account");
function change(value: Session | null) {
  active = value;
  window.dispatchEvent(new Event("account"));
}
channel.onmessage = () => change(null);

async function read(res: Response) {
  const data = await res
    .json()
    .catch(() => ({ detail: "Server unavailable. Please try again." }));
  if (!res.ok) throw Error(Object.values(data).flat().join(" "));
  return data;
}
async function auth(action: string, body = {}) {
  const res = await fetch("/api/auth/" + action + "/", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-TalentOrbit": "1" },
    body: JSON.stringify(body),
  });
  return read(res);
}
function refresh(): Promise<Session> {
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
export async function api(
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
  return read(res);
}
export function Account({
  children,
}: {
  children: (user: Member) => React.ReactNode;
}) {
  const [user, setUser] = useState<Member | null>(null),
    [loading, setLoading] = useState(true),
    [register, toggle] = useState(false),
    [error, warn] = useState(""),
    [busy, setBusy] = useState(false),
    [show, reveal] = useState(false);
  useEffect(() => {
    function update() {
      setUser(active?.user ?? null);
      toggle(false);
      reveal(false);
      warn("");
    }
    window.addEventListener("account", update);
    refresh()
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => window.removeEventListener("account", update);
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    warn("");
    try {
      const result = await auth(
        register ? "register" : "login",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      change(result);
      channel.postMessage("account changed");
    } catch (err) {
      warn((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <main>Opening TalentOrbit AI…</main>;
  if (user) return children(user);
  return (
    <div className="login">
      <div className="welcome">
        <div className="brand">
          <i>
            <Layers />
          </i>
          TalentOrbit <em>AI</em>
        </div>
        <div className="pitch">
          <span>RECRUITING WORKSPACE</span>
          <h1>
            From application
            <br />
            to offer<span>.</span>
          </h1>
          <p>
            Keep candidates, interview notes and hiring decisions together in
            one pipeline.
          </p>
          <div className="steps">
            {["Applied", "Screening", "Interview", "Offer"].map((s, i) => (
              <div key={s}>
                <b>0{i + 1}</b>
                {s}
              </div>
            ))}
          </div>
        </div>
        <div className="row">
          <ShieldCheck /> Private candidate records
        </div>
      </div>
      <div className="entry">
        <form key={String(register)} onSubmit={submit}>
          <h2>{register ? "Create your account" : "Welcome back"}</h2>
          <p>
            {register
              ? "Create your organization or join a team with an invitation."
              : "Sign in to your hiring workspace."}
          </p>
          {register && (
            <label>
              Full name
              <input
                autoComplete="name"
                name="name"
                maxLength={100}
                placeholder="Your full name"
                required
              />
            </label>
          )}
          <label>
            Email address
            <input
              type="email"
              name="email"
              maxLength={150}
              autoComplete="username"
              placeholder="you@company.com"
              required
            />
          </label>
          {register &&
            !["127.0.0.1", "localhost"].includes(location.hostname) && (
              <label>
                Registration code
                <input
                  type="password"
                  name="registration_code"
                  autoComplete="off"
                  placeholder="Provided by the workspace operator"
                />
              </label>
            )}
          <label htmlFor="password">Password</label>
          <div className="password">
            <input
              id="password"
              name="password"
              type={show ? "text" : "password"}
              autoComplete={register ? "new-password" : "current-password"}
              placeholder={
                register ? "At least 8 characters" : "Enter your password"
              }
              minLength={register ? 8 : 1}
              required
            />
            <button
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => reveal(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Please wait…" : register ? "Create account" : "Sign in"}
            <ArrowRight />
          </button>
          <div className="switch">
            {register ? "Already registered?" : "New to TalentOrbit AI?"}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                toggle(!register);
                warn("");
                reveal(false);
              }}
            >
              {register ? "Sign in" : "Create account"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
