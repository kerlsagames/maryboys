/**
 * AI result resolver — the fallback (and only) way to settle bets that a plain
 * fixture feed can't grade: multis, racing, player props, futures and awards.
 * It only ever returns a settlement when the model is confident, otherwise the
 * bet is left pending for another sweep or for the commish.
 */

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

const SYSTEM_PROMPT = `You settle sports bets for an Australian punters club. You are given one bet and must decide whether it WON, LOST or was VOIDED, based on the actual result of the event.

Return ONLY a JSON object:
{"status":"won"|"lost"|"void"|"unknown","note":"<short plain-English result, e.g. 'Carlton 92 def Bulldogs 78'>","confidence":"high"|"medium"|"low"}

Rules:
- "unknown" whenever the event has not finished, you don't know the result, or you'd be guessing. Never invent a scoreline.
- A MULTI only wins if EVERY leg won. If any leg lost, the multi lost. If a leg was voided/scratched but the rest won, treat the multi as won at reduced odds and say so in the note (status "won").
- Racing: a place bet needs the finishing position; a win bet needs the winner. A scratched runner is "void".
- Line/handicap bets: apply the handicap to the final margin. Exactly on the line is "void" (push). Totals: exactly on the total is "void".
- Season awards and futures (Brownlow, Coleman, premiership) are only settled once the award has actually been presented or the season decided; otherwise "unknown".
- confidence "high" only when you are certain of the final result of every leg. If you're recalling something hazily, use "medium" or "low".
- The note must be short (under 140 characters) and mention the deciding score, winner or finishing position.`;

/** Ask the model for the result of a bet. Returns null when the call fails. */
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

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Current date and time: ${new Date().toISOString()}\n\n${details}`,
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

    const status = String(value["status"] ?? "unknown").toLowerCase();
    const confidence = String(value["confidence"] ?? "low").toLowerCase();
    const note = typeof value["note"] === "string" ? value["note"].trim().slice(0, 200) : "";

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
