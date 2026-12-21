import { ArrowRightLeft } from "lucide-react";
import type { Profile } from "../shared/types";
import { StageBadge } from "./ProfileParts";
import { stages } from "./constants";

type Props = {
  person: Profile;
  compact?: boolean;
  busy: boolean;
  onMove: (id: number, stage: string) => void;
};
export function StagePicker({ person, compact, busy, onMove }: Props) {
  return (
    <label className="stage-picker" title="Change stage">
      {compact ? (
        <span className="move-icon">
          <ArrowRightLeft />
        </span>
      ) : (
        <StageBadge stage={person.stage} />
      )}
      <select
        value={person.stage}
        aria-label={"Stage for " + person.name}
        disabled={busy}
        onChange={(event) => onMove(person.id, event.target.value)}
      >
        {stages.map((stage) => (
          <option key={stage}>{stage}</option>
        ))}
      </select>
    </label>
  );
}
