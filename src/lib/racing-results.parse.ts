/**
 * Pure parsing for Racing Australia result pages. The fetch lives in
 * racing-results.server.ts so this can be checked without the network.
 */

import { cleanSelection, runnerName } from "./slipText.ts";

export type RaceRunner = {
  finish: number | null;
  cloth: number | null;
  name: string;
  scratched: boolean;
};

export type MeetingRef = {
  dateKey: string;
  state: string;
  venue: string;
  trial: boolean;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-24T02:00:00Z" → "2026Nov24" in the Sydney racing day. */
export function dateKeyFromIso(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Sydney",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const year = parts.find((part) => part.type === "year")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  if (!year || !month || !day) return null;
  return `${year}${MONTHS[Number(month) - 1]}${day}`;
}

/** "Flemington R7" → 7. A saddlecloth like "8. On A Journey" is not a race number. */
export function raceNumberFrom(...parts: (string | null | undefined)[]): number | null {
  const match = parts.filter(Boolean).join(" ").match(/\b(?:race|r)\s*(\d{1,2})\b/i);
  if (!match) return null;
  const number = Number(match[1]);
  return number >= 1 && number <= 15 ? number : null;
}

/** Track words left once the race number and the code of racing are removed. */
export function trackHint(...parts: (string | null | undefined)[]): string | null {
  const stripped = parts
    .filter(Boolean)
    .join(" ")
    .replace(/\b(race|r)\s*\d{1,2}\b/gi, " ")
    .replace(/\b(thoroughbred|horse racing|harness|greyhound|greyhounds|racing|maiden|handicap|plate|stakes)\b/gi, " ")
    .replace(/[^A-Za-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return stripped.length > 2 ? stripped : null;
}

const CANONICAL: [RegExp, string][] = [
  [/randwick/, "Royal Randwick"],
  [/rosehill/, "Rosehill Gardens"],
  [/moonee/, "Moonee Valley"],
  [/kembla/, "Kembla Grange"],
  [/gold coast/, "Gold Coast"],
  [/sunshine coast/, "Sunshine Coast"],
  [/eagle farm/, "Eagle Farm"],
  [/warwick farm/, "Warwick Farm"],
  [/murray bridge/, "Murray Bridge"],
  [/sandown/, "Sandown"],
  [/caulfield/, "Caulfield"],
  [/flemington/, "Flemington"],
  [/doomben/, "Doomben"],
  [/pakenham/, "Pakenham"],
  [/cranbourne/, "Cranbourne"],
];

/** Official venue names to try when the slip only says "Randwick". */
export function venueGuesses(hint: string): string[] {
  const guesses = [hint.trim()];
  const lower = hint.toLowerCase();
  for (const [pattern, name] of CANONICAL) {
    if (pattern.test(lower) && !guesses.includes(name)) guesses.unshift(name);
  }
  return guesses.slice(0, 3);
}

export function tracksMatch(hint: string, venue: string): boolean {
  const left = hint.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const right = venue.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (!left || !right) return false;
  if (left === right || right.includes(left) || left.includes(right)) return true;
  return venueGuesses(hint).some((guess) => {
    const name = guess.toLowerCase();
    return right === name || right.includes(name) || name.includes(right);
  });
}

export function namesMatch(a: string, b: string): boolean {
  const norm = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const left = norm(a);
  const right = norm(b);
  return left.length > 1 && left === right;
}

function decode(value: string) {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/&rsquo;|&#8217;|&apos;|&#39;/gi, "'")
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Race number → runners, from a Racing Australia results page. */
export function parseMeetingResults(html: string): Map<number, RaceRunner[]> {
  const races = new Map<number, RaceRunner[]>();
  const chunks = html.split(/<a name="Race(\d+)"/i);
  for (let index = 1; index < chunks.length; index += 2) {
    const number = Number(chunks[index]);
    const body = chunks[index + 1] ?? "";
    const next = body.search(/<a name="Race/i);
    races.set(number, parseRows(next === -1 ? body : body.slice(0, next)));
  }
  return races;
}

function parseRows(section: string): RaceRunner[] {
  const rows: RaceRunner[] = [];
  const pattern = /<tr class='(?:Even|Odd)Row(?: Scratched)?'>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(section))) {
    const row = match[1] ?? "";
    const horse = /class='horse'[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i.exec(row);
    if (!horse) continue;
    const finish = /class='Finish F(\d+)'/i.exec(row);
    const cloth = /<td style="text-align:center">\s*(\d{1,2})\s*<\/td>/i.exec(row);
    rows.push({
      finish: finish ? Number(finish[1]) : null,
      cloth: cloth ? Number(cloth[1]) : null,
      name: decode(horse[1] ?? ""),
      scratched: /Scratched/i.test(match[0] ?? "") && !finish,
    });
  }
  return rows;
}

/** Meetings linked from a Racing Australia results calendar page. */
export function parseCalendar(html: string): MeetingRef[] {
  const refs: MeetingRef[] = [];
  const seen = new Set<string>();
  const pattern = /Key=(\d{4}[A-Za-z]{3}\d{2}),([A-Z]{2,3}),([^"'&<]+)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(html))) {
    const rawVenue = (match[3] ?? "").replace(/,Trial$/i, "").trim();
    const id = `${match[1]}|${match[2]}|${rawVenue}|${/,Trial/i.test(match[3] ?? "")}`;
    if (seen.has(id)) continue;
    seen.add(id);
    refs.push({
      dateKey: match[1]!,
      state: match[2]!,
      venue: rawVenue,
      trial: /,Trial/i.test(match[3] ?? ""),
    });
  }
  return refs;
}

function ordinal(position: number) {
  const teen = position % 100;
  if (teen >= 11 && teen <= 13) return `${position}th`;
  const last = position % 10;
  if (last === 1) return `${position}st`;
  if (last === 2) return `${position}nd`;
  if (last === 3) return `${position}rd`;
  return `${position}th`;
}

/**
 * Grade one runner off a finished race. Returns null when the horse isn't in
 * the field, the race hasn't been run, or an each-way place needs a human
 * because the place dividend isn't the win odds.
 */
export function gradeRace(
  runners: RaceRunner[],
  selection: string,
  marketText: string,
): { status: "won" | "lost" | "void"; note: string } | null {
  if (!runners.length) return null;
  const wanted = runnerName(cleanSelection(selection));
  if (wanted.length < 2) return null;
  const runner = runners.find((row) => namesMatch(row.name, wanted));
  if (!runner) return null;
  if (runner.scratched) return { status: "void", note: `${runner.name} was scratched` };

  const finished = runners.some((row) => row.finish !== null);
  if (!finished || runner.finish === null) return null;

  const starters = runners.filter((row) => !row.scratched).length;
  const eachWay = /\b(each way|e\/w)\b/i.test(marketText);
  const place = eachWay || /\b(place|top [23])\b/i.test(marketText);
  const placesPaid = starters >= 8 ? 3 : starters >= 5 ? 2 : 1;
  const where = `${runner.name} finished ${ordinal(runner.finish)}`;

  if (runner.finish === 1) return { status: "won", note: where };
  if (place && !eachWay && runner.finish <= placesPaid) return { status: "won", note: `${where} — placed` };
  if (eachWay && runner.finish <= placesPaid) return null;
  return { status: "lost", note: where };
}

/**
 * A model is not allowed to pay a horse unless the search text actually names
 * it as the winner, and not allowed to call it a loss unless a finishing
 * position is written next to it. Stops a misread slip being guessed home.
 */
export function webConfirmsRunner(selection: string, web: string, status: "won" | "lost"): boolean {
  const name = runnerName(selection).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  if (name.length < 3 || !web) return false;
  const hay = web.toLowerCase().replace(/&[#a-z0-9]+;/g, " ").replace(/[^a-z0-9]+/g, " ");
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  const place = "2nd|3rd|4th|5th|6th|7th|8th|9th|10th|unplaced";
  const patterns =
    status === "won"
      ? [
          new RegExp(`\\b(?:winner|won by)\\s+${escaped}\\b`),
          new RegExp(`\\b1(?:st)?\\s+${escaped}\\b`),
          new RegExp(`\\b${escaped}\\s+\\(?1st\\)?\\b`),
          new RegExp(`\\b${escaped}\\s+won\\b`),
        ]
      : [
          new RegExp(`\\b${escaped}\\b(?:\\s+\\w+){0,4}\\s+(?:${place})\\b`),
          new RegExp(`\\b(?:${place})\\s+${escaped}\\b`),
        ];
  return patterns.some((pattern) => pattern.test(hay));
}
