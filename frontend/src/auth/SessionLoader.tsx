import { Brand } from "../shared/Brand";
import { Skeleton } from "../shared/Skeleton";

export function SessionLoader({ label }: { label: string }) {
  return (
    <div className="loading" role="status" aria-label={label}>
      <Brand />
      <Skeleton width="180px" height={5} />
      <span>{label}…</span>
    </div>
  );
}
