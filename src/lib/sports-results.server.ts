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

function scoredEvent(event: SportsDbEvent) {
  const home = event.intHomeScore;
  const away = event.intAwayScore;
  return !(home === null || home === undefined || home === "" || away === null || away === undefined || away === "");
}

/** Pull the day's fixtures, or an empty list when the feed is unavailable. */
async function fetchEvents(url: string): Promise<SportsDbEvent[]> {
  try {
    const response = await fetch(url);
    if (!response.ok) return [];
    const payload = (await response.json()) as { events?: SportsDbEvent[] | null };
    return payload.events ?? [];
  } catch (error) {
    console.error("results feed request failed", error);
    return [];
  }
}

function matchFrom(
  event: SportsDbEvent,
  input: { homeTeam: string; awayTeam: string },
  fallbackDate: string,
): MatchResult | null {
  if (!scoredEvent(event)) return null;
  const straight = teamMatches(input.homeTeam, event.strHomeTeam) && teamMatches(input.awayTeam, event.strAwayTeam);
  const flipped = teamMatches(input.homeTeam, event.strAwayTeam) && teamMatches(input.awayTeam, event.strHomeTeam);
  if (!straight && !flipped) return null;

  const homeScore = event.intHomeScore as string;
  const awayScore = event.intAwayScore as string;
  return {
    homeTeam: (straight ? event.strHomeTeam : event.strAwayTeam) ?? input.homeTeam,
    awayTeam: (straight ? event.strAwayTeam : event.strHomeTeam) ?? input.awayTeam,
    homeScore: Number(straight ? homeScore : awayScore),
    awayScore: Number(straight ? awayScore : homeScore),
    eventName: event.strEvent ?? `${input.homeTeam} v ${input.awayTeam}`,
    date: event.dateEvent ?? fallbackDate,
  };
}

/**
 * Best-effort result lookup from TheSportsDB: first by fixture name search
 * (works even when the date on the slip is a day out), then by scanning the
 * days around the event start. Returns null when nothing can be matched.
 */
export async function findMatchResult(input: {
  homeTeam: string | null;
  awayTeam: string | null;
  eventStart: string | null;
}): Promise<MatchResult | null> {
  if (!input.homeTeam || !input.awayTeam) return null;
  const teams = { homeTeam: input.homeTeam, awayTeam: input.awayTeam };

  // 1. Direct fixture search — cheapest and most accurate when names are close.
  for (const query of [`${input.homeTeam} vs ${input.awayTeam}`, `${input.awayTeam} vs ${input.homeTeam}`]) {
    const events = await fetchEvents(
      `https://www.thesportsdb.com/api/v1/json/${apiKey()}/searchevents.php?e=${encodeURIComponent(query)}`,
    );
    const start = input.eventStart ? new Date(input.eventStart) : null;
    for (const event of events) {
      // Keep it to the right fixture when we know roughly when it was played.
      if (start && event.dateEvent) {
        const played = new Date(`${event.dateEvent}T00:00:00Z`).getTime();
        if (Math.abs(played - start.getTime()) > 4 * 86400000) continue;
      }
      const result = matchFrom(event, teams, event.dateEvent ?? dayStamp(new Date()));
      if (result) return result;
    }
  }

  if (!input.eventStart) return null;

  // 2. Day-by-day sweep around the start time (timezones and postponements).
  const start = new Date(input.eventStart);
  const offsets = [0, -1, 1, -2, 2];
  for (const offset of offsets) {
    const day = new Date(start.getTime() + offset * 86400000);
    const events = await fetchEvents(
      `https://www.thesportsdb.com/api/v1/json/${apiKey()}/eventsday.php?d=${dayStamp(day)}`,
    );
    for (const event of events) {
      const result = matchFrom(event, teams, dayStamp(day));
      if (result) return result;
    }
  }

  return null;
}

