import { api } from "../shared/client";
import type { Member, Org } from "../shared/types";
import { Invitations } from "./Invitations";

type Props = {
  org: Org;
  team: Member[];
  busy: boolean;
  warning: React.ReactNode;
  onBack: () => void;
  setTeam: (members: Member[]) => void;
  run: (action: () => Promise<void>) => Promise<void>;
};
export function TeamAccess({
  org,
  team,
  busy,
  warning,
  onBack,
  setTeam,
  run,
}: Props) {
  return (
    <main>
      <section>
        <h1>Team access</h1>
        <button onClick={onBack}>Back to pipeline</button>
      </section>
      {warning}
      <p>
        Admins can manage all candidates, create jobs and change team roles.
      </p>
      <Invitations org={org} />
      {team.map((member) => (
        <div className="member" key={member.id}>
          <div>
            {member.name}
            <small>{member.email}</small>
          </div>
          <select
            aria-label={"Role for " + member.name}
            disabled={member.locked || busy}
            value={member.role}
            onChange={(e) => {
              const role = e.target.value;
              if (
                window.confirm("Change " + member.email + " to " + role + "?")
              )
                run(async () =>
                  setTeam(
                    await api<Member[]>(
                      "team",
                      "PATCH",
                      { id: member.id, role },
                      org.id,
                    ),
                  ),
                );
            }}
          >
            <option>Recruiter</option>
            <option>Admin</option>
          </select>
          {!member.locked && (
            <button
              disabled={busy}
              onClick={() => {
                if (
                  confirm("Remove " + member.email + " from this organization?")
                )
                  run(async () =>
                    setTeam(
                      await api<Member[]>(
                        "team",
                        "DELETE",
                        { id: member.id },
                        org.id,
                      ),
                    ),
                  );
              }}
            >
              Remove
            </button>
          )}
        </div>
      ))}
    </main>
  );
}
