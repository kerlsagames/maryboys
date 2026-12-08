import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { combineLegs } from "@/lib/slips.parse";
import { cleanLabel, cleanSelection, looksLikeBonus, selectionNoise } from "@/lib/slipText";
import { lookupEventStart, verifyEventStart } from "@/lib/slips.lookup.server";
import { findFixtureStart } from "@/lib/fixtures.server";


export type ExtractedLeg = {
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  home_team: string | null;
  away_team: string | null;
  selection: string;
  market_type: string;
  line: number | null;
  odds: number | null;
  event_start: string | null;
};

export type ExtractedBet = {
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  home_team: string | null;
  away_team: string | null;
  selection: string | null;
  market_type: string;
  line: number | null;
  bet_type: string;
  stake: number | null;
  odds: number | null;
  event_start: string | null;
  /** Bookmaker bonus / free bet. The stake is not the punter's own money. */
  is_bonus: boolean;
  confidence: "high" | "medium" | "low";
  warnings: string[];
  /** Each leg of a multi, so the tracker can tick them off one by one. */
  legs: ExtractedLeg[];
};

const SYSTEM_PROMPT = `You read Australian sportsbook bet slip screenshots (Ladbrokes, Sportsbet, TAB and similar) and return structured JSON.

Rules:
- Return ONLY ONE JSON object, no prose, no markdown fences, and NEVER a JSON array. A multi is still one object: summarise its legs in "selection" separated by " + ".
- For a MULTI you must ALSO return a "legs" array with one object per leg, in the order shown on the slip, each with: sport, competition, event_name, home_team, away_team, selection, market_type, line, odds (that leg's own price), event_start (that leg's own ISO start time, worked out with the same rules as below). A mixed multi has DIFFERENT sports per leg — never stamp one sport across all legs. Leave "legs" out for a single.
- market_type must be one of: "h2h" (match/team to win), "line" (handicap/line), "total" (over/under totals), "multi" (more than one leg), "racing" (horses/greyhounds), "other" (player props, anything else).

- bet_type is "single" or "multi".
- line: the handicap or total number as a signed number where relevant, otherwise null.
- home_team / away_team: the two teams of the match, home team first when the slip shows "A v B". null for racing.
- sport, competition and event_name must NEVER be null when you can work them out. Read the market/heading text on the slip, and otherwise infer from the selection using your own knowledge: an AFL player named in a Brownlow/Coleman/Rising Star market is sport "AFL" with competition and event_name like "AFL Brownlow 2026"; an NRL market is "NRL"; a soccer market names its league. Only leave them null if the slip is truly unreadable, and then add a warning.
- selection: the name that was backed and nothing else. Copy the letters you can actually read. Do not invent characters, and do not include icons, badges, percent signs, brackets, barrier numbers or the market name.
  - A head-to-head leg is just the team, e.g. "Houston Rockets". Never "% Houston Rockets" and never "Houston Rockets head to head".
  - A horse or greyhound is exactly one saddlecloth and the runner, e.g. "5. Presser" or "8. On A Journey". The race number goes in event_name ("Randwick R7"), not in the selection. If the slip shows a barrier as well as a saddlecloth, keep only the saddlecloth — the number printed as "N." immediately before the name. Never write two numbers.
  - Use normal title case ("On A Journey", "Houston Rockets"). Other markets stay as printed, e.g. "Under 42.5", "Nick Daicos 25+ disposals".
- is_bonus: true only when the slip is a bookmaker bonus bet, free bet, bet return or bonus cash — the stake is not cash the punter paid. A "BONUS BET" banner or a stake line that says bonus counts. false for a normal cash bet.
- stake and odds as plain numbers (odds in decimal form). The stake is still the token amount on a bonus bet.
- event_start: the ISO 8601 time (with timezone) when the event STARTS — never a finish time, settlement time, cash-out time, or the timestamp of when the bet was placed. Work it out in this order: (1) a printed date/time on the slip, read the am/pm exactly as shown (assume Australia/Melbourne when a time has no zone; if a bare time has no am/pm, choose the half of the day that matches how that sport is normally scheduled and warn that it was inferred); (2) a countdown or relative timer on the slip such as "9m", "1h 20m", "Starts in 45m", "Live" or a clock icon with minutes next to it — add that offset to the current time given below (treat "Live"/"In play" as the current time); (3) your own knowledge of the event — for a season-long award or futures market (e.g. Brownlow Medal, Rising Star, premiership, Grand Final) use the known presentation/decision date for that year, and for a scheduled fixture, esports match or tournament use the known date of that match. Only return null when none of these work, and add a warning saying so.
- event_start_text: copy the exact date/time or countdown text you read off the slip (e.g. "Sat 22 Aug 7:54am" or "9m"), or null if there wasn't one.
- Esports slips (CS2, Dota 2, League of Legends, Valorant, Rocket League, EA FC) almost always show a countdown rather than a date — use the countdown rule above rather than returning null.
- Racing slips (horses, greyhounds, harness): always capture the track/venue and race number in event_name, e.g. "Flemington R7" or "Randwick R4 + Sandown R2" for a multi, and put each runner in selection as one saddlecloth and the name, e.g. "5. Presser". competition is the code, e.g. "Thoroughbred racing", "Greyhounds". Race meetings run to a published schedule, so if the slip shows no time, work out when the next meeting at that track is from the venue name and add a warning that it was inferred.
- When you infer rather than read the date, add a warning like "Event start estimated from the 9m countdown on the slip".
- warnings: short strings for anything unreadable or guessed.
- confidence: "high" only when stake, odds and selection are all clearly legible.
- You may be given SEVERAL screenshots of the SAME bet (a long multi split across images). Treat them as one bet: combine every leg, use the single stake/odds/potential return shown, and set bet_type "multi" with market_type "multi" when there is more than one leg.`;

