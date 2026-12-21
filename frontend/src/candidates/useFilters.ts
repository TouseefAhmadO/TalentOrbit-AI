import { useState } from "react";
export function useFilters() {
  const [job, setJobFilter] = useState(0),
    [query, setQuery] = useState(""),
    [sort, setSort] = useState("Newest"),
    [stage, setStageFilter] = useState("");
  function reset(position = 0) {
    setJobFilter(position);
    setQuery("");
    setStageFilter("");
  }
  return {
    job,
    query,
    sort,
    stage,
    setJobFilter,
    setQuery,
    setSort,
    setStageFilter,
    reset,
  };
}
