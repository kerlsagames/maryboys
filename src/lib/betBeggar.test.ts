import assert from "node:assert/strict";
import test from "node:test";

import { BET_BEGGAR_BANK } from "./betBeggarBank.ts";
import {
  BET_BEGGAR_ROSTER,
  DOG_POSE_CHALLENGE,
  assignSeededChallenges,
  drawChallenge,
} from "./betBeggar.ts";

test("the bank has 200 different photo jobs", () => {
  assert.equal(BET_BEGGAR_BANK.length, 200);
  assert.equal(new Set(BET_BEGGAR_BANK).size, 200);
});

test("missed months lock the money behind that many photos", () => {
  const byKey = new Map(BET_BEGGAR_ROSTER.map((row) => [row.memberKey, row]));
  assert.deepEqual(byKey.get("SKIP"), { memberKey: "SKIP", jobs: 5, locked: 180 });
  assert.deepEqual(byKey.get("GRIFFO"), { memberKey: "GRIFFO", jobs: 2, locked: 70 });
  assert.deepEqual(byKey.get("RICHIE"), { memberKey: "RICHIE", jobs: 2, locked: 70 });
  assert.deepEqual(byKey.get("HAWTHORN"), { memberKey: "HAWTHORN", jobs: 2, locked: 55 });
  assert.deepEqual(byKey.get("CAMO"), { memberKey: "CAMO", jobs: 2, locked: 40 });
  assert.deepEqual(byKey.get("SANGA"), { memberKey: "SANGA", jobs: 1, locked: 40 });
  assert.deepEqual(byKey.get("DAZ"), { memberKey: "DAZ", jobs: 1, locked: 20 });
  assert.deepEqual(byKey.get("TUCKA"), { memberKey: "TUCKA", jobs: 1, locked: 10 });
});

test("Richie draws the dog pose, and every photo is a different job", () => {
  const rows = assignSeededChallenges();
  assert.equal(rows.length, 16);
  assert.equal(new Set(rows.map((row) => row.challenge)).size, 16);
  const richie = rows.filter((row) => row.memberKey === "RICHIE");
  assert.equal(richie.length, 2);
  assert.equal(richie[0]?.challenge, DOG_POSE_CHALLENGE);
  assert.match(DOG_POSE_CHALLENGE, /Posing with the dogs/);
});

test("a new draw skips jobs already handed out", () => {
  const used = BET_BEGGAR_BANK.slice(0, -1);
  assert.equal(drawChallenge(used), BET_BEGGAR_BANK.at(-1));
});
