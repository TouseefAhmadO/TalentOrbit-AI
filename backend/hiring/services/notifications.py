from datetime import timedelta
from datetime import timezone as tz
from email.mime.text import MIMEText

from django.conf import settings
from django.core.mail import EmailMessage
from django.db import transaction
from django.utils import timezone

from hiring.constants import MAX_EMAIL_ATTEMPTS
from hiring.models import Interview, Notice
from hiring.utils.ical import calendar, clean


def live(org):
    return bool(
        str(org) in settings.MAIL_ORGS
        and settings.EMAIL_HOST
        and settings.DEFAULT_FROM_EMAIL
        and (not settings.CLOUD or (settings.EMAIL_HOST_USER and settings.EMAIL_HOST_PASSWORD))
    )


def notify(item, kind):
    person = item.candidate
    job = person.job
    is_live = live(job.org_id)
    state = "Queued" if is_live else "Preview"
    if kind == "Completed":
        state = "In-app only"
    method = "CANCEL" if kind == "Cancelled" else "REQUEST"
    when = item.start.astimezone(tz.utc).strftime("%a, %d %b %Y at %H:%M UTC")
    location = (
        "" if kind == "Cancelled" else "\nLocation: " + (clean(item.location) or "To be confirmed")
    )
    subject = clean(f"{kind} · {item.title} · {job.org.name}")
    body = (
        f"Hello {clean(person.name)},\n\n{clean(job.title)} — {clean(item.title)}\n"
        f"{kind}: {when} ({item.minutes} minutes){location}\n\n"
        f"Interviewer: {clean(item.host.first_name) or 'Hiring team'}\n{clean(job.org.name)}"
    )
    event = calendar([item], method) if kind in ("Scheduled", "Rescheduled", "Cancelled") else ""
    Notice.objects.get_or_create(
        meeting=item,
        revision=item.revision,
        kind=kind,
        defaults=dict(
            state=state,
            due=timezone.now(),
            subject=subject,
            body=body,
            recipient=person.email,
            event=event,
        ),
    )


def reminders():
    now = timezone.now()
    for minutes, label in [(1440, "24-hour reminder"), (60, "1-hour reminder")]:
        boundary = now + timedelta(minutes=minutes)
        rows = Interview.objects.filter(
            status="Scheduled",
            start__gt=now,
            start__lte=boundary,
            updated__lte=boundary - timedelta(minutes=minutes),
        ).select_related("candidate__job__org", "host")
        for item in rows:
            if item.updated <= item.start - timedelta(minutes=minutes) and (
                minutes == 60 or item.start > now + timedelta(hours=1)
            ):
                notify(item, label)


@transaction.atomic
def deliver_one(meeting_id=None):
    now = timezone.now()
    pending = (
        Notice.objects.select_for_update(skip_locked=True)
        .filter(state="Queued", due__lte=now)
        .order_by("pk")
    )
    row = (pending.filter(meeting_id=meeting_id) if meeting_id else pending).first()
    if not row:
        return False
    item = row.meeting
    if (
        row.revision != item.revision
        or row.recipient != item.candidate.email
        or (item.start <= now and row.kind != "Cancelled")
    ):
        row.state = "Superseded"
    elif not live(item.candidate.job.org_id):
        row.state = "Preview"
    else:
        row.attempts += 1
        try:
            message = EmailMessage(row.subject, row.body, to=[row.recipient])
            if row.event:
                attachment = MIMEText(row.event, "calendar", "utf-8")
                attachment.set_param("method", "CANCEL" if row.kind == "Cancelled" else "REQUEST")
                attachment.add_header("Content-Disposition", "attachment", filename="interview.ics")
                message.attach(attachment)
            if message.send() != 1:
                raise OSError("Not accepted")
            row.state = "Sent"
        except Exception:
            row.state = "Failed" if row.attempts >= MAX_EMAIL_ATTEMPTS else "Queued"
            row.due = now + timedelta(minutes=2**row.attempts)
    row.save(update_fields=["state", "attempts", "due"])
    return True
