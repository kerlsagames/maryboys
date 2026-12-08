import assert from "node:assert/strict";
import test from "node:test";

import { BET_BEGGAR_BANK } from "./betBeggarBank.ts";
import { DOG_POSE_CHALLENGE, SEEDED_BET_BEGGARS, drawChallenge } from "./betBeggar.ts";

test("the bank has 200 different photo jobs", () => {
  assert.equal(BET_BEGGAR_BANK.length, 200);
  assert.equal(new Set(BET_BEGGAR_BANK).size, 200);
});

test("Richie's job is posing with the dogs", () => {
  assert.match(DOG_POSE_CHALLENGE, /Posing with the dogs/);
  assert.equal(SEEDED_BET_BEGGARS.RICHIE, DOG_POSE_CHALLENGE);
});

test("the eight draws are eight different jobs", () => {
  const jobs = Object.values(SEEDED_BET_BEGGARS);
  assert.equal(jobs.length, 8);
  assert.equal(new Set(jobs).size, 8);
  for (const job of jobs) assert.ok(BET_BEGGAR_BANK.includes(job));
});

test("a new draw skips jobs already handed out", () => {
  const used = BET_BEGGAR_BANK.slice(0, -1);
  assert.equal(drawChallenge(used), BET_BEGGAR_BANK.at(-1));
});
