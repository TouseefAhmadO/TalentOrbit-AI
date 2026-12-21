import type { Member } from "../shared/types";
import type { sections } from "./constants";

export type Page = (typeof sections)[number]["label"];
export type NavigationProps = {
  page: Page;
  user: Member;
  viewingTeam: boolean;
  busy: boolean;
  onSelect: (page: Page) => void;
  onTeam: () => void;
  onLogout: () => void;
};

export type Fields = Record<string, FormDataEntryValue>;
