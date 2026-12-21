import {
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  UsersRound,
} from "lucide-react";
import { Brand } from "../shared/Brand";
import { sections } from "./constants";
import type { NavigationProps } from "./types";
import { useNavigation } from "./useNavigation";

const teamSection = { label: "Team", icon: UsersRound } as const;

export function Navigation(props: NavigationProps) {
  const { page, user, viewingTeam, busy, onSelect, onTeam, onLogout } = props;
  const { compact, toggleCompact } = useNavigation();
  const links = user.role === "Admin" ? [...sections, teamSection] : sections;
  const current = viewingTeam ? "Team" : page;
  const Toggle = compact ? PanelLeftOpen : PanelLeftClose;
  return (
    <header className="sidebar" data-compact={compact}>
      <Brand />
      <nav aria-label="Recruiting">
        <div className="nav-caption">Workspace</div>
        {links.map(({ label, icon: Icon }) => (
          <button
            key={label}
            aria-label={label}
            title={label}
            aria-current={current === label ? "page" : undefined}
            onClick={() => (label === "Team" ? onTeam() : onSelect(label))}
          >
            <Icon />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <button
        className="rail-toggle"
        aria-label={compact ? "Expand sidebar" : "Collapse sidebar"}
        onClick={toggleCompact}
      >
        <Toggle />
        <span>Collapse sidebar</span>
      </button>
      <div className="account-row">
        <b className="avatar">{user.name.slice(0, 1).toUpperCase()}</b>
        <div>
          {user.name}
          <small>{user.role}</small>
        </div>
        <button
          title="Sign out"
          aria-label="Sign out"
          disabled={busy}
          onClick={onLogout}
        >
          <LogOut />
        </button>
      </div>
    </header>
  );
}
