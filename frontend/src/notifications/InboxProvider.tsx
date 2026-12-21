import { createContext, useContext, type ReactNode } from "react";
import { useInbox } from "./useInbox";

const InboxContext = createContext<ReturnType<typeof useInbox> | null>(null);
export function InboxProvider({
  org,
  children,
}: {
  org: number;
  children: ReactNode;
}) {
  const value = useInbox(org);
  return (
    <InboxContext.Provider value={value}>{children}</InboxContext.Provider>
  );
}
export function useWorkspaceInbox() {
  const value = useContext(InboxContext);
  if (!value) throw new Error("InboxProvider is missing");
  return value;
}
