/**
 * Each leg of a multi kicks off at its own time. The slip reader often stamps the
 * one time across every leg (or copies the parent bet's), which makes the tracker
 * useless — nothing can be graded until the last event. This works out a real
 * start time per leg: the fixture list first, then the model's knowledge.
 */

import { findFixtureStart } from "./fixtures.server";
import { lookupEventStart } from "./slips.lookup.server";

export type LegStartInput = {
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  home_team: string | null;
  away_team: string | null;
  selection: string | null;
};

/** Best guess at when THIS leg starts, or null when we truly can't tell. */
export async function resolveLegStart(
  leg: LegStartInput,
  apiKey: string | undefined,
  reference?: string | null,
): Promise<string | null> {
  // AFL comes straight off the real draw.
  if (
    /afl|australian rules|aussie rules/i.test(
      `${leg.sport ?? ""} ${leg.competition ?? ""} ${leg.event_name ?? ""} ${leg.selection ?? ""}`,
    )
  ) {
    const { aflTeamFromText, findAflGame } = await import("./afl-results.server");
    const team = aflTeamFromText(leg.selection, leg.event_name, leg.home_team, leg.away_team);
    if (team) {
      const game = await findAflGame(team, reference ?? null);
      if (game) return game.startIso;
    }
  }
  const fixture = await findFixtureStart(leg);
  if (fixture) return fixture.iso;
  if (!apiKey) return null;
  return lookupEventStart(apiKey, leg);
}


/**
 * Fill in per-leg start times. `shared` is the time the slip printed for the whole
 * bet — a leg carrying exactly that time is treated as unknown, since it's almost
 * always the parent time copied down.
 */
export async function resolveLegStarts<T extends LegStartInput & { event_start: string | null }>(
  legs: T[],
  apiKey: string | undefined,
  shared: string | null,
  reference?: string | null,
): Promise<(string | null)[]> {
  const sharedMs = shared ? new Date(shared).getTime() : NaN;
  const sameAsShared = (iso: string | null) => {
    if (!iso || !Number.isFinite(sharedMs)) return false;
    const ms = new Date(iso).getTime();
    return Number.isFinite(ms) && Math.abs(ms - sharedMs) < 60_000;
  };

  // If every leg shows the same time, none of them can be trusted.
  const distinct = new Set(legs.map((leg) => leg.event_start ?? "null"));
  const allIdentical = legs.length > 1 && distinct.size === 1;

  return Promise.all(
    legs.map(async (leg) => {
      // AFL times come from the real draw, so always re-check those; other sports
      // are only looked up when the printed time can't be trusted.
      const isAfl = /afl|australian rules|aussie rules/i.test(
        `${leg.sport ?? ""} ${leg.competition ?? ""} ${leg.event_name ?? ""} ${leg.selection ?? ""}`,
      );
      const suspect = isAfl || !leg.event_start || sameAsShared(leg.event_start) || allIdentical;
      if (!suspect) return leg.event_start;
      const resolved = await resolveLegStart(leg, apiKey, reference ?? shared);
      return resolved ?? leg.event_start ?? null;
    }),
  );
}
