import { ChevronLeft, ChevronRight } from "lucide-react";

import { localDay, monthGrid } from "./calendar";
import type { Meeting } from "./types";

type Props = {
  month: Date;
  setMonth: (value: Date) => void;
  events: Meeting[];
  selected: string;
  onSelect: (day: string) => void;
};
export function MonthPicker({
  month,
  setMonth,
  events,
  selected,
  onSelect,
}: Props) {
  const today = localDay(new Date());
  const counts = new Map<string, number>();
  for (const event of events) {
    const key = localDay(new Date(event.start));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  function shift(step: number) {
    setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1));
    onSelect("");
  }
  return (
    <aside className="overview-panel month-picker">
      <section>
        <h2>
          {month.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric",
          })}
        </h2>
        <div className="row">
          <button aria-label="Previous month" onClick={() => shift(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next month" onClick={() => shift(1)}>
            <ChevronRight />
          </button>
        </div>
      </section>
      <div className="day-grid">
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
          <span key={day}>{day}</span>
        ))}
        {monthGrid(month).map((date, i) => {
          if (!date) return <span key={i} />;
          const key = localDay(date),
            count = counts.get(key) ?? 0;
          return (
            <button
              key={key}
              aria-current={key === today ? "date" : undefined}
              aria-pressed={selected === key}
              aria-label={key + ", " + count + " interviews"}
              onClick={() => onSelect(selected === key ? "" : key)}
            >
              {date.getDate()}
              {count > 0 && <i />}
            </button>
          );
        })}
      </div>
      <section>
        <button
          onClick={() => {
            setMonth(new Date());
            onSelect(today);
          }}
        >
          Today
        </button>
        <button onClick={() => onSelect("")} disabled={!selected}>
          All dates
        </button>
      </section>
    </aside>
  );
}
