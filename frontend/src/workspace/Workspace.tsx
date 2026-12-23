import { WorkspaceLoading } from "./WorkspaceLoading";
import { ThemeToggle } from "../shared/ThemeToggle";
import { Building2, Plus } from "lucide-react";
import { SessionLoader } from "../auth/SessionLoader";
import { useSignOut } from "../auth/useSignOut";
import type { Member, Org } from "../shared/types";
import { useWorkspace } from "./useWorkspace";

export function Workspace({
  user,
  children,
}: {
  user: Member;
  children: (org: Org, switcher: React.ReactNode) => React.ReactNode;
}) {
  const {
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
  } = useWorkspace(user);
  const { signingOut, signOut } = useSignOut();
  if (signingOut) return <SessionLoader label="Signing out" />;
  if (!ready) return <WorkspaceLoading />;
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
        <button onClick={() => setCurrent(undefined)}>
          <Plus />
          Create or join
        </button>
      </div>,
    );
  return (
    <main className="onboard">
      <section>
        <h1>Organizations</h1>
        <ThemeToggle />
        <button onClick={() => signOut().catch((e) => setError(e.message))}>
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
            onChange={(e) => setToken(e.target.value)}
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
