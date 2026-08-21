/**
 * Club dues are a flat monthly subscription, not a function of how much someone bet.
 * Placing a bet must never move what a member owes — they owe $allowance per month
 * of the season that has started, minus whatever they've paid in.
 */
export function monthsIntoSeason(season: number, now = new Date()): number {
  // Season runs January–December of `season`.
  const year = now.getFullYear();
  if (year < season) return 0;
  if (year > season) return 12;
  return Math.min(now.getMonth() + 1, 12);
}

/** Total dues accrued so far this season for one member. */
export function seasonDues(season: number, monthlyAllowance: number, now = new Date()): number {
  return monthsIntoSeason(season, now) * monthlyAllowance;
}
