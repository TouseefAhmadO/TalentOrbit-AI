import type { Job } from "../shared/types";
import type { useFilters } from "./useFilters";

export type CandidateFilters = {
  job: number;
  stage: string;
  sort: string;
  query: string;
  board: boolean;
};
export type FilterProps = {
  jobs: Job[];
  filters: ReturnType<typeof useFilters>;
};
