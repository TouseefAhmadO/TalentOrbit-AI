import type { Profile } from "../shared/types";
import { colors, stages } from "./constants";

export function Avatar({ person }: { person: Profile }) {
  return (
    <b aria-hidden="true" className={"avatar c" + (person.id % 6)}>
      {person.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word[0])
        .join("")
        .toUpperCase()}
    </b>
  );
}
export function Skills({ skills }: { skills: string }) {
  const items = skills
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (!items.length) return null;
  return (
    <span className="tags" title={skills}>
      {items.slice(0, 2).map((item, index) => (
        <span key={index}>{item}</span>
      ))}
      {items.length > 2 && <span>+{items.length - 2}</span>}
    </span>
  );
}
export function StageBadge({ stage }: { stage: string }) {
  return (
    <span className="stage-badge" data-stage={stage}>
      <i style={{ background: colors[stages.indexOf(stage)] }} />
      {stage}
    </span>
  );
}
const applicationDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});
export function AppliedDate({ date }: { date: string }) {
  return (
    <time dateTime={date}>
      {applicationDate.format(new Date(date + "T00:00"))}
    </time>
  );
}
