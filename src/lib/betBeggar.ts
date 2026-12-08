import { BET_BEGGAR_BANK } from "./betBeggarBank.ts";

export { BET_BEGGAR_BANK };

/** Richie's draw. Posing with the dogs. */
export const DOG_POSE_CHALLENGE = BET_BEGGAR_BANK[0];

/**
 * One photo per month they didn't bet their money. The dollars stay locked
 * until every photo for that person is in. Richie's first job is the dog pose.
 */
export const BET_BEGGAR_ROSTER = [
  { memberKey: "SKIP", jobs: 5, locked: 180 },
  { memberKey: "GRIFFO", jobs: 2, locked: 70 },
  { memberKey: "RICHIE", jobs: 2, locked: 70 },
  { memberKey: "HAWTHORN", jobs: 2, locked: 55 },
  { memberKey: "CAMO", jobs: 2, locked: 40 },
  { memberKey: "SANGA", jobs: 1, locked: 40 },
  { memberKey: "DAZ", jobs: 1, locked: 20 },
  { memberKey: "TUCKA", jobs: 1, locked: 10 },
] as const;

const SEED_ORDER = [
  "RICHIE",
  "SKIP",
  "GRIFFO",
  "HAWTHORN",
  "CAMO",
  "SANGA",
  "DAZ",
  "TUCKA",
] as const;

export function assignSeededChallenges() {
  const used = new Set<string>();
  const rows: { memberKey: string; challenge: string }[] = [];
  for (const memberKey of SEED_ORDER) {
    const person = BET_BEGGAR_ROSTER.find((row) => row.memberKey === memberKey);
    if (!person) continue;
    for (let index = 0; index < person.jobs; index += 1) {
      const challenge =
        memberKey === "RICHIE" && index === 0
          ? DOG_POSE_CHALLENGE
          : BET_BEGGAR_BANK.find((line) => !used.has(line));
      if (!challenge) break;
      used.add(challenge);
      rows.push({ memberKey, challenge });
    }
  }
  return rows;
}

/** Prefer a job nobody else has already been given. */
export function drawChallenge(used: readonly (string | null | undefined)[]) {
  const taken = new Set(used.filter((line): line is string => Boolean(line)));
  const free = BET_BEGGAR_BANK.filter((line) => !taken.has(line));
  const pool = free.length > 0 ? free : BET_BEGGAR_BANK;
  return pool[Math.floor(Math.random() * pool.length)]!;
}
