/**
 * Free result lookups for the big sweep.
 *
 * TheSportsDB's open feed carries far more than team footy: darts, tennis,
 * snooker, soccer, NRL/NBA/NFL, cricket, ice hockey, esports leagues and more.
 * This grades any straight "X to win" market off that feed at no credit cost,
 * by searching the event by the names on the slip and reading the final score.
 *
 * Returns null whenever the feed can't prove a result — the caller then decides
 * whether to spend an AI lookup or hand it to the commish.
 */

import { isRacing } from "./racing";

function apiKey() {
  return process.env["SPORTSDB_API_KEY"] ?? "3";
}

type Event = {
  strEvent?: string | null;
  strHomeTeam?: string | null;
  strAwayTeam?: string | null;
  intHomeScore?: string | null;
  intAwayScore?: string | null;
  dateEvent?: string | null;
  strStatus?: string | null;
  strSport?: string | null;
};

export type FreeGrade = { status: "won" | "lost" | "void"; note: string };

export type FreeInput = {
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  home_team: string | null;
  away_team: string | null;
  selection: string;
  market_type: string;
  event_start: string | null;
};

const NOISE =
  /\b(to win|winner|match betting|head to head|h2h|money ?line|2-?way|match result|outright|result|betting|line|total|over|under|handicap|draw no bet)\b/gi;

function clean(value: string) {
  return value
    .replace(/\([^)]*\)/g, " ")
    .replace(NOISE, " ")
    .replace(/[-+]\s?\d+(\.\d+)?/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalise(value: string) {
  return value
    .toLowerCase()
    .replace(/\b(football club|fc|afc|cf|sc|club)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(value: string) {
  return normalise(value)
    .split(" ")
    .filter((word) => word.length > 2);
}

/** Does this side of the fixture look like the punter's selection? */
function sameSide(side: string | null | undefined, selection: string) {
  if (!side) return false;
  const sideTokens = new Set(tokens(side));
  const wanted = tokens(selection);
  if (!wanted.length || !sideTokens.size) return false;
  const hits = wanted.filter((token) => sideTokens.has(token)).length;
  return hits > 0 && hits >= Math.min(1, wanted.length);
}

/** Only plain win markets can be graded off a scoreline alone. */
export function isPlainWinMarket(bet: { market_type: string; selection: string }) {
  const text = `${bet.market_type} ${bet.selection}`.toLowerCase();
  if (/\d+\+|fantasy|disposals|goals scored|anytime|first |player|margin|total|over|under|line|both teams/.test(text)) {
    return false;
  }
  return /h2h|to win|match betting|head to head|match result|winner|money ?line|2-?way/.test(text) ||
    bet.market_type === "h2h";
}

async function search(url: string): Promise<Event[]> {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { event?: Event[] | null; events?: Event[] | null };
    return payload.event ?? payload.events ?? [];
  } catch {
    return [];
  }
}

function scored(event: Event) {
  const home = event.intHomeScore;
  const away = event.intAwayScore;
  return ![home, away].some((value) => value === null || value === undefined || value === "");
}

/** Names worth searching the feed for, most specific first. */
function queries(bet: FreeInput): string[] {
  const out: string[] = [];
  const push = (value: string | null | undefined) => {
    const text = clean(value ?? "");
    if (text.length >= 3 && !out.includes(text)) out.push(text);
  };

  if (bet.home_team && bet.away_team) {
    push(`${bet.home_team} vs ${bet.away_team}`);
    push(`${bet.away_team} vs ${bet.home_team}`);
  }
  push(bet.event_name);
  push(bet.selection);
  return out.slice(0, 4);
}

/**
 * Grade a straight win market from the free feed. Works for any sport the feed
 * covers, so darts/tennis/snooker legs settle without spending credits.
 */
export async function gradeFromFreeFeed(bet: FreeInput, placedAt?: string | null): Promise<FreeGrade | null> {
  // Horses have a finishing order, not a scoreline. Don't let a name collision
  // with a team sport mark a race as a win.
  if (isRacing(bet.sport, bet.competition, bet.event_name, bet.selection, bet.market_type)) return null;
  if (!isPlainWinMarket(bet)) return null;

  const selection = clean(bet.selection);
  if (selection.length < 3) return null;

  const anchor = bet.event_start ?? placedAt ?? null;
  const anchorMs = anchor ? new Date(anchor).getTime() : null;

  for (const query of queries(bet)) {
    const events = await search(
      `https://www.thesportsdb.com/api/v1/json/${apiKey()}/searchevents.php?e=${encodeURIComponent(query)}`,
    );
    for (const event of events) {
      if (!scored(event)) continue;
      // Keep it to the right meeting when we know roughly when it was played.
      if (anchorMs && event.dateEvent) {
        const played = new Date(`${event.dateEvent}T00:00:00Z`).getTime();
        if (Math.abs(played - anchorMs) > 4 * 86400000) continue;
      }
      const home = event.strHomeTeam ?? null;
      const away = event.strAwayTeam ?? null;
      const backedHome = sameSide(home, selection);
      const backedAway = sameSide(away, selection);
      if (backedHome === backedAway) continue; // can't tell which side was backed

      const homeScore = Number(event.intHomeScore);
      const awayScore = Number(event.intAwayScore);
      if (!Number.isFinite(homeScore) || !Number.isFinite(awayScore)) continue;

      const label = `${home ?? "Home"} ${homeScore} v ${away ?? "Away"} ${awayScore}`;
      if (homeScore === awayScore) return { status: "void", note: `Drawn — ${label}` };
      const homeWon = homeScore > awayScore;
      const won = backedHome ? homeWon : !homeWon;
      return {
        status: won ? "won" : "lost",
        note: `${selection} ${won ? "won" : "lost"} — ${label}`,
      };
    }
  }

  return null;
}
