import { Modal } from "../shared/Modal";
import { LoadingRows } from "../shared/Skeleton";
import { CalendarSync, Copy, X } from "lucide-react";
import { useCalendarFeed } from "./useCalendarFeed";
import { useGoogleCalendar } from "./useGoogleCalendar";

function GoogleCalendar({ org }: { org: number }) {
  const { info, busy, error, act } = useGoogleCalendar(org);
  if (!info && !error)
    return <LoadingRows label="Loading Google Calendar" count={1} />;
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
  const {
    active,
    open,
    setOpen,
    link,
    show,
    error,
    setError,
    copied,
    copy,
    busy,
    change,
  } = useCalendarFeed(org);
  function close() {
    setOpen(false);
    show("");
    copy(false);
  }
  return (
    <>
      <button className="sync" onClick={() => setOpen(true)}>
        <CalendarSync />
        Calendar sync
      </button>
      {open && (
        <Modal label="Calendar sync" onDismiss={close}>
          <form onSubmit={(e) => e.preventDefault()}>
            <section>
              <h2>Calendar sync</h2>
              <button type="button" aria-label="Close calendar" onClick={close}>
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
                      setError("Select and copy the URL manually.");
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
        </Modal>
      )}
    </>
  );
}
