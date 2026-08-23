/**
 * Sport labelling for the wins stats.
 *
 * Slips, the scanner and 13 years of hand-typed history all label the same thing
 * a dozen different ways: "Multi", "Mixed multi", "Thoroughbred racing", or just
 * a horse's name with no sport at all. This folds every variant into one clean
 * bucket so the wins list groups properly.
 */

type Rule = { label: string; test: RegExp };

/** Order matters: the first match wins, so put the specific ones first. */
const RULES: Rule[] = [
  { label: "Horse racing", test: /\b(thoroughbred|horse ?racing|gallop(s|ing)?|each ?way|e\/?w|\br\d{1,2}\b|race \d|randwick|flemington|rosehill|caulfield|moonee valley|eagle farm|doomben|melbourne cup|cox plate|everest|group [123])\b/i },
  { label: "Greyhounds", test: /\b(greyhound|dogs? racing|the dogs)\b/i },
  { label: "Harness racing", test: /\b(harness|trots|pacing|pacer)\b/i },
  { label: "AFL", test: /\b(afl|aflw|australian rules|aussie rules|brownlow|coleman|magpies|blues|hawks|crows|dockers|eagles|swans|tigers|bombers|demons|saints|suns|giants|gws|port adelaide|geelong cats)\b/i },
  { label: "NRL", test: /\b(nrl|rugby league|state of origin|nrlw|dally m)\b/i },
  { label: "Rugby union", test: /\b(rugby union|super rugby|wallabies|six nations|bledisloe)\b/i },
  { label: "Soccer", test: /\b(soccer|football club|premier league|epl|la ?liga|serie a|bundesliga|ligue 1|a-?league|champions league|uefa|fifa|world cup|socceroos|matildas)\b/i },
  { label: "Cricket", test: /\b(cricket|bbl|big bash|test match|odi|t20|ipl|ashes)\b/i },
  { label: "Tennis", test: /\b(tennis|atp|wta|australian open|wimbledon|roland garros|us open tennis)\b/i },
  { label: "Table tennis", test: /\b(table tennis|ping ?pong|tt cup|setka)\b/i },
  { label: "Basketball", test: /\b(basketball|nbl|nba|wnba|euroleague)\b/i },
  { label: "NFL", test: /\b(nfl|american football|super bowl|ncaaf)\b/i },
  { label: "Baseball", test: /\b(baseball|mlb|npb|kbo)\b/i },
  { label: "Ice hockey", test: /\b(ice hockey|nhl|khl)\b/i },
  { label: "Golf", test: /\b(golf|pga|masters tournament|liv golf|open championship)\b/i },
  { label: "Boxing / MMA", test: /\b(boxing|mma|ufc|bellator|fight night|heavyweight)\b/i },
  { label: "Esports", test: /\b(esports?|e-?sports|cs ?:?go|cs2|counter[- ]strike|dota|league of legends|lol series|valorant|rocket league|overwatch|starcraft|call of duty)\b/i },
  { label: "Darts", test: /\b(darts|pdc|bdo)\b/i },
  { label: "Snooker", test: /\b(snooker|pool \(|billiards)\b/i },
  { label: "Motorsport", test: /\b(motorsport|formula ?1|f1|nascar|motogp|supercars|indycar)\b/i },
  { label: "Cycling", test: /\b(cycling|tour de france|giro|vuelta)\b/i },
  { label: "Novelty", test: /\b(politics|election|eurovision|bachelor|survivor|award|oscars|logies)\b/i },
  { label: "Multi", test: /\b(mixed multi|multi(ple)?s?|same ?game multi|sgm|parlay|acca|accumulator)\b/i },
];

/** Anything the rules can't place. */
const FALLBACK = "Other";

const IGNORE = /^(bet|n\/?a|none|unknown|other|sport|-|â€”|)$/i;

/**
 * Fold a raw sport label (plus any surrounding bet text) into one canonical
 * sport bucket. Pass the description/selection so history rows with no sport at
 * all still land somewhere sensible.
 */
export function normalizeSport(
  sport: string | null | undefined,
  ...context: (string | null | undefined)[]
): string {
  const raw = (sport ?? "").trim();
  const haystack = [raw, ...context].filter(Boolean).join(" ");

  for (const rule of RULES) {
    if (rule.test.test(haystack)) return rule.label;
  }

  // No rule hit: keep a real-looking label as-is (tidied), otherwise bucket it.
  if (raw && !IGNORE.test(raw)) {
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  }
  return FALLBACK;
}
