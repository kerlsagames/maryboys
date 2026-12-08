import { BET_BEGGAR_BANK } from "./betBeggarBank.ts";

export { BET_BEGGAR_BANK };

/** Richie's draw. Posing with the dogs. */
export const DOG_POSE_CHALLENGE = BET_BEGGAR_BANK[0];

/**
 * The eight jobs already drawn. Richie is pinned to the dog pose.
 * The other seven are the next draws from the same bank, in member-key order
 * of a fixed shuffle, so the photo each of them owes doesn't change.
 */
export const SEEDED_BET_BEGGARS = {
  RICHIE: BET_BEGGAR_BANK[0],
  SKIP: BET_BEGGAR_BANK[1],
  TUCKA: BET_BEGGAR_BANK[2],
  SANGA: BET_BEGGAR_BANK[3],
  HAWTHORN: BET_BEGGAR_BANK[4],
  ARAM: BET_BEGGAR_BANK[5],
  GRIFFO: BET_BEGGAR_BANK[6],
  HEADO: BET_BEGGAR_BANK[7],
} as const;

/** Prefer a job nobody else has already been given. */
export function drawChallenge(used: readonly (string | null | undefined)[]) {
  const taken = new Set(used.filter((line): line is string => Boolean(line)));
  const free = BET_BEGGAR_BANK.filter((line) => !taken.has(line));
  const pool = free.length > 0 ? free : BET_BEGGAR_BANK;
  return pool[Math.floor(Math.random() * pool.length)]!;
}
