/** Helpers for turning raw AI output into a single bet shape. */

const num = (value: unknown) => {
  const parsed = typeof value === "string" ? Number(value.replace(/[^0-9.\-]/g, "")) : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

/**
 * The model sometimes returns an array — either several bets on one slip, or the
 * legs of a multi. Fold them into one bet so the punter still gets a usable read.
 */
export function combineLegs(entries: Record<string, unknown>[]): Record<string, unknown> | null {
  const legs = entries.filter((entry) => entry && typeof entry === "object");
  if (!legs.length) return null;
  if (legs.length === 1) return legs[0]!;

  const selections = legs
    .map((leg) => (typeof leg["selection"] === "string" ? leg["selection"].trim() : ""))
    .filter(Boolean);

  const stakes = legs.map((leg) => num(leg["stake"])).filter((value): value is number => value !== null);
  const oddsList = legs.map((leg) => num(leg["odds"])).filter((value): value is number => value !== null);
  // Identical stakes across legs means the slip showed one stake repeated, not several bets.
  const sameStake = stakes.length > 0 && stakes.every((value) => value === stakes[0]);
  const stake = sameStake ? stakes[0] : stakes.reduce((total, value) => total + value, 0) || null;
  const odds = sameStake
    ? Number(oddsList.reduce((total, value) => total * value, 1).toFixed(2))
    : (oddsList[0] ?? null);

  const starts = legs
    .map((leg) => (typeof leg["event_start"] === "string" ? leg["event_start"] : null))
    .filter((value): value is string => Boolean(value))
    .sort();

  const warnings = legs.flatMap((leg) => (Array.isArray(leg["warnings"]) ? (leg["warnings"] as unknown[]) : []));

  return {
    ...legs[0],
    bet_type: "multi",
    market_type: "multi",
    selection: selections.join(" + "),
    stake,
    odds,
    event_start: starts[starts.length - 1] ?? null,
    home_team: null,
    away_team: null,
    line: null,
    // Keep the individual legs so each one can be ticked off as it lands.
    legs: Array.isArray(legs[0]?.["legs"]) ? legs[0]["legs"] : legs,
    warnings: [...warnings, `Combined ${legs.length} legs read off the slip — check the stake and odds.`],
  };
}

