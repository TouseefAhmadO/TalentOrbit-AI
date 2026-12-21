import { useState, type ReactNode } from "react";
import type { Profile } from "../shared/types";

type Props = {
  items: Profile[];
  size: number;
  label: string;
  children: (person: Profile) => ReactNode;
};

export function ProfileBatch({ items, size, label, children }: Props) {
  const [limit, setLimit] = useState(size);
  const remaining = items.length - limit;
  return (
    <>
      {items.slice(0, limit).map(children)}
      {remaining > 0 && (
        <button
          className="show-more"
          aria-label={"Show more " + label}
          onClick={() => setLimit((value) => value + size)}
        >
          Show {Math.min(remaining, size)} more · {remaining} left
        </button>
      )}
    </>
  );
}
