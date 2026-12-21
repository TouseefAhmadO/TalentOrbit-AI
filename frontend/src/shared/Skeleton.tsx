import type { ReactNode } from "react";
import "./skeleton.css";

export function Skeleton({
  width = "100%",
  height = 14,
}: {
  width?: string;
  height?: number;
}) {
  return (
    <span className="skeleton" aria-hidden="true" style={{ width, height }} />
  );
}

export function LoadingBlock({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-label={label} className="loading-block">
      {children}
    </div>
  );
}

function PreviewCard() {
  return (
    <div className="placeholder-card">
      <div className="row">
        <Skeleton width="36px" height={36} />
        <Skeleton width="55%" />
      </div>
      <Skeleton width="80%" height={11} />
      <Skeleton width="48%" height={11} />
    </div>
  );
}

export function LoadingRows({
  label,
  count = 3,
}: {
  label: string;
  count?: number;
}) {
  return (
    <LoadingBlock label={label}>
      {Array.from({ length: count }, (_, i) => (
        <PreviewCard key={i} />
      ))}
    </LoadingBlock>
  );
}

export function WorkspaceSkeleton({ page }: { page: string }) {
  const board = page === "Pipeline";
  if (page === "Dashboard")
    return (
      <main className="overview">
        <LoadingBlock label="Loading Dashboard">
          <Skeleton width="40%" height={40} />
          <div className="overview-stats">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} height={142} />
            ))}
          </div>
          <div className="overview-grid">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} height={300} />
            ))}
          </div>
        </LoadingBlock>
      </main>
    );
  if (page === "Candidates")
    return (
      <main>
        <Skeleton width="36%" height={38} />
        <LoadingRows count={6} label="Loading Candidates" />
      </main>
    );
  return (
    <main>
      <LoadingBlock label={"Loading " + page}>
        <section>
          <Skeleton width="min(42%,230px)" height={34} />
          <Skeleton width="min(32%,155px)" height={42} />
        </section>
        <Skeleton width="min(65%,360px)" />
        {board && (
          <div className="tools">
            <Skeleton width="30%" height={40} />
            <Skeleton width="40%" height={40} />
          </div>
        )}
        <div className={board ? "board" : "list"}>
          {Array.from({ length: board ? 5 : 6 }, (_, i) =>
            board ? (
              <div className="lane" key={i}>
                <div className="lanehead">
                  <Skeleton width="54%" />
                </div>
                <PreviewCard />
                <PreviewCard />
              </div>
            ) : (
              <PreviewCard key={i} />
            ),
          )}
        </div>
      </LoadingBlock>
    </main>
  );
}

export function AnalyticsSkeleton() {
  return (
    <LoadingBlock label="Loading analytics">
      <div className="metrics">
        {Array.from({ length: 4 }, (_, i) => (
          <PreviewCard key={i} />
        ))}
      </div>
      <div className="placeholder-card">
        <Skeleton width="35%" />
        <Skeleton height={140} />
      </div>
      <div className="charts">
        <PreviewCard />
        <PreviewCard />
      </div>
    </LoadingBlock>
  );
}
