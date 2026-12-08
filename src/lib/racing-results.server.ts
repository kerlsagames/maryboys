/**
 * Thoroughbred results from Racing Australia. Horse races publish a finishing
 * order, so a win or a loss is read off that page instead of asking a model
 * to guess. Greyhounds and harness aren't on this feed and stay on the
 * other settlement path.
 */

import {
  dateKeyFromIso,
  gradeRace,
  namesMatch,
  parseCalendar,
  parseMeetingResults,
  raceNumberFrom,
  trackHint,
  tracksMatch,
  venueGuesses,
  type MeetingRef,
} from "./racing-results.parse.ts";
import { runnerName } from "./slipText.ts";
import { isRacing } from "./racing.ts";

const STATES = ["NSW", "VIC", "QLD", "WA", "SA", "TAS", "ACT", "NT"] as const;
const CALENDAR = "https://www.racingaustralia.horse/FreeFields/Calendar_Results.aspx?State=";
const RESULTS = "https://www.racingaustralia.horse/FreeFields/Results.aspx?Key=";

const cache = new Map<string, { at: number; text: string }>();
const TTL_MS = 30 * 60 * 1000;

export type RacingGradeInput = {
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  selection: string;
  market_type: string;
  event_start: string | null;
  placed_at?: string | null;
};

async function fetchText(url: string): Promise<string | null> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.text;
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; MaryboysPunters/1.0)",
        Accept: "text/html",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const text = await response.text();
    if (!/class='horse'/i.test(text) && /not currently available/i.test(text)) return null;
    cache.set(url, { at: Date.now(), text });
    return text;
  } catch (error) {
    console.error("racing results fetch failed", url, error);
    return null;
  }
}

function resultUrl(dateKey: string, state: string, venue: string) {
  return `${RESULTS}${dateKey},${state},${venue.replace(/ /g, "%20")}`;
}

function pageHasRunner(html: string, raceNo: number | null, horse: string) {
  const races = parseMeetingResults(html);
  const lists = raceNo ? [races.get(raceNo) ?? []] : [...races.values()];
  return lists.some((rows) => rows.some((row) => namesMatch(row.name, horse)));
}

/** Grade a horse bet from the published finishing order. Null when we can't prove it. */
export async function gradeThoroughbred(
  bet: RacingGradeInput,
): Promise<{ status: "won" | "lost" | "void"; note: string } | null> {
  const text = [bet.sport, bet.competition, bet.event_name, bet.market_type].filter(Boolean).join(" ");
  if (/greyhound|harness|\btrot|\bdogs?\b/i.test(text)) return null;
  if (!isRacing(bet.sport, bet.competition, bet.event_name, bet.selection, bet.market_type)) return null;

  const dateKey = dateKeyFromIso(bet.event_start) ?? dateKeyFromIso(bet.placed_at);
  const horse = runnerName(bet.selection);
  if (!dateKey || horse.length < 2) return null;

  const raceNo = raceNumberFrom(bet.event_name, bet.competition, bet.selection);
  const hint = trackHint(bet.event_name, bet.competition);
  const html = await findMeeting(dateKey, hint, raceNo, horse);
  if (!html) return null;

  const races = parseMeetingResults(html);
  const named = [...races.values()].find((rows) => rows.some((row) => namesMatch(row.name, horse)));
  const numbered = raceNo ? races.get(raceNo) : undefined;
  const inNumbered = numbered?.some((row) => namesMatch(row.name, horse));
  const runners = inNumbered ? numbered : named;
  if (!runners?.length) return null;

  const market = `${bet.market_type} ${bet.selection} ${bet.competition ?? ""}`;
  const graded = gradeRace(runners, bet.selection, market);
  if (!graded) return null;
  const where = raceNo ? `R${raceNo}` : "the race";
  return { status: graded.status, note: `${graded.note} (${hint ? `${hint} ` : ""}${where})` };
}

async function findMeeting(
  dateKey: string,
  hint: string | null,
  raceNo: number | null,
  horse: string,
): Promise<string | null> {
  const calendars = await Promise.all(STATES.map((state) => fetchText(CALENDAR + state)));
  const meetings = calendars.flatMap((html) => (html ? parseCalendar(html) : []));
  const onDay = meetings.filter((meeting) => meeting.dateKey === dateKey && !meeting.trial);
  const matched = hint ? onDay.filter((meeting) => tracksMatch(hint, meeting.venue)) : [];
  const fromCalendar = await firstMeetingPage(matched.length ? matched : hint ? [] : onDay.slice(0, 8), raceNo, horse, Boolean(hint && matched.length === 1));
  if (fromCalendar) return fromCalendar;
  if (!hint) return null;

  for (const venue of venueGuesses(hint)) {
    const pages = await Promise.all(
      STATES.map(async (state) => ({ state, html: await fetchText(resultUrl(dateKey, state, venue)) })),
    );
    const hit = pages.find((page) => page.html && pageHasRunner(page.html, raceNo, horse));
    if (hit?.html) return hit.html;
    const any = pages.find((page) => page.html && /class='horse'/i.test(page.html));
    if (any?.html && venueGuesses(hint)[0] === venue) return any.html;
  }
  return null;
}

async function firstMeetingPage(
  meetings: MeetingRef[],
  raceNo: number | null,
  horse: string,
  acceptSoleMatch: boolean,
) {
  for (const meeting of meetings.slice(0, 8)) {
    const html = await fetchText(resultUrl(meeting.dateKey, meeting.state, meeting.venue));
    if (!html) continue;
    if (pageHasRunner(html, raceNo, horse) || acceptSoleMatch) return html;
  }
  return null;
}
