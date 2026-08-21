import type { MatchResult } from "./grading";
import { teamMatches } from "./grading";

type SportsDbEvent = {
  strEvent?: string | null;
  strHomeTeam?: string | null;
  strAwayTeam?: string | null;
  intHomeScore?: string | null;
  intAwayScore?: string | null;
  dateEvent?: string | null;
  strStatus?: string | null;
};

function apiKey() {
  return process.env["SPORTSDB_API_KEY"] ?? "3";
}

function dayStamp(date: Date) {
  return date.toISOString().slice(0, 10);
}

/**
 * Best-effort result lookup from TheSportsDB. Returns null when no finished
 * fixture can be confidently matched, so the bet falls back to admin review.
 */
export async function findMatchResult(input: {
  homeTeam: string | null;
  awayTeam: string | null;
  eventStart: string | null;
}): Promise<MatchResult | null> {
  if (!input.homeTeam || !input.awayTeam || !input.eventStart) return null;

  const start = new Date(input.eventStart);
  const candidates = [start, new Date(start.getTime() - 86400000), new Date(start.getTime() + 86400000)];

  for (const day of candidates) {
    const url = `https://www.thesportsdb.com/api/v1/json/${apiKey()}/eventsday.php?d=${dayStamp(day)}`;
    let events: SportsDbEvent[] = [];
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const payload = (await response.json()) as { events?: SportsDbEvent[] | null };
      events = payload.events ?? [];
    } catch (error) {
      console.error("results feed request failed", error);
      continue;
    }

    for (const event of events) {
      const homeScore = event.intHomeScore;
      const awayScore = event.intAwayScore;
      if (homeScore === null || homeScore === undefined || awayScore === null || awayScore === undefined) continue;

      const straight =
        teamMatches(input.homeTeam, event.strHomeTeam) && teamMatches(input.awayTeam, event.strAwayTeam);
      const flipped =
        teamMatches(input.homeTeam, event.strAwayTeam) && teamMatches(input.awayTeam, event.strHomeTeam);
      if (!straight && !flipped) continue;

      return {
        homeTeam: (straight ? event.strHomeTeam : event.strAwayTeam) ?? input.homeTeam,
        awayTeam: (straight ? event.strAwayTeam : event.strHomeTeam) ?? input.awayTeam,
        homeScore: Number(straight ? homeScore : awayScore),
        awayScore: Number(straight ? awayScore : homeScore),
        eventName: event.strEvent ?? `${input.homeTeam} v ${input.awayTeam}`,
        date: event.dateEvent ?? dayStamp(day),
      };
    }
  }

  return null;
}
