import { Modal } from "../shared/Modal";
import { LoadingRows, Skeleton } from "../shared/Skeleton";
import { Bell, Mail, X } from "lucide-react";
import { useWorkspaceInbox } from "./InboxProvider";

export function InboxButton() {
  const { inbox, open, setOpen, error, load } = useWorkspaceInbox();
  return (
    <>
      <button
        className="bell"
        title="Notifications"
        aria-label={"Notifications, " + (inbox?.unread || 0) + " unread"}
        onClick={() => {
          setOpen(true);
          load();
        }}
      >
        <Bell />
        {!!inbox?.unread && <b>{inbox.unread}</b>}
      </button>
      {open && (
        <Modal
          label="Notifications"
          className="notices"
          onDismiss={() => setOpen(false)}
        >
          <aside>
            {" "}
            <section>
              <h2>Notifications</h2>
              <button
                aria-label="Close notifications"
                onClick={() => setOpen(false)}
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
            {!inbox && !error && <LoadingRows label="Loading notifications" />}
            {inbox && !error && !inbox.items.length && (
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
        </Modal>
      )}
    </>
  );
}
export function MailStatus() {
  const { inbox, error } = useWorkspaceInbox();
  const live = error ? null : inbox?.live;
  return (
    <div className="mailstatus">
      <Mail />
      {live === undefined ? (
        <Skeleton width="160px" />
      ) : live === null ? (
        "Email settings unavailable"
      ) : live ? (
        "Automatic candidate email enabled · SMTP"
      ) : (
        "Email preview only · Open the bell to review messages. No external delivery."
      )}
    </div>
  );
}
