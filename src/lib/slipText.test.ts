import assert from "node:assert/strict";
import test from "node:test";

import { gradeRace, parseMeetingResults, webConfirmsRunner, dateKeyFromIso, raceNumberFrom, tracksMatch } from "./racing-results.parse.ts";
import { cleanSelection, selectionNoise } from "./slipText.ts";
import { payoutFor } from "./grading.ts";

test("stray symbols come off the selection", () => {
  assert.equal(cleanSelection(")5. Presser"), "5. Presser");
  assert.equal(cleanSelection("% Houston Rockets"), "Houston Rockets");
  assert.equal(cleanSelection("%Houston Rockets"), "Houston Rockets");
  assert.equal(cleanSelection("Houston Rockets%"), "Houston Rockets");
  assert.equal(selectionNoise(")5. Presser") > 0, true);
  assert.equal(selectionNoise("Houston Rockets"), 0);
});

test("a horse keeps one saddlecloth, the one printed before the name", () => {
  assert.equal(cleanSelection("7 8. on a journey"), "8. On A Journey");
  assert.equal(cleanSelection("7. 8. ON A JOURNEY"), "8. On A Journey");
  assert.equal(cleanSelection("(8) 7. Presser"), "7. Presser");
  assert.equal(cleanSelection("5. Presser (4)"), "5. Presser");
  assert.equal(cleanSelection("5. Presser"), "5. Presser");
});

test("a multi is cleaned leg by leg", () => {
  assert.equal(cleanSelection("% Houston Rockets + )5. Presser"), "Houston Rockets + 5. Presser");
});

test("bonus bets pay the profit only and a loss costs nothing", () => {
  assert.equal(payoutFor("won", 5, 4, true), 15);
  assert.equal(payoutFor("won", 5, 4, false), 20);
  assert.equal(payoutFor("lost", 5, 4, true), 0);
  assert.equal(payoutFor("void", 5, 4, true), 0);
  assert.equal(payoutFor("void", 5, 4, false), 5);
});

const RACE = `
<a name="Race7"></a>
<table class="race-strip-fields">
<tr class='EvenRow'>
  <td></td>
  <td style="text-align:center"><span class='Finish F1'>1</span></td>
  <td style="text-align:center">3</td>
  <td class='horse'><a href="/h">DARK MATTER</a></td>
</tr>
<tr class='OddRow'>
  <td></td>
  <td style="text-align:center"><span class='Finish F4'>4</span></td>
  <td style="text-align:center">5</td>
  <td class='horse'><a href="/h">PRESSER</a></td>
</tr>
<tr class='EvenRow Scratched'>
  <td></td>
  <td style="text-align:center"></td>
  <td style="text-align:center">2</td>
  <td class='horse'><a href="/h">ON A JOURNEY</a></td>
</tr>
</table>
<a name="Race8"></a>
`;

test("a horse that didn't win is a loss, even if the slip had two numbers", () => {
  const races = parseMeetingResults(RACE);
  const runners = races.get(7) ?? [];
  assert.equal(runners.length, 3);
  assert.deepEqual(gradeRace(runners, ")5. Presser", "racing"), {
    status: "lost",
    note: "PRESSER finished 4th",
  });
  assert.deepEqual(gradeRace(runners, "3. Dark Matter", "racing"), {
    status: "won",
    note: "DARK MATTER finished 1st",
  });
  assert.equal(gradeRace(runners, "2. On A Journey", "racing")?.status, "void");
});

test("a model can't call a horse a winner unless the result text says so", () => {
  assert.equal(webConfirmsRunner("5. Presser", "Race 7 winner Dark Matter. Presser finished 4th.", "won"), false);
  assert.equal(webConfirmsRunner("5. Presser", "Race 7 winner Dark Matter. Presser finished 4th.", "lost"), true);
  assert.equal(webConfirmsRunner("3. Dark Matter", "Winner: Dark Matter", "won"), true);
  assert.equal(webConfirmsRunner("5. Presser", "", "won"), false);
});

test("sydney race day and track names", () => {
  assert.equal(dateKeyFromIso("2026-11-24T02:00:00Z"), "2026Nov24");
  assert.equal(raceNumberFrom("Flemington R7", "8. On A Journey"), 7);
  assert.equal(raceNumberFrom("8. On A Journey"), null);
  assert.equal(tracksMatch("Randwick", "Royal Randwick"), true);
  assert.equal(tracksMatch("Hawkesbury", "Rosehill Gardens"), false);
});
