import {
  BriefcaseBusiness,
  Search,
  ChevronDown,
  ArrowUpDown,
  SlidersHorizontal,
} from "lucide-react";
import { stages, sortOptions } from "./constants";
import type { FilterProps } from "./types";
export function Filters({ jobs, filters }: FilterProps) {
  const {
    job,
    stage,
    sort,
    query,
    setJobFilter,
    setStageFilter,
    setSort,
    setQuery,
  } = filters;
  return (
    <div className="tools">
      <label>
        <BriefcaseBusiness />
        <select
          aria-label="Position"
          value={job}
          onChange={(e) => setJobFilter(+e.target.value)}
        >
          <option value={0}>All positions</option>
          {jobs.map((j) => (
            <option value={j.id} key={j.id}>
              {j.title}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label className="search">
        <Search />
        <input
          type="search"
          aria-label="Search candidates"
          placeholder="Search candidates..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <label>
        <SlidersHorizontal />
        <select
          aria-label="Stage"
          value={stage}
          onChange={(e) => setStageFilter(e.target.value)}
        >
          <option value="">All stages</option>
          {stages.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label>
        <ArrowUpDown />
        <select
          aria-label="Sort"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          {sortOptions.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <ChevronDown />
      </label>
    </div>
  );
}
