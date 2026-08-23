/**
 * Racing detection. Horse, greyhound and harness races are over in minutes, so
 * they're checked an hour after the jump instead of waiting three hours like a
 * footy game.
 */
const RACING_RE =
  /horse|greyhound|thoroughbred|harness|trot|gallop|\bdogs?\b|racing|race\s?\d|\bR\d{1,2}\b|barrier|\bhcp\b|handicap race|maiden|steeple|hurdle race/i;

export function isRacing(...parts: (string | null | undefined)[]) {
  return RACING_RE.test(parts.filter(Boolean).join(" "));
}

/** How long after the start we bother looking for a result. */
export const RACING_DELAY_MS = 60 * 60 * 1000;
