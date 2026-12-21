export type Member = {
  id: number;
  name: string;
  email: string;
  role: "Admin" | "Recruiter";
  locked?: boolean;
};
export type Org = { id: number; name: string; role: Member["role"] };
export type Job = { id: number; title: string; location: string };
export type Profile = {
  id: number;
  name: string;
  job: number;
  stage: string;
  email: string;
  skills: string;
  notes: string;
  summary: string;
  applied: string;
};
export type RunAction = (task: () => Promise<void>) => Promise<void>;

export type Session = { access: string; user: Member };
