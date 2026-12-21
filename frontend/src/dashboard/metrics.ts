import type { Profile } from "../shared/types";
import type { Meeting } from "../interviews/types";

function dayKey(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function dailyApplications(
  people: Profile[],
  days: number,
  today = new Date(),
) {
  const counts = new Map<string, number>();
  for (const { applied } of people)
    counts.set(applied, (counts.get(applied) ?? 0) + 1);
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - days + 1 + i,
    );
    return { date, count: counts.get(dayKey(date)) ?? 0 };
  });
}
export function upcoming(events: Meeting[], now = Date.now()) {
  return events
    .filter(
      (event) => event.status === "Scheduled" && Date.parse(event.end) > now,
    )
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start))
    .slice(0, 4);
}
