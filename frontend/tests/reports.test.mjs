import test from "node:test";
import assert from "node:assert/strict";
import {
  dailyApplications,
  weeklyTotals,
  share,
} from "../src/analytics/utils.ts";
import { monthGrid, localDay } from "../src/interviews/calendar.ts";

test("UTC reporting fills missing days and separates adjacent weeks", () => {
  const days = dailyApplications({
    today: "2026-01-03",
    recent: [
      { applied: "2025-12-27", count: 2 },
      { applied: "2025-12-28", count: 4 },
      { applied: "2026-01-03", count: 1 },
    ],
  });
  assert.equal(days.length, 14);
  assert.equal(days[0].iso, "2025-12-21");
  assert.deepEqual(weeklyTotals(days), { current: 5, previous: 2, change: 3 });
  assert.equal(share(0, 0), 0);
  assert.equal(share(1, 3), 33.3);
});
test("month picker aligns weekdays and includes leap day in local time", () => {
  const days = monthGrid(new Date(2024, 1, 14));
  assert.equal(
    days.slice(0, 4).every((day) => day === null),
    true,
  );
  assert.equal(localDay(days[4]), "2024-02-01");
  assert.equal(localDay(days.at(-1)), "2024-02-29");
  assert.equal(monthGrid(new Date(2025, 1, 1)).filter(Boolean).length, 28);
});
