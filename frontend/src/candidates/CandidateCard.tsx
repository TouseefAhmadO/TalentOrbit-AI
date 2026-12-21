import { StagePicker } from "./StagePicker";
import {
  CalendarDays,
  GripVertical,
  FileText,
  MessageSquare,
} from "lucide-react";
import type { Profile } from "../shared/types";
import { Avatar, Skills, AppliedDate } from "./ProfileParts";

export function CandidateCard({
  candidate: p,
  jobTitle,
  onEdit,
  busy,
  onMove,
}: {
  candidate: Profile;
  busy: boolean;
  onMove: (id: number, stage: string) => void;
  jobTitle?: string;
  onEdit: (candidate: Profile) => void;
}) {
  return (
    <article
      className="card"
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", String(p.id))}
    >
      <button className="card-profile" onClick={() => onEdit(p)}>
        <span className="row">
          <Avatar person={p} />
          <span className="title">
            {p.name}
            <small>{jobTitle}</small>
          </span>
          <GripVertical className="right" aria-hidden="true" />
        </span>
        <Skills skills={p.skills} />
        <span className="date">
          <CalendarDays />
          <AppliedDate date={p.applied} />
          {p.summary && <FileText aria-label="Résumé summary available" />}
          {p.notes && <MessageSquare aria-label="Recruiter notes available" />}
        </span>
      </button>
      <StagePicker compact person={p} busy={busy} onMove={onMove} />
    </article>
  );
}
