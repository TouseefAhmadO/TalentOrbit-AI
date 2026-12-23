import { useNavigation } from "../app/useNavigation";
import { Skeleton, WorkspaceSkeleton } from "../shared/Skeleton";
import "./workspace-loading.css";

export function WorkspaceLoading() {
  const { compact } = useNavigation();

  return (
    <>
      <header
        className="sidebar sidebar-placeholder"
        data-compact={compact}
        aria-hidden="true"
      >
        <div className="sidebar-placeholder-brand">
          <Skeleton width="150px" height={38} />
        </div>
        <div className="sidebar-placeholder-links">
          {Array.from({ length: 7 }, (_, index) => (
            <Skeleton key={index} height={32} />
          ))}
        </div>
        <div className="sidebar-placeholder-account">
          <Skeleton width="132px" height={34} />
        </div>
      </header>
      <div className="workspace-content">
        <div className="workspace-top" aria-hidden="true">
          <Skeleton width="min(150px, 40%)" height={36} />
        </div>
        <WorkspaceSkeleton page="Dashboard" />
      </div>
    </>
  );
}
