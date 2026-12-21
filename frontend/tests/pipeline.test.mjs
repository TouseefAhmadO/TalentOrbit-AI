import test from "node:test";
import assert from "node:assert/strict";
import { blank } from "../src/candidates/constants.ts";
import { selectCandidates } from "../src/candidates/pipeline.ts";

const jobs = [
  { id: 1, title: "Developer" },
  { id: 2, title: "Designer" },
];
const people = [
  { ...blank, id: 1, name: "Zara", job: 1, skills: "Django" },
  { ...blank, id: 2, name: "Anna", job: 2, stage: "Rejected" },
  { ...blank, id: 3, name: "Maya", job: 1, skills: "React" },
];
function ids(options) {
  return selectCandidates(people, jobs, {
    query: "",
    job: 0,
    stage: "",
    sort: "Newest",
    board: true,
    ...options,
  }).map((p) => p.id);
}
test("board hides rejected profiles unless selected", () => {
  assert.deepEqual(ids(), [3, 1]);
  assert.deepEqual(ids({ stage: "Rejected" }), [2]);
  assert.deepEqual(ids({ board: false }), [3, 2, 1]);
});
test("combines position and normalized text filters", () => {
  assert.deepEqual(ids({ job: 1, query: "  dJango " }), [1]);
  assert.deepEqual(ids({ query: "developer" }), [3, 1]);
  assert.deepEqual(ids({ job: 2, query: "React" }), []);
});
test("sorts ties consistently without mutating the original data", () => {
  assert.deepEqual(ids({ sort: "Oldest" }), [1, 3]);
  assert.deepEqual(ids({ board: false, sort: "Name" }), [2, 3, 1]);
  assert.deepEqual(
    people.map((p) => p.id),
    [1, 2, 3],
  );
});
