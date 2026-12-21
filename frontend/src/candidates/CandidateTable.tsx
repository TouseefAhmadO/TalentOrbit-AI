import { ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { useState } from "react";
import type { useRecruiting } from "../app/useRecruiting";
import { Avatar, Skills, AppliedDate } from "./ProfileParts";
import { StagePicker } from "./StagePicker";

const pageSize = 10;
export function CandidateTable({
  state,
}: {
  state: ReturnType<typeof useRecruiting>;
}) {
  const { list, roles, open, moveCandidate, busy } = state;
  const [index, setIndex] = useState(0);
  const page = Math.min(
    index,
    Math.max(0, Math.ceil(list.length / pageSize) - 1),
  );
  const start = page * pageSize;
  if (!list.length) return <div className="empty">No matching candidates</div>;
  return (
    <div className="directory">
      <table aria-label="Candidate directory">
        <thead>
          <tr>
            {[
              "Candidate",
              "Position",
              "Stage",
              "Skills",
              "Applied",
              "Edit",
            ].map((label) => (
              <th key={label} scope="col">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {list.slice(start, start + pageSize).map((p) => (
            <tr key={p.id}>
              <td>
                <button onClick={() => open(p)}>
                  <Avatar person={p} />
                  <span>
                    {p.name}
                    <small>{p.email}</small>
                  </span>
                </button>
              </td>
              <td>{roles.get(p.job)}</td>
              <td>
                <StagePicker person={p} busy={busy} onMove={moveCandidate} />
              </td>
              <td>
                <Skills skills={p.skills} />
                {!p.skills.trim() && "—"}
              </td>
              <td>
                <AppliedDate date={p.applied} />
              </td>
              <td>
                <button onClick={() => open(p)} aria-label={"Edit " + p.name}>
                  <Pencil />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="directory-pages">
        {start + 1}–{Math.min(start + pageSize, list.length)} of {list.length}
        <button
          disabled={!page}
          aria-label="Previous page"
          onClick={() => setIndex(page - 1)}
        >
          <ChevronLeft />
        </button>
        <button
          disabled={start + pageSize >= list.length}
          aria-label="Next page"
          onClick={() => setIndex(page + 1)}
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
