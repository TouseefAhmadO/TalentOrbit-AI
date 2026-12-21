import type { Meeting } from "./types";

export const local = (d: Date) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
export const date = (s: string) =>
  new Date(s).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export const time = (s: string) =>
  new Date(s).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
export function calendar(m: Meeting, name: string) {
  const stamp = (s: string) =>
    new Date(s).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const clean = (s: string) =>
    s.replace(/[\\;,]/g, "\\$&").replace(/[\r\n]+/g, " ");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TalentOrbit AI//Interviews//EN",
    "BEGIN:VEVENT",
    "UID:hireflow-" + m.id + "@localhost",
    "DTSTAMP:" + stamp(new Date().toISOString()),
    "DTSTART:" + stamp(m.start),
    "DTEND:" + stamp(m.end),
    "SUMMARY:" + clean(m.title + " – " + name),
    "LOCATION:" + clean(m.location),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([lines.join("\r\n")], { type: "text/calendar" }),
  );
  link.download = "interview-" + m.id + ".ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function monthGrid(month: Date) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const length = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  return Array.from({ length: first.getDay() + length }, (_, i) =>
    i < first.getDay()
      ? null
      : new Date(first.getFullYear(), first.getMonth(), i - first.getDay() + 1),
  );
}
export function localDay(date: Date) {
  return local(date).slice(0, 10);
}