export const extractBetSlip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { slipPaths: string[] }) => {
    const paths = (input?.slipPaths ?? []).filter((path) => typeof path === "string" && path.length > 0);
    if (!paths.length) throw new Error("At least one screenshot is required");
    return { slipPaths: paths.slice(0, 6) };
  })
  .handler(async ({ data, context }): Promise<ExtractedBet> => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) throw new Error("AI is not configured for this app yet.");

    /** Base64 data URLs — the slow path, only used if signed links don't work. */
    async function loadDataUrls(): Promise<string[]> {
      return Promise.all(
        data.slipPaths.map(async (slipPath) => {
          const download = await context.supabase.storage.from("bet-slips").download(slipPath);
          if (download.error || !download.data) throw new Error("Could not open that screenshot.");

          const bytes = new Uint8Array(await download.data.arrayBuffer());
          let binary = "";
          for (let i = 0; i < bytes.length; i += 8192) {
            binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
          }
          return `data:${download.data.type || "image/png"};base64,${btoa(binary)}`;
        }),
      );
    }

    // Fast path: hand the model short-lived signed links so we never download the
    // screenshots into this worker or inflate them ~33% as base64.
    let usingLinks = true;
    let images: string[] = [];
    const signed = await context.supabase.storage.from("bet-slips").createSignedUrls(data.slipPaths, 900);
    if (!signed.error && signed.data?.length === data.slipPaths.length) {
      images = signed.data.map((row) => row.signedUrl ?? "").filter(Boolean);
      if (images.length !== data.slipPaths.length) images = [];
    }
    if (!images.length) {
      usingLinks = false;
      images = await loadDataUrls();
    }



    /** Ask a model to read the slip and return the parsed JSON object, or null when unreadable. */
    async function readWith(model: string): Promise<Record<string, unknown> | null> {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Extract this bet slip${images.length > 1 ? ` (${images.length} screenshots of the same bet)` : ""}. The current date and time is ${new Date().toISOString()} (Australia/Melbourne club), so any countdown on the slip is relative to that.`,
                },
                ...images.map((url) => ({ type: "image_url" as const, image_url: { url } })),
              ],
            },
          ],
        }),
      });

      if (!response.ok) {
        const detail = await response.text();
        console.error("slip extraction failed", model, response.status, detail);
        if (response.status === 429) throw new Error("AI is busy right now — try again in a moment.");
        if (response.status === 402) throw new Error("The club's AI credits have run out.");
        return null;
      }

      const payload = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const raw = payload.choices?.[0]?.message?.content ?? "";
      // Strip markdown fences, then take the outermost object OR array — the model
      // sometimes returns an array of bets/legs instead of one object.
      const body = raw.replace(/```[a-z]*/gi, "").trim();
      const objStart = body.indexOf("{");
      const arrStart = body.indexOf("[");
      const useArray = arrStart !== -1 && (objStart === -1 || arrStart < objStart);
      const slice = useArray
        ? body.slice(arrStart, body.lastIndexOf("]") + 1)
        : body.slice(objStart, body.lastIndexOf("}") + 1);
      let value: unknown;
      try {
        value = JSON.parse(slice);
      } catch {
        console.error("slip extraction returned unparseable content", model, body.slice(0, 400));
        return null;
      }
      if (Array.isArray(value)) return combineLegs(value as Record<string, unknown>[]);
      return value && typeof value === "object" ? (value as Record<string, unknown>) : null;

    }

    const parsedNoise = (candidate: Record<string, unknown> | null) => {
      if (!candidate) return 0;
      const bits = [candidate["selection"]];
      if (Array.isArray(candidate["legs"])) {
        for (const leg of candidate["legs"]) {
          if (leg && typeof leg === "object") bits.push((leg as Record<string, unknown>)["selection"]);
        }
      }
      return bits.reduce<number>(
        (sum, bit) => sum + selectionNoise(typeof bit === "string" ? bit : ""),
        0,
      );
    };

    const readable = (candidate: Record<string, unknown> | null) => {
      if (!candidate) return false;
      const stake = Number(String(candidate["stake"] ?? "").replace(/[^0-9.\-]/g, ""));
      const odds = Number(String(candidate["odds"] ?? "").replace(/[^0-9.\-]/g, ""));
      const selection = typeof candidate["selection"] === "string" && candidate["selection"].trim();
      return Boolean(stake && odds && selection);
    };

    let usedPro = false;
    let parsed = await readWith("google/gemini-2.5-flash");
    // If the signed links couldn't be fetched, retry once with the images inlined.
    if (!parsed && usingLinks) {
      usingLinks = false;
      images = await loadDataUrls();
      parsed = await readWith("google/gemini-2.5-flash");
    }
    // Faded, cropped or photographed-off-a-screen slips often beat flash — fall back to the stronger model.
    if (!readable(parsed)) {
      usedPro = true;
      const retry = await readWith("google/gemini-2.5-pro");
      if (readable(retry) || (!parsed && retry)) parsed = retry;
    }
    // A complete read can still be full of slip chrome (a "%", a ")", two cloth
    // numbers). Ask the stronger model once and keep the cleaner transcription.
    if (!usedPro && readable(parsed) && parsedNoise(parsed) > 0) {
      const retry = await readWith("google/gemini-2.5-pro");
      if (readable(retry) && parsedNoise(retry) < parsedNoise(parsed)) parsed = retry;
    }

    if (!parsed) {
      throw new Error("Could not read that screenshot — try a clearer, uncropped shot of the slip.");
    }


    const num = (value: unknown) => {
      const parsedNumber = typeof value === "string" ? Number(value.replace(/[^0-9.\-]/g, "")) : Number(value);
      return Number.isFinite(parsedNumber) ? parsedNumber : null;
    };
    const str = (value: unknown) => (typeof value === "string" && value.trim() ? value.trim() : null);

    const market = str(parsed["market_type"]) ?? "other";

    const labelled = (value: unknown) => {
      const text = str(value);
      return text ? cleanLabel(text) || null : null;
    };
    const rawSelection = str(parsed["selection"]);
    const selection = rawSelection ? cleanSelection(rawSelection) || null : null;

    const base = {
      sport: labelled(parsed["sport"]),
      competition: labelled(parsed["competition"]),
      event_name: labelled(parsed["event_name"]),
      home_team: labelled(parsed["home_team"]),
      away_team: labelled(parsed["away_team"]),
      selection,
    };

    const warnings = Array.isArray(parsed["warnings"])
      ? (parsed["warnings"] as unknown[]).filter((item): item is string => typeof item === "string")
      : [];
    if (rawSelection && selection && selection !== rawSelection) {
      warnings.push("Tidied stray characters out of the selection — check the name.");
    }

    let eventStart = str(parsed["event_start"]);

    // The slow part of a scan is re-sending every screenshot for a second opinion on
    // the start time. Skip it when the slip clearly printed a start time that reads as
    // a sensible upcoming event — only re-read when the time is missing or suspect.
    const printedText = str(parsed["event_start_text"]);
    const startedAt = eventStart ? new Date(eventStart).getTime() : NaN;
    const startLooksSound =
      Boolean(printedText) &&
      Number.isFinite(startedAt) &&
      startedAt > Date.now() - 6 * 60 * 60 * 1000 &&
      startedAt < Date.now() + 400 * 24 * 3_600_000;


    const [verified, fixture] = await Promise.all([
      startLooksSound ? Promise.resolve(null) : verifyEventStart(apiKey, images, base, eventStart),
      findFixtureStart(base),
    ]);

    if (verified?.iso) {
      const first = eventStart ? new Date(eventStart).getTime() : NaN;
      const second = new Date(verified.iso).getTime();
      const gapHours = Number.isFinite(first) ? Math.abs(first - second) / 3_600_000 : Infinity;
      if (!Number.isFinite(first) || gapHours > 0.5) {
        eventStart = verified.iso;
        if (Number.isFinite(first)) {
          warnings.push(
            gapHours > 11 && gapHours < 13
              ? "Two readings of the start time disagreed by 12 hours (am/pm) — using the checked one, confirm it's right."
              : "Start time corrected on a second read — double-check it.",
          );
        }
      }
      if (verified.source === "knowledge") {
        warnings.push("Start time inferred from the fixture, not printed on the slip — double-check it.");
      }
    }

    // The draw beats any reading of the slip: trust the looked-up fixture.

    if (fixture) {
      const current = eventStart ? new Date(eventStart).getTime() : NaN;
      const real = new Date(fixture.iso).getTime();
      const gapHours = Number.isFinite(current) ? Math.abs(current - real) / 3_600_000 : Infinity;
      if (!Number.isFinite(current) || gapHours > 0.5) {
        eventStart = fixture.iso;
        warnings.push(
          `Start time set from the fixture list (${fixture.event}${fixture.league ? `, ${fixture.league}` : ""}).`,
        );
      }
    }

    if (!eventStart) {
      // No fixture match and the slip didn't print a start time — fall back to the model.
      const looked = await lookupEventStart(apiKey, base);
      if (looked) {
        eventStart = looked;
        warnings.push("Event start looked up from the fixture list — double-check it.");
      }
    }


    // A freshly placed bet can't have already started. When the read says otherwise the
    // date was misread, so throw it away and work the fixture out from the draw instead.
    if (eventStart) {
      const when = new Date(eventStart).getTime();
      if (Number.isFinite(when) && when < Date.now() - 60 * 60 * 1000) {
        const looked = await lookupEventStart(apiKey, base);
        const lookedAt = looked ? new Date(looked).getTime() : NaN;
        if (Number.isFinite(lookedAt) && lookedAt > Date.now() - 60 * 60 * 1000) {
          eventStart = looked;
          warnings.push(
            "The slip read as already started, so the start time was taken from the fixture draw instead — double-check it.",
          );
        } else {
          warnings.push("The start time reads as already past — check it before saving.");
        }
      }
    }


    const rawLegs = Array.isArray(parsed["legs"]) ? (parsed["legs"] as unknown[]) : [];
    const legs: ExtractedLeg[] = rawLegs
      .filter((leg): leg is Record<string, unknown> => Boolean(leg) && typeof leg === "object")
      .map((leg) => {
        const legMarket = str(leg["market_type"]) ?? "other";
        return {
          sport: str(leg["sport"]) ?? base.sport,
          competition: str(leg["competition"]) ?? base.competition,
          event_name: str(leg["event_name"]),
          home_team: str(leg["home_team"]),
          away_team: str(leg["away_team"]),
          selection: cleanSelection(str(leg["selection"]) ?? ""),
          market_type: ["h2h", "line", "total", "racing", "other"].includes(legMarket) ? legMarket : "other",
          line: num(leg["line"]),
          odds: num(leg["odds"]),
          event_start: str(leg["event_start"]),
        };
      })
      .filter((leg) => leg.selection.length > 0);

    const legChanged = rawLegs.some((leg) => {
      if (!leg || typeof leg !== "object") return false;
      const original = str((leg as Record<string, unknown>)["selection"]);
      return Boolean(original && cleanSelection(original) !== original);
    });
    if (legChanged && !warnings.some((warning) => warning.startsWith("Tidied stray"))) {
      warnings.push("Tidied stray characters out of a leg — check the name.");
    }

    const isBonus =
      parsed["is_bonus"] === true ||
      looksLikeBonus(rawSelection, base.event_name, base.competition, base.sport, ...warnings);
    if (isBonus) {
      warnings.push("Bonus bet — it won't count towards spend, and a win pays the profit only.");
    }

    // Per-leg start times used to be worked out here, which added several AI calls
    // to every scan. They're now resolved by the leg sweep in the background, so
    // the punter isn't left staring at the scanner.



    return {
      ...base,
      market_type: ["h2h", "line", "total", "multi", "racing", "other"].includes(market) ? market : "other",
      line: num(parsed["line"]),
      bet_type: str(parsed["bet_type"]) === "multi" || legs.length > 1 ? "multi" : "single",
      stake: num(parsed["stake"]),
      odds: num(parsed["odds"]),
      is_bonus: isBonus,
      event_start: eventStart,
      confidence: (["high", "medium", "low"] as const).includes(parsed["confidence"] as "high")
        ? (parsed["confidence"] as ExtractedBet["confidence"])
        : "low",
      warnings,
      legs: legs.length > 1 ? legs : [],
    };

  });

