/**
 * AFL fixtures and results from Squiggle (free, no key, current season data).
 *
 * TheSportsDB's free key is rate-limited to the point of being useless and the
 * model has no knowledge of this season, so AFL legs — the bulk of what the club
 * bets — get graded straight off the real draw instead.
 */

export type AflGame = {
  home: string;
  away: string;
  homeScore: number | null;
  awayScore: number | null;
  winner: string | null;
  complete: number;
  startIso: string;
  round: string;
};

type SquiggleGame = {
  hteam?: string;
  ateam?: string;
  hscore?: number | null;
  ascore?: number | null;
  winner?: string | null;
  complete?: number;
  unixtime?: number;
  roundname?: string;
};

/** Squiggle's spelling of each club, keyed by how slips write them. */
const ALIASES: Record<string, string> = {
  adelaide: "Adelaide",
  "adelaide crows": "Adelaide",
  crows: "Adelaide",
  brisbane: "Brisbane Lions",
  "brisbane lions": "Brisbane Lions",
  lions: "Brisbane Lions",
  carlton: "Carlton",
  blues: "Carlton",
  collingwood: "Collingwood",
  magpies: "Collingwood",
  pies: "Collingwood",
  essendon: "Essendon",
  bombers: "Essendon",
  fremantle: "Fremantle",
  freo: "Fremantle",
  dockers: "Fremantle",
  geelong: "Geelong",
  "geelong cats": "Geelong",
  cats: "Geelong",
  "gold coast": "Gold Coast",
  "gold coast suns": "Gold Coast",
  suns: "Gold Coast",
  gws: "GWS",
  "greater western sydney": "GWS",
  giants: "GWS",
  hawthorn: "Hawthorn",
  hawks: "Hawthorn",
  melbourne: "Melbourne",
  demons: "Melbourne",
  dees: "Melbourne",
  "north melbourne": "North Melbourne",
  kangaroos: "North Melbourne",
  roos: "North Melbourne",
  "port adelaide": "Port Adelaide",
  port: "Port Adelaide",
  power: "Port Adelaide",
  richmond: "Richmond",
  tigers: "Richmond",
  "st kilda": "St Kilda",
  saints: "St Kilda",
  sydney: "Sydney",
  "sydney swans": "Sydney",
  swans: "Sydney",
  "west coast": "West Coast",
  "west coast eagles": "West Coast",
  eagles: "West Coast",
  "western bulldogs": "Western Bulldogs",
  bulldogs: "Western Bulldogs",
  dogs: "Western Bulldogs",
};

/** Longest aliases first so "north melbourne" beats "melbourne". */
const ALIAS_KEYS = Object.keys(ALIASES).sort((a, b) => b.length - a.length);

/** Pull an AFL club out of free slip text, or null when there isn't one. */
export function aflTeamFromText(...parts: (string | null | undefined)[]): string | null {
  // Parts are checked in the order given so the selection wins over any fixture
  // text that also names the opponent.
  for (const part of parts) {
    if (!part) continue;
    const text = part.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ");
    for (const key of ALIAS_KEYS) {
      if (new RegExp(`(^| )${key}( |$)`).test(text)) return ALIASES[key]!;
    }
  }
  return null;
}

const cache = new Map<number, { at: number; games: AflGame[] }>();
const TTL_MS = 5 * 60 * 1000;

/** Every game of a season, results included once played. */
export async function aflSeason(year: number): Promise<AflGame[]> {
  const hit = cache.get(year);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.games;

  try {
    const response = await fetch(`https://api.squiggle.com.au/?q=games;year=${year}`, {
      headers: { "User-Agent": "Maryboys Club App (bet settlement)", Accept: "application/json" },
    });
    if (!response.ok) return hit?.games ?? [];
    const payload = (await response.json()) as { games?: SquiggleGame[] };
    const games: AflGame[] = (payload.games ?? [])
      .filter((game) => game.hteam && game.ateam && game.unixtime)
      .map((game) => ({
        home: game.hteam!,
        away: game.ateam!,
        homeScore: typeof game.hscore === "number" ? game.hscore : null,
        awayScore: typeof game.ascore === "number" ? game.ascore : null,
        winner: game.winner ?? null,
        complete: game.complete ?? 0,
        startIso: new Date(game.unixtime! * 1000).toISOString(),
        round: game.roundname ?? "",
      }));
    cache.set(year, { at: Date.now(), games });
    return games;
  } catch (error) {
    console.error("squiggle fetch failed", error);
    return hit?.games ?? [];
  }
}

function seasonYears(reference: string | null) {
  const year = reference ? new Date(reference).getUTCFullYear() : new Date().getUTCFullYear();
  return Number.isFinite(year) ? [year] : [new Date().getUTCFullYear()];
}

/**
 * The game this bet is about: the first fixture involving the team at or after
 * the bet was placed (falling back to the closest game to the reference time).
 */
export async function findAflGame(
  team: string,
  reference: string | null,
): Promise<AflGame | null> {
  const refMs = reference ? new Date(reference).getTime() : Date.now();
  for (const year of seasonYears(reference)) {
    const games = (await aflSeason(year)).filter((game) => game.home === team || game.away === team);
    if (!games.length) continue;
    const sorted = games.sort((a, b) => a.startIso.localeCompare(b.startIso));
    const next = sorted.find((game) => new Date(game.startIso).getTime() >= refMs - 6 * 60 * 60 * 1000);
    if (next) return next;
    return sorted[sorted.length - 1] ?? null;
  }
  return null;
}
