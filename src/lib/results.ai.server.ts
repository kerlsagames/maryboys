/**
 * AI result resolver — the fallback (and only) way to settle bets that a plain
 * fixture feed can't grade: multis, racing, player props, futures and awards.
 * It only ever returns a settlement when the model is confident, otherwise the
 * bet is left pending for another sweep or for the commish.
 */

import { isRacing } from "./racing";
import { webConfirmsRunner } from "./racing-results.parse";
import { cleanSelection, runnerName } from "./slipText";

export type ResolvableBet = {
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  home_team: string | null;
  away_team: string | null;
  selection: string;
  market_type: string;
  bet_type: string;
  line: number | null;
  event_start: string | null;
  /** When the punter placed it — anchors which round/event the leg refers to. */
  placed_at?: string | null;
};

export type AiResolution = {
  status: "won" | "lost" | "void" | "unknown";
  note: string;
  confidence: "high" | "medium" | "low";
};

/** Market wording that only confuses a search engine. */
const MARKET_NOISE =
  /\b(match betting|winner 2-?way|head to head|h2h|to win|money ?line|match result|2-?way|1x2|outright)\b/gi;

/** Sport labels that carry no search value. */
const USELESS_SPORT = /^(multi|multiple|other|sport|n\/?a|unknown)$/i;

/** Search phrases that will surface the actual result of this bet. */
function resultQueries(bet: ResolvableBet): string[] {
  const when = bet.event_start ?? bet.placed_at ?? null;
  const date = when
    ? new Date(when).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })
    : "";
  const sport = [bet.sport, bet.competition]
    .filter((part): part is string => Boolean(part) && !USELESS_SPORT.test(part!.trim()))
    .join(" ");
  const match =
    bet.home_team && bet.away_team ? `${bet.home_team} vs ${bet.away_team}` : (bet.event_name ?? "");
  // "Richard Krejci Match Betting" -> "Richard Krejci": the market wording buries
  // the only searchable thing in the leg (the player/team name).
  const cleaned = cleanSelection(bet.selection);
  const subject = runnerName(cleaned).replace(MARKET_NOISE, " ").replace(/\s+/g, " ").trim();

  const racing = isRacing(bet.sport, bet.competition, bet.event_name, cleaned, bet.market_type);
  const queries = [
    racing ? `${subject} ${bet.event_name ?? ""} ${date} horse racing result winner`.replace(/\s+/g, " ").trim() : "",
    match ? `${match} ${sport} ${date} result score`.replace(/\s+/g, " ").trim() : "",
    `${subject} ${sport} ${date} result`.replace(/\s+/g, " ").trim(),
    `${subject} ${date} final score`.replace(/\s+/g, " ").trim(),
    `${subject} live score result today`.replace(/\s+/g, " ").trim(),
    match || bet.event_name ? `${match || bet.event_name} final score` : "",
  ];
  return [...new Set(queries.filter((query) => query.length > 6))];
}


const SYSTEM_PROMPT = `You settle sports bets for an Australian punters club. You are given one bet and must decide whether it WON, LOST or was VOIDED, based on the actual result of the event.

Return ONLY a JSON object:
{"status":"won"|"lost"|"void"|"unknown","note":"<short plain-English result, e.g. 'Carlton 92 def Bulldogs 78'>","confidence":"high"|"medium"|"low"}

Rules:
- "unknown" whenever the event has not finished, you don't know the result, or you'd be guessing. Never invent a scoreline.
- A MULTI only wins if EVERY leg won. If any leg lost, the multi lost. If a leg was voided/scratched but the rest won, treat the multi as won at reduced odds and say so in the note (status "won").
- Racing: a place bet needs the finishing position; a win bet needs the winner. A scratched runner is "void". "won" only when the search results name that exact horse as the winner (1st). A different winner means "lost". If those results are not in the search text, answer "unknown" — do not guess a horse race from memory.
- Line/handicap bets: apply the handicap to the final margin. Exactly on the line is "void" (push). Totals: exactly on the total is "void".
- Season awards and futures (Brownlow, Coleman, premiership) are only settled once the award has actually been presented or the season decided; otherwise "unknown".
- confidence "high" only when the web search results below clearly show the finished result of every leg (a final score, a winner, a finishing position). Your own memory is NOT enough for "high" — your training data does not include this season.
- The search results are live and beat anything you remember. Read them carefully: they may cover a different round, date or event, in which case ignore them and answer "unknown".
- Any sport counts — table tennis, esports (CS2, Dota 2, LoL, Valorant), darts, snooker, obscure leagues — grade them the same way from the search results.
- Check the DATE: only use a search result whose match date is the same day (or within a day) of the bet's event date. A result from a different round, tournament or season is worthless — answer "unknown" instead. Say the date you matched in the note.
- The note must be short (under 140 characters) and mention the deciding score, winner or finishing position.`;

/** Ask the model for the result of a bet, grounded in live web search. Returns null when the call fails. */
export async function resolveBetWithAI(apiKey: string, bet: ResolvableBet): Promise<AiResolution | null> {
  const details = [
    `Market type: ${bet.market_type}`,
    `Bet type: ${bet.bet_type}`,
    bet.sport ? `Sport: ${bet.sport}` : null,
    bet.competition ? `Competition: ${bet.competition}` : null,
    bet.event_name ? `Event: ${bet.event_name}` : null,
    bet.home_team || bet.away_team
      ? `Teams: ${[bet.home_team, bet.away_team].filter(Boolean).join(" v ")}`
      : null,
    bet.line !== null ? `Line/total: ${bet.line}` : null,
    `Selection(s) backed: ${bet.selection}`,
    bet.event_start ? `Event start (best guess, may be wrong): ${bet.event_start}` : null,
    bet.placed_at ? `Bet placed: ${bet.placed_at} (the event is the first one after this)` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const { searchContext } = await import("./websearch.server");
  const web = await searchContext(resultQueries(bet), 5, 3);

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Current date and time: ${new Date().toISOString()}\n\n${details}\n\n${
              web ? `Live web search results:\n${web}` : "Live web search returned nothing useful."
            }`,
          },
        ],
      }),
    });


    if (!response.ok) {
      console.error("ai settlement call failed", response.status, await response.text());
      return null;
    }

    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = (payload.choices?.[0]?.message?.content ?? "").replace(/```[a-z]*/gi, "").trim();
    const slice = raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
    const value = JSON.parse(slice) as Record<string, unknown>;

    let status = String(value["status"] ?? "unknown").toLowerCase();
    let confidence = String(value["confidence"] ?? "low").toLowerCase();
    const note = typeof value["note"] === "string" ? value["note"].trim().slice(0, 200) : "";

    // A horse is only paid, or called a loser, when the search text shows the
    // finishing order. The model's own note is not evidence.
    if (isRacing(bet.sport, bet.competition, bet.event_name, bet.selection, bet.market_type)) {
      if ((status === "won" || status === "lost") && !webConfirmsRunner(bet.selection, web, status)) {
        status = "unknown";
        confidence = "low";
      }
      if (status === "void" && !/scratch/i.test(web)) {
        status = "unknown";
        confidence = "low";
      }
    }

    return {
      status: (["won", "lost", "void"] as const).includes(status as "won") ? (status as "won") : "unknown",
      note: note || "Result checked automatically",
      confidence: (["high", "medium", "low"] as const).includes(confidence as "high")
        ? (confidence as AiResolution["confidence"])
        : "low",
    };
  } catch (error) {
    console.error("ai settlement failed", error);
    return null;
  }
}
