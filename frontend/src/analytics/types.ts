export type Props = {
  org: number;
  jobs: { id: number; title: string }[];
};
export type Stats = {
  total: number;
  upcoming: number;
  completed: number;
  stages: Record<string, number>;
  positions: { name: string; count: number }[];
  recent: { applied: string; count: number }[];
  today: string;
};
