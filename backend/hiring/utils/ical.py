from datetime import timezone as tz

from django.conf import settings


def utc(value):
    return value.astimezone(tz.utc).strftime("%Y%m%dT%H%M%SZ")


def clean(text):
    return " ".join(text.split())


def escape(text):
    return clean(text).replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")


def fold(line):
    parts = [""]
    for char in line:
        if len((parts[-1] + char).encode()) > 75:
            parts.append(" ")
        parts[-1] += char
    return "\r\n".join(parts)


def calendar(events, method=None):
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TalentOrbit AI//Interviews//EN"]
    if method:
        lines.append("METHOD:" + method)
    else:
        lines.append("X-WR-CALNAME:TalentOrbit AI interviews")
    for item in events:
        cancelled = item.status == "Cancelled"
        title = item.title if method else item.title + " – " + item.candidate.name
        lines.extend(
            [
                "BEGIN:VEVENT",
                f"UID:hireflow-{item.pk}@localhost",
                "SEQUENCE:" + str(item.revision),
                "DTSTAMP:" + utc(item.updated),
                "DTSTART:" + utc(item.start),
                "DTEND:" + utc(item.end),
                "SUMMARY:" + escape(title),
                "LOCATION:" + escape(item.location),
                "STATUS:" + ("CANCELLED" if cancelled else "CONFIRMED"),
            ]
        )
        if method:
            lines += [
                "ORGANIZER:mailto:" + (settings.DEFAULT_FROM_EMAIL or "preview@example.invalid"),
                "ATTENDEE:mailto:" + item.candidate.email,
            ]
        lines.append("END:VEVENT")
    return "\r\n".join(map(fold, lines + ["END:VCALENDAR", ""]))
