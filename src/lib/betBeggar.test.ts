import assert from "node:assert/strict";
import test from "node:test";

import { BET_BEGGAR_CHALLENGES, drawChallenge } from "./betBeggar.ts";

test("a drawn challenge is one of the photo jobs", () => {
  const drawn = drawChallenge([]);
  assert.ok(BET_BEGGAR_CHALLENGES.includes(drawn));
});

test("a drawn challenge skips ones already handed out", () => {
  const used = BET_BEGGAR_CHALLENGES.slice(0, -1);
  assert.equal(drawChallenge(used), BET_BEGGAR_CHALLENGES.at(-1));
});
