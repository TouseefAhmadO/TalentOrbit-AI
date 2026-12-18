import { useEffect, useState, type FormEvent } from "react";
import { api, logout, type Member } from "./auth";
import { Building2, Copy, Plus } from "lucide-react";
type Org = { id: number; name: string; role: Member["role"] };
type Invite = { id: number; email: string; expires: string };
export function Workspace({
  user,
  children,
}: {
  user: Member;
  children: (org: Org, switcher: React.ReactNode) => React.ReactNode;
}) {
  const [items, set] = useState<Org[]>([]),
    [current, choose] = useState<Org>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [ready, loaded] = useState(false);
  const key = "organization-" + user.id;
  const initial =
    new URLSearchParams(location.hash.slice(1)).get("invite") || "";
  const [token, put] = useState(initial);
  function select(org: Org) {
    sessionStorage.setItem(key, String(org.id));
    history.replaceState(null, "", location.pathname + location.search);
    put("");
    choose(org);
    warn("");
  }
  useEffect(() => {
    api("organizations")
      .then((list: Org[]) => {
        set(list);
        if (list.length && !initial)
          select(
            list.find((x) => String(x.id) === sessionStorage.getItem(key)) ||
              list[0],
          );
      })
      .catch((e) => warn(e.message))
      .finally(() => loaded(true));
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>, join = false) {
    e.preventDefault();
    wait(true);
    warn("");
    try {
      const org: Org = await api(
        join ? "accept" : "organizations",
        "POST",
        join
          ? { token: token.trim().split("#invite=").pop() }
          : Object.fromEntries(new FormData(e.currentTarget)),
      );
      set([...items.filter((o) => o.id !== org.id), org]);
      select(org);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  if (!ready) return <main>Opening workspace…</main>;
  if (current)
    return children(
      current,
      <div className="orgbar">
        <Building2 />
        <select
          aria-label="Switch organization"
          value={current.id}
          onChange={(e) => select(items.find((x) => x.id === +e.target.value)!)}
        >
          {items.map((o) => (
            <option value={o.id} key={o.id}>
              {o.name}
            </option>
          ))}
        </select>
        <span>{current.role}</span>
        <button onClick={() => choose(undefined)}>
          <Plus />
          Create or join
        </button>
      </div>,
    );
  return (
    <main className="onboard">
      <section>
        <h1>Organizations</h1>
        <button onClick={() => logout().catch((e) => warn(e.message))}>
          Sign out
        </button>
      </section>
      <p>Signed in as {user.email}</p>
      {error && <p role="alert">{error}</p>}
      {items.map((o) => (
        <button className="member" key={o.id} onClick={() => select(o)}>
          <Building2 />
          {o.name}
          <small>{o.role}</small>
        </button>
      ))}
      <form onSubmit={(e) => submit(e, true)}>
        <h2>Join a team</h2>
        <label>
          Invitation link
          <input
            required
            type="password"
            autoComplete="off"
            value={token}
            onChange={(e) => put(e.target.value)}
            placeholder="Paste your private invitation link"
          />
        </label>
        <button className="primary" disabled={busy}>
          Accept invitation
        </button>
      </form>
      <form onSubmit={(e) => submit(e)}>
        <h2>Create an organization</h2>
        <label>
          Organization name
          <input
            name="name"
            maxLength={90}
            placeholder="Company or team name"
            required
          />
        </label>
        <button disabled={busy} className="primary">
          Create as admin
        </button>
      </form>
    </main>
  );
}

export function Invitations({ org }: { org: Org }) {
  const [pending, set] = useState<Invite[]>([]),
    [link, show] = useState(""),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [copied, copy] = useState(false);
  function load() {
    return api("invites", "GET", undefined, org.id).then(set);
  }
  useEffect(() => {
    load().catch((e) => warn(e.message));
  }, [org.id]);
  async function action(method: string, body: object) {
    wait(true);
    warn("");
    show("");
    copy(false);
    try {
      if (method === "PATCH") {
        await api("organizations", method, body, org.id);
        location.reload();
        return;
      }
      const result = await api("invites", method, body, org.id);
      if (result.token) show(location.origin + "/#invite=" + result.token);
      await load();
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  return (
    <div className="invite">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action("PATCH", Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <label>
          Organization name
          <input required name="name" defaultValue={org.name} maxLength={90} />
        </label>
        <button disabled={busy}>Rename</button>
      </form>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action("POST", Object.fromEntries(new FormData(e.currentTarget)));
        }}
      >
        <label>
          Invite a recruiter
          <input
            required
            name="email"
            type="email"
            placeholder="colleague@company.com"
          />
        </label>
        <button className="primary" disabled={busy}>
          Create link
        </button>
      </form>
      <p>
        Share the link privately. It expires in 7 days. Creating another link
        for the same email replaces the previous one.
      </p>
      {link && (
        <div className="row">
          <input
            aria-label="Private invitation link"
            readOnly
            value={link}
            onFocus={(e) => e.target.select()}
          />
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link);
                copy(true);
              } catch {
                warn("Select the link and copy it manually.");
              }
            }}
          >
            <Copy />
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {pending.length > 0 && <h3>Pending invitations</h3>}
      {pending.map((i) => (
        <div className="member" key={i.id}>
          <div>
            {i.email}
            <small>Expires {new Date(i.expires).toLocaleDateString()}</small>
          </div>
          <button
            disabled={busy}
            onClick={() => action("DELETE", { id: i.id })}
          >
            Revoke
          </button>
        </div>
      ))}
      <h3>Members</h3>
    </div>
  );
}
