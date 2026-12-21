import type { Stats } from "./types";

export function dailyApplications(data?: Stats) {
  const days = data
    ? Array.from({ length: 14 }, (_, i) => {
        const iso = new Date(Date.parse(data.today) + (i - 13) * 86400000)
          .toISOString()
          .slice(0, 10);
        return {
          iso,
          n: data.recent.find((r) => r.applied === iso)?.count || 0,
        };
      })
    : [];
  return days;
}

export function weeklyTotals(days: ReturnType<typeof dailyApplications>) {
  const sum = (items: typeof days) =>
    items.reduce((total, d) => total + d.n, 0);
  const current = sum(days.slice(-7)),
    previous = sum(days.slice(-14, -7));
  return { current, previous, change: current - previous };
}
export function share(n: number, total: number) {
  return total ? Math.round((1000 * n) / total) / 10 : 0;
}
