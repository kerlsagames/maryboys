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

  // Ground the guess in a real search — the model's memory doesn't cover this season.
  const { searchContext } = await import("./websearch.server");
  const queries = [
    [bet.home_team && bet.away_team ? `${bet.home_team} vs ${bet.away_team}` : bet.event_name, bet.sport, "start time date"]
      .filter(Boolean)
      .join(" "),
    [bet.selection, bet.sport, bet.competition, "fixture schedule date"].filter(Boolean).join(" "),
  ];
  const web = await searchContext(queries, 4);

  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You know sporting fixture lists (AFL, NRL, soccer, cricket, esports, racing). Given a bet, return ONLY a JSON object {"event_start": "<ISO 8601 with timezone>"} for when that event starts.
Rules:
- Pick the next scheduled occurrence at or after the current time given.
- For a multi with several legs, use the LATEST leg's start time.
- Racing: the event name usually contains a track/venue (e.g. Flemington, Randwick, Sandown, Eagle Farm) and often a race number. Work out when the next meeting at that track is on — most Australian metro meetings start early afternoon local time, and a numbered race is roughly 30 minutes after the previous one from about 12:30pm (so R1 ~12:30pm, R4 ~2:00pm, R7 ~3:30pm). Twilight/night meetings and greyhound/harness meetings run from late afternoon into the evening. For a two-horse multi across different tracks, use the later race.
- AFL and NRL home-and-away rounds are played Thursday night to Sunday evening (occasionally Monday night). Never return a Monday–Wednesday daytime start for an AFL/NRL match — work out which round the named teams meet in and use that weekend.
- Australian fixtures are in Australia/Melbourne local time; include the offset.
- If you truly cannot work it out, return {"event_start": null}. Never guess a date more than a year out.`,
          },
          {
            role: "user",
            content: `Current date and time: ${new Date().toISOString()}\n\n${details}\n\n${
              web ? `Live web search results (trust these over memory):\n${web}` : "Live web search returned nothing useful."
            }`,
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

/**
 * Second opinion on the start time only. The fast model regularly flips am/pm or grabs a
 * finish/settlement time, so a stronger model re-reads the images with one job: the START.
 */
export async function verifyEventStart(
  apiKey: string,
  images: string[],
  bet: LookupInput,
  candidate: string | null,
): Promise<{ iso: string | null; source: string } | null> {
  if (!images.length) return null;
  try {
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `You read Australian bet slip screenshots and return ONLY when the event STARTS.
Return ONLY {"event_start": "<ISO 8601 with offset>" | null, "source": "printed" | "countdown" | "knowledge", "read_text": "<the exact date/time text you read, or the countdown>"}.
Rules:
- The START time, never a finish, settlement, cash-out or "bet placed" time. Ignore any timestamp of when the bet was placed.
- Read am/pm exactly as printed. If the slip shows a bare time with no am/pm, decide from the sport's normal schedule (AFL/NRL afternoon–evening, racing 12pm–6pm, European soccer and esports late night/early morning Australian time) and say source "knowledge".
- A countdown ("9m", "1h 20m", "Starts in 45m", "Live") is relative to the current time given below.
- Times without a zone are Australia/Melbourne. Include the offset.
- Multi: use the LATEST leg's start time.
- If it isn't printed and you can't infer it, return null.`,
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Current date and time: ${new Date().toISOString()}. ${
                  candidate ? `Another reader said ${candidate} — correct it if that's wrong.` : ""
                }\nContext: ${[bet.sport, bet.competition, bet.event_name, bet.selection].filter(Boolean).join(" · ")}`,
              },
              ...images.map((url) => ({ type: "image_url" as const, image_url: { url } })),
            ],
          },
        ],
      }),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { choices?: { message?: { content?: string } }[] };
    const raw = (payload.choices?.[0]?.message?.content ?? "").replace(/```[a-z]*/gi, "").trim();
    const slice = raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
    const value = JSON.parse(slice) as { event_start?: unknown; source?: unknown };
    const iso = typeof value.event_start === "string" ? value.event_start.trim() : "";
    const source = typeof value.source === "string" ? value.source : "unknown";
    if (!iso) return { iso: null, source };
    const when = new Date(iso);
    if (Number.isNaN(when.getTime())) return { iso: null, source };
    const now = Date.now();
    if (when.getTime() < now - 36 * 60 * 60 * 1000) return { iso: null, source };
    if (when.getTime() > now + 550 * 24 * 60 * 60 * 1000) return { iso: null, source };
    return { iso: when.toISOString(), source };
  } catch {
    return null;
  }
}

