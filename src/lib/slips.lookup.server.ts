/** Fallback lookup for slips that don't print an event start time. */

type LookupInput = {
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  selection: string | null;
  home_team: string | null;
  away_team: string | null;
};

/**
 * Ask a model to work out when the event actually starts, using its own knowledge
 * of the fixture list. Returns an ISO string, or null when it genuinely can't say.
 */
export async function lookupEventStart(apiKey: string, bet: LookupInput): Promise<string | null> {
  const details = [
    bet.sport ? `Sport: ${bet.sport}` : null,
    bet.competition ? `Competition: ${bet.competition}` : null,
    bet.event_name ? `Event: ${bet.event_name}` : null,
    bet.home_team || bet.away_team ? `Teams: ${[bet.home_team, bet.away_team].filter(Boolean).join(" v ")}` : null,
    bet.selection ? `Selection(s): ${bet.selection}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  if (!details) return null;

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          {
            role: "system",
            content: `You know sporting fixture lists (AFL, NRL, soccer, cricket, esports, racing). Given a bet, return ONLY a JSON object {"event_start": "<ISO 8601 with timezone>"} for when that event starts.
Rules:
- Pick the next scheduled occurrence at or after the current time given.
- For a multi with several legs, use the LATEST leg's start time.
- Racing: the event name usually contains a track/venue (e.g. Flemington, Randwick, Sandown, Eagle Farm) and often a race number. Work out when the next meeting at that track is on — most Australian metro meetings start early afternoon local time, and a numbered race is roughly 30 minutes after the previous one from about 12:30pm (so R1 ~12:30pm, R4 ~2:00pm, R7 ~3:30pm). Twilight/night meetings and greyhound/harness meetings run from late afternoon into the evening. For a two-horse multi across different tracks, use the later race.
- Australian fixtures are in Australia/Melbourne local time; include the offset.
- If you truly cannot work it out, return {"event_start": null}. Never guess a date more than a year out.`,
          },
          {
            role: "user",
            content: `Current date and time: ${new Date().toISOString()}\n\n${details}`,
          },
        ],
      }),
    });

    if (!response.ok) return null;
    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = (payload.choices?.[0]?.message?.content ?? "").replace(/```[a-z]*/gi, "").trim();
    const slice = raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
    const value = JSON.parse(slice) as { event_start?: unknown };
    const iso = typeof value.event_start === "string" ? value.event_start.trim() : "";
    if (!iso) return null;
    const when = new Date(iso);
    if (Number.isNaN(when.getTime())) return null;
    // Sanity: within the next 18 months and not far in the past.
    const now = Date.now();
    if (when.getTime() < now - 36 * 60 * 60 * 1000) return null;
    if (when.getTime() > now + 550 * 24 * 60 * 60 * 1000) return null;
    return when.toISOString();
  } catch {
    return null;
  }
}
