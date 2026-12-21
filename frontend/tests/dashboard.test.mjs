import test from "node:test";
import assert from "node:assert/strict";
import { dailyApplications, upcoming } from "../src/dashboard/metrics.ts";
test("application series fills gaps and counts local dates across a year boundary", () => {
  const records = ["2025-12-29", "2025-12-31", "2025-12-31", "2026-01-02"].map(
    (applied) => ({ applied }),
  );
  assert.deepEqual(
    dailyApplications(records, 3, new Date(2026, 0, 1)).map((d) => d.count),
    [0, 2, 0],
  );
});
test("schedule includes ongoing interviews, hides cancelled or ended ones and shows the nearest four", () => {
  const events = [6, 5, 4, 3, 2, 1, 0].map((n) => ({
    start: new Date(n * 1000).toISOString(),
    end: new Date(n * 1000 + 1000).toISOString(),
    status: n === 2 ? "Cancelled" : "Scheduled",
    id: n,
  }));
  assert.deepEqual(
    upcoming(events, 1500).map((event) => event.id),
    [1, 3, 4, 5],
  );
  assert.equal(events[0].id, 6);
});
