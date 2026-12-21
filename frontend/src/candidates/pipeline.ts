import type { Job, Profile } from "../shared/types";
import type { CandidateFilters } from "./types";

export function selectCandidates(
  people: Profile[],
  jobs: Job[],
  filters: CandidateFilters,
) {
  const { job, stage, sort, query, board } = filters;
  const search = query.trim().toLowerCase();
  const roles = search && new Map(jobs.map((j) => [j.id, j.title]));
  return people
    .filter(
      (p) =>
        (!board || stage || p.stage !== "Rejected") &&
        (!job || p.job === job) &&
        (!stage || p.stage === stage) &&
        (!roles ||
          [p.name, p.skills, p.email, roles.get(p.job)]
            .join(" ")
            .toLowerCase()
            .includes(search)),
    )
    .sort((a, b) =>
      sort === "Name"
        ? a.name.localeCompare(b.name)
        : (sort === "Newest" ? 1 : -1) *
          (b.applied.localeCompare(a.applied) || b.id - a.id),
    );
}
