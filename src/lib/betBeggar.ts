/**
 * Photo challenges drawn when a bet beggar job was handed out with no
 * challenge written on it. Each one is something they can photograph.
 */
export const BET_BEGGAR_CHALLENGES = [
  "Get on your knees somewhere public, hands out, and beg the next person who walks past to put a bet on for you. Photo of the beg.",
  "Make a cardboard sign that says BET BEGGAR and get a photo of you holding it outside a pub or a TAB.",
  "Turn your pockets inside out and beg a stranger to shout you a beer. Photo, both of you in it if they'll stand there.",
  "Write BET BEGGAR across your forehead and send a photo of you on the floor, hands together, begging the group.",
  "Ask the bar staff if you can do a lap with an empty glass, begging for coins for your next bet. Photo of the lap.",
  "Shirt inside out, on your knees, hands out, somewhere public. One photo. No caption explaining it.",
  "Find a busker or a donation tin and get a photo of you with your hands out beside them, like you're on the same shift.",
  "Get a stranger to point at your phone and pick your next horse. Photo of their finger on the screen, and your face.",
] as const;

/** Prefer a challenge nobody else has already been given. */
export function drawChallenge(used: readonly (string | null | undefined)[]) {
  const taken = new Set(used.filter((line): line is string => Boolean(line)));
  const free = BET_BEGGAR_CHALLENGES.filter((line) => !taken.has(line));
  const pool = free.length > 0 ? free : BET_BEGGAR_CHALLENGES;
  return pool[Math.floor(Math.random() * pool.length)]!;
}
