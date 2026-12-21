import { BriefcaseBusiness, ChevronRight, MapPin } from "lucide-react";
import type { Job, Profile } from "../shared/types";

export function JobGrid({
  jobs,
  people,
  onSelect,
}: {
  jobs: Job[];
  people: Profile[];
  onSelect: (id: number) => void;
}) {
  const counts = new Map<number, number>();
  for (const person of people)
    counts.set(person.job, (counts.get(person.job) ?? 0) + 1);
  return (
    <div className="jobs">
      {jobs.map((j) => (
        <button className="card" key={j.id} onClick={() => onSelect(j.id)}>
          <BriefcaseBusiness />
          <h3>{j.title}</h3>
          <small className="row">
            <MapPin />
            {j.location}
          </small>
          <p>
            {counts.get(j.id) ?? 0} candidates <ChevronRight />
          </p>
        </button>
      ))}
    </div>
  );
}
