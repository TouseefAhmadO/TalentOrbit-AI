import { api } from "../shared/client";
import type { Job, Member, Profile } from "../shared/types";
import type { Fields } from "./types";

export function recruitingApi(org: number) {
  return {
    load: () =>
      Promise.all([
        api<Job[]>("jobs", "GET", undefined, org),
        api<Profile[]>("candidates", "GET", undefined, org),
      ]),
    members: () => api<Member[]>("team", "GET", undefined, org),
    createJob: (fields: Fields) => api<Job>("jobs", "POST", fields, org),
    saveProfile: (id: number, fields: Fields) =>
      api<Profile>(
        id ? "candidates/" + id : "candidates",
        id ? "PATCH" : "POST",
        fields,
        org,
      ),
  };
}
