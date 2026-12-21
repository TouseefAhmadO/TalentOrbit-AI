import { type FormEvent, useEffect, useMemo, useState } from "react";
import { blank } from "../candidates/constants";
import { selectCandidates } from "../candidates/pipeline";
import { useFilters } from "../candidates/useFilters";
import type { Job, Member, Profile } from "../shared/types";
import { useAction } from "../shared/useAction";
import { formValues, upsertById } from "../shared/utils";
import { recruitingApi } from "./api";
import type { Page } from "./types";

export function useRecruiting(org: number) {
  const filters = useFilters();
  const { job, stage, sort, query } = filters;
  const service = useMemo(() => recruitingApi(org), [org]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [team, setTeam] = useState<Member[] | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]),
    [people, setPeople] = useState<Profile[]>([]),
    [page, setPage] = useState<Page>("Dashboard"),
    [draft, setDraft] = useState<Profile | null>(null),
    [opening, setJobDialogOpen] = useState(false);
  const { busy, error, setError, run } = useAction();
  useEffect(() => {
    service
      .load()
      .then(([jobs, people]) => {
        setJobs(jobs);
        setPeople(people);
      })
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [service, attempt]);
  function retry() {
    setLoadError("");
    setLoading(true);
    setAttempt((value) => value + 1);
  }
  const roles = useMemo(
    () => new Map(jobs.map((job) => [job.id, job.title])),
    [jobs],
  );
  const showJobs = page === "Jobs",
    board = page === "Pipeline";

  const list = useMemo(
    () =>
      selectCandidates(people, jobs, {
        job,
        stage,
        sort,
        query,
        board,
      }),
    [people, jobs, job, stage, sort, query, board],
  );
  function go(next: Page, id = 0, stageFilter = "") {
    window.scrollTo(0, 0);
    setPage(next);
    filters.reset(id);
    if (next === "Dashboard") filters.setSort("Newest");
    filters.setStageFilter(stageFilter);
    setError("");
  }
  function open(p: Profile) {
    setDraft(p);
    setError("");
  }
  function close() {
    if (!busy) {
      setDraft(null);
      setJobDialogOpen(false);
      setError("");
    }
  }
  function update(p: Profile) {
    setPeople((old) => upsertById(old, p));
  }
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = formValues(e.currentTarget);
    run(async () => {
      if (opening) {
        const j = await service.createJob(data);
        setJobs((old) => [...old, j]);
        setJobDialogOpen(false);
      } else if (draft) {
        const p = await service.saveProfile(draft.id, data);
        update(p);
        setDraft(null);
        if (!draft.id) {
          filters.reset();
          filters.setSort("Newest");
        }
      }
    });
  }
  const add = (s = "Applied") =>
    open({ ...blank, stage: s, job: job || jobs[0]?.id });

  function loadTeam() {
    if (loadingTeam) return;
    setLoadingTeam(true);
    return run(async () => setTeam(await service.members())).finally(() =>
      setLoadingTeam(false),
    );
  }
  function moveCandidate(id: number, stage: string) {
    if (busy || !people.some((person) => person.id === id)) return;
    return run(async () => update(await service.saveProfile(id, { stage })));
  }
  return {
    loading,
    loadError,
    retry,
    team,
    setTeam,
    jobs,
    people,
    page,
    go,
    error,
    busy,
    run,
    loadTeam,
    loadingTeam,
    opening,
    draft,
    save,
    close,
    roles,
    moveCandidate,
    add,
    open,
    setJobDialogOpen,
    board,
    showJobs,
    list,
    filters,
  };
}
