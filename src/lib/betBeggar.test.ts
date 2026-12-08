import assert from "node:assert/strict";
import test from "node:test";

import { BET_BEGGAR_BANK } from "./betBeggarBank.ts";
import {
  DOG_POSE_CHALLENGE,
  MISSED_MONTHS,
  assignSeededChallenges,
  drawChallenge,
} from "./betBeggar.ts";

test("the bank has the 200 at-home photo jobs", () => {
  assert.equal(BET_BEGGAR_BANK.length, 200);
  assert.equal(new Set(BET_BEGGAR_BANK).size, 200);
  assert.match(BET_BEGGAR_BANK[0] ?? "", /The Maternity Shoot/);
  assert.match(BET_BEGGAR_BANK.at(-1) ?? "", /The High-Five Fail/);
  assert.equal(BET_BEGGAR_BANK.filter((line) => line.startsWith("The Dog Bed Attempt.")).length, 1);
});

test("each missed month is its own photo and its own amount", () => {
  const skip = MISSED_MONTHS.filter((row) => row.memberKey === "SKIP");
  assert.equal(skip.length, 5);
  assert.deepEqual(
    skip.map((row) => [row.label, row.amount]),
    [
      ["March 2026", 40],
      ["April 2026", 40],
      ["May 2026", 40],
      ["June 2026", 40],
      ["July 2026", 40],
    ],
  );
  const griffo = MISSED_MONTHS.filter((row) => row.memberKey === "GRIFFO");
  assert.deepEqual(
    griffo.map((row) => row.amount),
    [40, 30],
  );
  const richie = MISSED_MONTHS.filter((row) => row.memberKey === "RICHIE");
  assert.deepEqual(
    richie.map((row) => [row.label, row.amount]),
    [
      ["September 2026", 15],
      ["October 2026", 40],
      ["November 2026", 30],
    ],
  );
});

test("Richie draws the dog bed, and every photo is a different job from the bank", () => {
  const rows = assignSeededChallenges();
  assert.equal(rows.length, MISSED_MONTHS.length);
  assert.equal(new Set(rows.map((row) => row.challenge)).size, rows.length);
  const richie = rows.filter((row) => row.memberKey === "RICHIE");
  assert.equal(richie[0]?.challenge, DOG_POSE_CHALLENGE);
  assert.match(DOG_POSE_CHALLENGE, /The Dog Bed Attempt/);
  for (const row of rows) {
    assert.ok(BET_BEGGAR_BANK.includes(row.challenge as (typeof BET_BEGGAR_BANK)[number]));
  }
});

test("a new draw skips jobs already handed out", () => {
  const used = BET_BEGGAR_BANK.slice(0, -1);
  assert.equal(drawChallenge(used), BET_BEGGAR_BANK.at(-1));
});
