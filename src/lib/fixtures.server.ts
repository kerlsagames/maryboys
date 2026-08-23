/**
 * Real fixture lookup (TheSportsDB) so start times come from the actual draw
 * rather than a model's memory of it.
 */

type FixtureInput = {
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  selection: string | null;
  home_team: string | null;
  away_team: string | null;
};

export type FixtureHit = {
  iso: string;
  event: string;
  league: string | null;
};

function apiKey() {
  return process.env["SPORTSDB_API_KEY"] ?? "3";
}

const STOP_WORDS = new Set([
  "to",
  "win",
  "the",
  "and",
  "line",
  "multi",
  "head",
  "vs",
  "v",
  "at",
  "over",
  "under",
  "draw",
  "any",
  "first",
  "anytime",
  "goal",
  "scorer",
  "double",
  "chance",
  "handicap",
  "margin",
  "total",
  "points",
  "match",
  "result",
  "final",
  "medal",
  "leg",
]);

/** Pull plausible team names out of the slip text. */
function candidateTeams(bet: FixtureInput): string[] {
  const out: string[] = [];
  const push = (value: string | null | undefined) => {
    const clean = (value ?? "")
      .replace(/[()]/g, " ")
      .replace(/[-+]\s?\d+(\.\d+)?/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (clean.length >= 3) out.push(clean);
  };

  push(bet.home_team);
  push(bet.away_team);

  for (const raw of [bet.event_name, bet.selection]) {
    if (!raw) continue;
    for (const leg of raw.split(/[\n;,+]|\s+\+\s+/)) {
      for (const side of leg.split(/\s+(?:vs?\.?|@|versus)\s+/i)) {
        const words = side
          .split(/\s+/)
          .filter((word) => word.length > 2 && !STOP_WORDS.has(word.toLowerCase()) && !/^\d/.test(word));
        if (words.length) push(words.join(" "));
      }
    }
  }

  const seen = new Set<string>();
  return out.filter((name) => {
    const key = name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Racing markets have no team fixture list — a race is its own event. */
export function isRacing(bet: FixtureInput): boolean {
  const text = `${bet.sport ?? ""} ${bet.competition ?? ""} ${bet.event_name ?? ""}`.toLowerCase();
  return /horse|thoroughbred|harness|greyhound|gallop|racing|race \d|r\d\b|trots|maiden|handicap plate|cup day/.test(
    text,
  );
}

function sportHint(bet: FixtureInput): string | null {
  const text = `${bet.sport ?? ""} ${bet.competition ?? ""} ${bet.event_name ?? ""}`.toLowerCase();
  if (/afl|australian rules|aussie rules|aflw/.test(text)) return "Australian Football";
  if (/nrl|rugby league|state of origin|super league/.test(text)) return "Rugby";
  if (/rugby union|super rugby|wallabies|six nations/.test(text)) return "Rugby";
  if (/nba|nbl|wnba|basketball|ncaab/.test(text)) return "Basketball";
  if (/nfl|american football|ncaaf|super bowl/.test(text)) return "American Football";
  if (/mma|ufc|boxing|fight/.test(text)) return "Fighting";
  if (/cricket|bbl|wbbl|ipl|test match|odi|t20|ashes/.test(text)) return "Cricket";
  if (/tennis|atp|wta|open$/.test(text)) return "Tennis";
  if (/baseball|mlb/.test(text)) return "Baseball";
  if (/ice hockey|nhl/.test(text)) return "Ice Hockey";
  if (/golf|pga|masters/.test(text)) return "Golf";
  if (/motogp|formula 1|f1|nascar|supercars/.test(text)) return "Motorsport";
  if (
    /esport|e-sport|league of legends|lol\b|lck|lpl|lec|dota|the international|cs2|csgo|counter-strike|valorant|rocket league|overwatch|call of duty/.test(
      text,
    )
  ) {
    return "Esports";
  }
  if (/soccer|football|epl|premier league|a-league|uefa|champions|la liga|serie a|bundesliga|mls|world cup/.test(text)) {
    return "Soccer";
  }
  return null;
}

async function getJson(url: string): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      // The free feed is often rate-limited and can hang — never let a scan wait on it.
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) return null;
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function normalise(value: string) {
  return value
    .toLowerCase()
    .replace(/football club|fc|afc|club|the /g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(value: string) {
  return normalise(value).split(" ").filter((word) => word.length > 2);
}

/** Does this fixture name look like it involves the given team text? */
function mentions(eventName: string, team: string) {
  const eventTokens = new Set(tokens(eventName));
  const teamTokens = tokens(team);
  if (!teamTokens.length) return false;
  return teamTokens.some((token) => eventTokens.has(token));
}

/** Common short names used on slips vs how the fixture list spells them. */
const AFL_ALIASES: Record<string, string> = {
  carlton: "Carlton Football Club",
  fremantle: "Fremantle Football Club",
  freo: "Fremantle Football Club",
  collingwood: "Collingwood Football Club",
  essendon: "Essendon Football Club",
  richmond: "Richmond Football Club",
  hawthorn: "Hawthorn Football Club",
  geelong: "Geelong Cats",
  melbourne: "Melbourne Football Club",
  "north melbourne": "North Melbourne Football Club",
  kangaroos: "North Melbourne Football Club",
  "st kilda": "St Kilda Football Club",
  saints: "St Kilda Football Club",
  bulldogs: "Western Bulldogs",
  "western bulldogs": "Western Bulldogs",
  "port adelaide": "Port Adelaide Football Club",
  adelaide: "Adelaide Crows",
  crows: "Adelaide Crows",
  "west coast": "West Coast Eagles",
  eagles: "West Coast Eagles",
  sydney: "Sydney Swans",
  swans: "Sydney Swans",
  gws: "Greater Western Sydney Giants",
  giants: "Greater Western Sydney Giants",
  brisbane: "Brisbane Lions",
  lions: "Brisbane Lions",
  "gold coast": "Gold Coast Suns",
  suns: "Gold Coast Suns",
};

/** NRL short names as they appear on slips. */
const NRL_ALIASES: Record<string, string> = {
  storm: "Melbourne Storm",
  melbourne: "Melbourne Storm",
  panthers: "Penrith Panthers",
  penrith: "Penrith Panthers",
  broncos: "Brisbane Broncos",
  brisbane: "Brisbane Broncos",
  roosters: "Sydney Roosters",
  rabbitohs: "South Sydney Rabbitohs",
  souths: "South Sydney Rabbitohs",
  bunnies: "South Sydney Rabbitohs",
  eels: "Parramatta Eels",
  parramatta: "Parramatta Eels",
  sharks: "Cronulla Sharks",
  cronulla: "Cronulla Sharks",
  raiders: "Canberra Raiders",
  canberra: "Canberra Raiders",
  knights: "Newcastle Knights",
  newcastle: "Newcastle Knights",
  titans: "Gold Coast Titans",
  cowboys: "North Queensland Cowboys",
  "north queensland": "North Queensland Cowboys",
  dragons: "St George Illawarra Dragons",
  "st george": "St George Illawarra Dragons",
  bulldogs: "Canterbury Bulldogs",
  canterbury: "Canterbury Bulldogs",
  "sea eagles": "Manly Sea Eagles",
  manly: "Manly Sea Eagles",
  warriors: "New Zealand Warriors",
  tigers: "Wests Tigers",
  wests: "Wests Tigers",
  dolphins: "Redcliffe Dolphins",
};

/** NBA nicknames -> full franchise names. */
const NBA_ALIASES: Record<string, string> = {
  lakers: "Los Angeles Lakers",
  clippers: "Los Angeles Clippers",
  warriors: "Golden State Warriors",
  celtics: "Boston Celtics",
  knicks: "New York Knicks",
  nets: "Brooklyn Nets",
  sixers: "Philadelphia 76ers",
  "76ers": "Philadelphia 76ers",
  bucks: "Milwaukee Bucks",
  heat: "Miami Heat",
  nuggets: "Denver Nuggets",
  thunder: "Oklahoma City Thunder",
  suns: "Phoenix Suns",
  mavericks: "Dallas Mavericks",
  mavs: "Dallas Mavericks",
  rockets: "Houston Rockets",
  spurs: "San Antonio Spurs",
  grizzlies: "Memphis Grizzlies",
  pelicans: "New Orleans Pelicans",
  timberwolves: "Minnesota Timberwolves",
  wolves: "Minnesota Timberwolves",
  kings: "Sacramento Kings",
  jazz: "Utah Jazz",
  "trail blazers": "Portland Trail Blazers",
  blazers: "Portland Trail Blazers",
  bulls: "Chicago Bulls",
  cavaliers: "Cleveland Cavaliers",
  cavs: "Cleveland Cavaliers",
  pistons: "Detroit Pistons",
  pacers: "Indiana Pacers",
  hawks: "Atlanta Hawks",
  hornets: "Charlotte Hornets",
  magic: "Orlando Magic",
  raptors: "Toronto Raptors",
  wizards: "Washington Wizards",
};

/** NFL nicknames -> full franchise names. */
const NFL_ALIASES: Record<string, string> = {
  chiefs: "Kansas City Chiefs",
  eagles: "Philadelphia Eagles",
  niners: "San Francisco 49ers",
  "49ers": "San Francisco 49ers",
  cowboys: "Dallas Cowboys",
  bills: "Buffalo Bills",
  ravens: "Baltimore Ravens",
  bengals: "Cincinnati Bengals",
  lions: "Detroit Lions",
  packers: "Green Bay Packers",
  vikings: "Minnesota Vikings",
  bears: "Chicago Bears",
  rams: "Los Angeles Rams",
  chargers: "Los Angeles Chargers",
  raiders: "Las Vegas Raiders",
  broncos: "Denver Broncos",
  dolphins: "Miami Dolphins",
  patriots: "New England Patriots",
  jets: "New York Jets",
  giants: "New York Giants",
  commanders: "Washington Commanders",
  seahawks: "Seattle Seahawks",
  buccaneers: "Tampa Bay Buccaneers",
  bucs: "Tampa Bay Buccaneers",
  saints: "New Orleans Saints",
  falcons: "Atlanta Falcons",
  panthers: "Carolina Panthers",
  cardinals: "Arizona Cardinals",
  texans: "Houston Texans",
  colts: "Indianapolis Colts",
  jaguars: "Jacksonville Jaguars",
  jags: "Jacksonville Jaguars",
  titans: "Tennessee Titans",
  browns: "Cleveland Browns",
  steelers: "Pittsburgh Steelers",
};

/** Esports orgs often shorthanded on slips. */
const ESPORTS_ALIASES: Record<string, string> = {
  blg: "Bilibili Gaming",
  bilibili: "Bilibili Gaming",
  tes: "Top Esports",
  jdg: "JD Gaming",
  ig: "Invictus Gaming",
  t1: "T1",
  geng: "Gen.G",
  "gen g": "Gen.G",
  hle: "Hanwha Life Esports",
  drx: "DRX",
  kt: "KT Rolster",
  g2: "G2 Esports",
  fnc: "Fnatic",
  faze: "FaZe Clan",
  navi: "Natus Vincere",
  vitality: "Team Vitality",
  spirit: "Team Spirit",
  liquid: "Team Liquid",
  "og": "OG",
};

/** Pick the alias table that matches the sport we think we're dealing with. */
function aliasFor(team: string, hint: string | null): string {
  const key = normalise(team);
  const tables: Record<string, Record<string, string>> = {
    "Australian Football": AFL_ALIASES,
    Rugby: NRL_ALIASES,
    Basketball: NBA_ALIASES,
    "American Football": NFL_ALIASES,
    Esports: ESPORTS_ALIASES,
  };
  if (hint && tables[hint]) return tables[hint]![key] ?? "";
  // No hint: try each table, AFL first since it's the club's staple.
  for (const table of [AFL_ALIASES, NRL_ALIASES, NBA_ALIASES, NFL_ALIASES, ESPORTS_ALIASES]) {
    if (table[key]) return table[key]!;
  }
  return "";
}

/**

 * Look each team in the bet up in the fixture list and return the LATEST upcoming
 * fixture that matches, i.e. the leg that settles last.
 */
export async function findFixtureStart(bet: FixtureInput): Promise<FixtureHit | null> {
  // Races aren't in any team fixture list, so don't guess a runner as a club.
  if (isRacing(bet)) return null;
  const teams = candidateTeams(bet).slice(0, 6);
  if (!teams.length) return null;
  const hint = sportHint(bet);
  const now = Date.now();

  /** Nearest upcoming fixture for one leg of the bet. */
  async function lookupTeam(team: string): Promise<FixtureHit | null> {
    // Australian clubs are usually listed with their full name ("Carlton Football Club"),
    // so try a few spellings at once rather than one after another.
    const variants = [team, aliasFor(team, hint), `${team} Football Club`, `${team} FC`].filter(Boolean);
    const searches = await Promise.all(
      variants.map((variant) =>
        getJson(
          `https://www.thesportsdb.com/api/v1/json/${apiKey()}/searchteams.php?t=${encodeURIComponent(variant)}`,
        ),
      ),
    );

    let match: Record<string, string> | undefined;
    for (const search of searches) {
      const found = (search?.["teams"] as Record<string, string>[] | null) ?? [];
      if (!found.length) continue;
      match =
        found.find((candidate) => {
          if (hint && candidate["strSport"] !== hint) return false;
          return mentions(candidate["strTeam"] ?? "", team);
        }) ?? (hint ? found.find((candidate) => candidate["strSport"] === hint) : found[0]);
      if (match?.["idTeam"]) break;
    }
    if (!match?.["idTeam"]) return null;

    const upcoming = await getJson(
      `https://www.thesportsdb.com/api/v1/json/${apiKey()}/eventsnext.php?id=${match["idTeam"]}`,
    );
    const events = (upcoming?.["events"] as Record<string, string>[] | null) ?? [];
    for (const event of events) {
      const stamp = event["strTimestamp"];
      if (!stamp) continue;
      // TheSportsDB timestamps are UTC without a zone marker.
      const when = new Date(`${stamp.replace(" ", "T")}${/[zZ]|[+-]\d\d:?\d\d$/.test(stamp) ? "" : "Z"}`);
      if (Number.isNaN(when.getTime())) continue;
      if (when.getTime() < now - 3 * 60 * 60 * 1000) continue;
      if (when.getTime() > now + 400 * 24 * 60 * 60 * 1000) continue;
      if (!mentions(event["strEvent"] ?? "", team)) continue;
      return { iso: when.toISOString(), event: event["strEvent"] ?? "", league: event["strLeague"] ?? null };
    }
    return null;
  }

  // Every leg is looked up at the same time — this used to be a serial crawl.
  const results = await Promise.all(teams.map((team) => lookupTeam(team)));
  const hits = results.filter((hit): hit is FixtureHit => hit !== null);
  if (!hits.length) return null;
  // Latest leg decides when the whole bet can be settled.
  return hits.reduce((latest, hit) => (new Date(hit.iso) > new Date(latest.iso) ? hit : latest));
}

