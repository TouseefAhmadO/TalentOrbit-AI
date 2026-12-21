export type Meeting = {
  id: number;
  title: string;
  candidate: number;
  start: string;
  end: string;
  minutes: number;
  status: string;
  location: string;
  interviewer: string;
};

export type CalendarConnection = {
  configured: boolean;
  connected: boolean;
  checked?: string;
  problem?: boolean;
};

export type InterviewProps = {
  org: number;
  people: { id: number; name: string; job: number; email: string }[];
  jobs: { id: number; title: string }[];
};
