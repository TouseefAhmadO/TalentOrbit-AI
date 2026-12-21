import { LoadingRows } from "../shared/Skeleton";
import { Copy } from "lucide-react";
import type { Org } from "../shared/types";
import { formValues } from "../shared/utils";
import { useInvitations } from "./useInvitations";

export function Invitations({ org }: { org: Org }) {
  const { pending, link, error, setError, copied, copy, busy, action } =
    useInvitations(org);
  return (
    <div className="invite">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          action("PATCH", formValues(e.currentTarget));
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
          action("POST", formValues(e.currentTarget));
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
                setError("Select the link and copy it manually.");
              }
            }}
          >
            <Copy />
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {!pending && !error && (
        <LoadingRows label="Loading invitations" count={1} />
      )}
      {pending && pending.length > 0 && <h3>Pending invitations</h3>}
      {pending?.map((i) => (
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
