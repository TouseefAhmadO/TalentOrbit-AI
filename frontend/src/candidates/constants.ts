import type { Profile } from "../shared/types";

export const stages = [
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Hired",
  "Rejected",
];
export const colors = [
  "#6086ec",
  "#9861de",
  "#e79a2c",
  "#ed749c",
  "#24af88",
  "#9a9ca8",
];
export const blank: Profile = {
  id: 0,
  name: "",
  job: 0,
  stage: "Applied",
  email: "",
  skills: "",
  notes: "",
  summary: "",
  applied: "",
};

export const sortOptions = ["Newest", "Oldest", "Name"] as const;
