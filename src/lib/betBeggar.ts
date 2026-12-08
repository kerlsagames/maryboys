import { BET_BEGGAR_BANK } from "./betBeggarBank.ts";

export { BET_BEGGAR_BANK };

/** Richie's dog job from the at-home bank. */
export const DOG_POSE_CHALLENGE =
  BET_BEGGAR_BANK.find((line) => line.startsWith("The Dog Bed Attempt.")) ?? BET_BEGGAR_BANK[0];

/**
 * One photo per month the $40 wasn't bet. The photo unlocks that month's
 * shortfall only. Read off the bets, Sydney months, $40 kitty.
 * Skip's five are March–July, before the app was logging a full month.
 * Richie's first one is the dog bed.
 */
export const MISSED_MONTHS = [
  { memberKey: "SKIP", month: "2026-03-01", label: "March 2026", amount: 40 },
  { memberKey: "SKIP", month: "2026-04-01", label: "April 2026", amount: 40 },
  { memberKey: "SKIP", month: "2026-05-01", label: "May 2026", amount: 40 },
  { memberKey: "SKIP", month: "2026-06-01", label: "June 2026", amount: 40 },
  { memberKey: "SKIP", month: "2026-07-01", label: "July 2026", amount: 40 },
  { memberKey: "GRIFFO", month: "2026-09-01", label: "September 2026", amount: 40 },
  { memberKey: "GRIFFO", month: "2026-11-01", label: "November 2026", amount: 30 },
  { memberKey: "RICHIE", month: "2026-09-01", label: "September 2026", amount: 15 },
  { memberKey: "RICHIE", month: "2026-10-01", label: "October 2026", amount: 40 },
  { memberKey: "RICHIE", month: "2026-11-01", label: "November 2026", amount: 30 },
  { memberKey: "HAWTHORN", month: "2026-11-01", label: "November 2026", amount: 40 },
  { memberKey: "CAMO", month: "2026-10-01", label: "October 2026", amount: 20 },
  { memberKey: "CAMO", month: "2026-11-01", label: "November 2026", amount: 20 },
  { memberKey: "SANGA", month: "2026-11-01", label: "November 2026", amount: 40 },
  { memberKey: "DAZ", month: "2026-11-01", label: "November 2026", amount: 20 },
  { memberKey: "TUCKA", month: "2026-11-01", label: "November 2026", amount: 10 },
] as const;

/** Same order every time, so the seeded jobs don't shuffle themselves on the next deploy. */
function shuffledBank() {
  const copy = [...BET_BEGGAR_BANK];
  let state = 0x6d617279;
  for (let index = copy.length - 1; index > 0; index -= 1) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const swap = state % (index + 1);
    const current = copy[index];
    copy[index] = copy[swap]!;
    copy[swap] = current!;
  }
  return copy;
}

export function assignSeededChallenges() {
  const pool = shuffledBank().filter((line) => line !== DOG_POSE_CHALLENGE);
  let cursor = 0;
  let richieSeen = false;
  return MISSED_MONTHS.map((row) => {
    const dog = row.memberKey === "RICHIE" && !richieSeen;
    if (row.memberKey === "RICHIE") richieSeen = true;
    const challenge = dog ? DOG_POSE_CHALLENGE : pool[cursor++];
    if (!challenge) throw new Error(`No challenge left for ${row.memberKey}`);
    return { ...row, challenge };
  });
}

export function monthLabel(forMonth: string | null | undefined) {
  if (!forMonth) return null;
  const [year, month] = forMonth.slice(0, 10).split("-").map(Number);
  if (!year || !month) return null;
  return new Date(year, month - 1, 1).toLocaleDateString("en-AU", {
    month: "long",
    year: "numeric",
  });
}

/** Prefer a job nobody else has already been given. */
export function drawChallenge(used: readonly (string | null | undefined)[]) {
  const taken = new Set(used.filter((line): line is string => Boolean(line)));
  const free = BET_BEGGAR_BANK.filter((line) => !taken.has(line));
  const pool = free.length > 0 ? free : BET_BEGGAR_BANK;
  return pool[Math.floor(Math.random() * pool.length)]!;
}
