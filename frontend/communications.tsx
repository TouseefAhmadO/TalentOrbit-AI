import { useEffect, useState } from "react";
import { Bell, CalendarSync, Copy, X, Mail } from "lucide-react";
import { api } from "./auth";
type Notice = {
  id: number;
  subject: string;
  body: string;
  recipient: string;
  state: string;
  created: string;
  unread: boolean;
};
type Inbox = { items: Notice[]; unread: number; live: boolean };
export function InboxButton({ org }: { org: number }) {
  const [inbox, set] = useState<Inbox>(),
    [open, toggle] = useState(false),
    [error, warn] = useState("");
  async function load(id?: number | string) {
    try {
      set(
        await api(
          "notifications",
          id ? "PATCH" : "GET",
          id ? { id } : undefined,
          org,
        ),
      );
      warn("");
    } catch (e) {
      warn((e as Error).message);
    }
  }
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") load();
    };
    refresh();
    const interval = setInterval(refresh, 30000);
    window.addEventListener("interview-change", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(interval);
      window.removeEventListener("interview-change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [org]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  return (
    <>
      <button
        className="bell"
        title="Notifications"
        aria-label={"Notifications, " + (inbox?.unread || 0) + " unread"}
        onClick={() => {
          toggle(true);
          load();
        }}
      >
        <Bell />
        {!!inbox?.unread && <b>{inbox.unread}</b>}
      </button>
      {open && (
        <div
          className="overlay notices"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) toggle(false);
          }}
        >
          <aside role="dialog" aria-label="Notifications">
            <section>
              <h2>Notifications</h2>
              <button
                aria-label="Close notifications"
                onClick={() => toggle(false)}
              >
                <X />
              </button>
            </section>
            <section>
              <small>{inbox?.unread || 0} unread</small>
              <button disabled={!inbox?.unread} onClick={() => load("all")}>
                Mark all read
              </button>
            </section>
            {error && <p role="alert">{error}</p>}
            {!inbox?.items.length && (
              <div className="empty">
                <Bell />
                <h3>You're all caught up</h3>
                <p>Interview updates and reminders will appear here.</p>
              </div>
            )}
            {inbox?.items.map((n) => (
              <details
                key={n.id}
                className={n.unread ? "new" : ""}
                onToggle={(e) => {
                  if (e.currentTarget.open && n.unread) load(n.id);
                }}
              >
                <summary>
                  {n.subject}
                  <small>
                    {new Date(n.created).toLocaleString()} · {n.state}
                  </small>
                </summary>
                {n.state !== "In-app only" && (
                  <small>
                    {n.state === "Preview"
                      ? "Preview only · no email sent"
                      : "To"}{" "}
                    · {n.recipient}
                  </small>
                )}
                <p>{n.body}</p>
              </details>
            ))}
          </aside>
        </div>
      )}
    </>
  );
}
function GoogleCalendar({ org }: { org: number }) {
  type State = {
    configured: boolean;
    connected: boolean;
    checked?: string;
    problem?: boolean;
  };
  const [info, set] = useState<State>(),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  async function act(method: string) {
    wait(true);
    warn("");
    try {
      const response = await api("google", method, undefined, org);
      if (response.url) {
        location.assign(response.url);
        return;
      }
      set(response);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    act("GET");
  }, [org]);
  return (
    <div className="google-sync">
      <h3>Google Calendar</h3>
      <p>
        {info?.connected
          ? "Your upcoming hosted interviews sync to a dedicated TalentOrbit AI calendar."
          : "Connect to add your upcoming interviews to a dedicated calendar. TalentOrbit AI sends candidate names, titles, times and locations to Google."}
      </p>
      {info && !info.configured && (
        <small>
          Google OAuth is not configured. Private subscriptions are available
          below.
        </small>
      )}
      {info?.problem && (
        <p role="alert">Sync failed. Retry or reconnect your Google account.</p>
      )}
      {info?.checked && (
        <small>Last check: {new Date(info.checked).toLocaleString()}</small>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="row">
        {info?.configured && (
          <button
            type="button"
            className="primary"
            disabled={busy}
            onClick={() => act("POST")}
          >
            {busy
              ? "Working…"
              : info.connected
                ? "Sync now"
                : "Connect Google Calendar"}
          </button>
        )}
        {info?.connected && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              confirm(
                "Stop syncing and remove the stored token? Existing Google events remain.",
              ) && act("DELETE")
            }
          >
            Disconnect
          </button>
        )}
      </div>
    </div>
  );
}
export function CalendarSettings({ org }: { org: number }) {
  const [active, set] = useState(false),
    [open, toggle] = useState(false),
    [link, show] = useState(""),
    [error, warn] = useState(""),
    [copied, copy] = useState(false),
    [busy, wait] = useState(false);
  async function change(method: string) {
    wait(true);
    warn("");
    try {
      const r = await api("calendar", method, undefined, org);
      set(Boolean(r.path || r.active));
      show(r.path ? location.origin + r.path : "");
      copy(false);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    change("GET");
  }, [org]);
  return (
    <>
      <button className="sync" onClick={() => toggle(true)}>
        <CalendarSync />
        Calendar sync
      </button>
      {open && (
        <div className="overlay">
          <form role="dialog" onSubmit={(e) => e.preventDefault()}>
            <section>
              <h2>Calendar sync</h2>
              <button
                type="button"
                aria-label="Close calendar"
                onClick={() => {
                  toggle(false);
                  show("");
                  copy(false);
                }}
              >
                <X />
              </button>
            </section>
            <GoogleCalendar org={org} />
            <h3>Private subscription</h3>
            <p>
              Subscribe by URL in a calendar app to see your interviews. Updates
              flow from TalentOrbit AI on your calendar’s refresh schedule.
            </p>
            <p>
              Anyone with this private link can see event details. Only the
              latest link works. Save it before closing.
            </p>
            {["127.0.0.1", "localhost"].includes(location.hostname) && (
              <p className="localhint">
                Local preview · Only apps on this computer can reach this feed.
                Cloud calendars need a reachable HTTPS server.
              </p>
            )}
            {link && (
              <>
                <input
                  aria-label="Private calendar URL"
                  value={link}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(link);
                      copy(true);
                    } catch {
                      warn("Select and copy the URL manually.");
                    }
                  }}
                >
                  <Copy />
                  {copied ? "Copied" : "Copy private link"}
                </button>
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <footer>
              {active && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    confirm("Revoke your current link?") && change("DELETE")
                  }
                >
                  Revoke
                </button>
              )}
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={() => {
                  if (
                    !active ||
                    confirm(
                      "Replace the current link? Existing subscriptions will stop updating.",
                    )
                  )
                    change("POST");
                }}
              >
                {active ? "Replace link" : "Create private link"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </>
  );
}
export function MailStatus({ org }: { org: number }) {
  const [live, set] = useState<boolean>();
  useEffect(() => {
    api("notifications", "GET", undefined, org)
      .then((r) => set(r.live))
      .catch(() => set(undefined));
  }, [org]);
  return (
    <div className="mailstatus">
      <Mail />
      {live === undefined
        ? "Checking email settings…"
        : live
          ? "Automatic candidate email enabled · SMTP"
          : "Email preview only · Open the bell to review messages. No external delivery."}
    </div>
  );
}
