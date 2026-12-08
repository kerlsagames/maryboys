/**
 * Leg-by-leg settlement for multis.
 *
 * A multi is only decided at the end, but the punter wants to watch it come in.
 * This walks the legs in chronological order, grades each one that has finished
 * (fixture feed first, then AI) and writes the result back to `bet_legs` so the
 * live tracker can show a green tick per leg. Once every leg is known — or any
 * leg has lost — the parent bet is settled off the legs.
 */

import { gradeBet, payoutFor } from "./grading";
import { findMatchResult } from "./sports-results.server";
import { resolveBetWithAI } from "./results.ai.server";
import { gradeFromFreeFeed } from "./freeresults.server";
import { gradeThoroughbred } from "./racing-results.server";
import { isRacing, RACING_DELAY_MS } from "./racing";

const FEED_GRADABLE = new Set(["h2h", "line", "total"]);
/** Give a game time to finish before we go looking for a result. */
const LEG_DELAY_MS = 2 * 60 * 60 * 1000;
/**
 * AI is the last resort, not the first: every leg goes through the free feeds
 * (AFL draw, TheSportsDB for darts/tennis/soccer/NRL/NBA/cricket and friends)
 * and only an unresolved leg that has clearly finished gets one paid lookup.
 */
const AI_AFTER_MS = 2 * 60 * 60 * 1000;
/** Marker on a leg that has been parked for a manual tick — stops repeat lookups. */
const MANUAL_NOTE = "Awaiting a manual tick from the commish";

type LegRow = {
  id: string;
  bet_id: string;
  sport: string | null;
  competition: string | null;
  event_name: string | null;
  home_team: string | null;
  away_team: string | null;
  selection: string;
  market_type: string;
  line: number | string | null;
  odds: number | string | null;
  event_start: string | null;
  status: string;
  settlement_note: string | null;
};

export type LegSweep = {
  graded: number;
  legs: { id: string; status: string; note: string }[];
  betStatus: "pending" | "won" | "lost" | "void";
};

/** Is this leg a plain "team to win" market? */
function isHeadToHead(leg: LegRow) {
  const text = `${leg.market_type} ${leg.selection}`.toLowerCase();
  if (/\d+\+|fantasy|disposals|goals|points scored|anytime|first|player|margin|total|over|under|line/.test(text)) {
    return false;
  }
  return /h2h|match betting|head to head|to win|match result|winner/.test(text) || leg.market_type === "h2h";
}

/** Grade one leg. Returns null when we still can't tell. */
async function gradeLeg(leg: LegRow, apiKey: string | undefined, placedAt?: string | null) {
  // AFL off the real draw: the free sports feed is rate-limited and the model has
  // no knowledge of this season, so club footy legs are graded from Squiggle.
  const isAfl = /afl|australian rules|aussie rules|brownlow|coleman/i.test(
    `${leg.sport ?? ""} ${leg.competition ?? ""} ${leg.event_name ?? ""} ${leg.selection}`,
  );
  if (isAfl && isHeadToHead(leg)) {
    const { aflTeamFromText, findAflGame } = await import("./afl-results.server");
    const team = aflTeamFromText(leg.selection, leg.event_name, leg.home_team, leg.away_team);
    if (team) {
      const game = await findAflGame(team, placedAt ?? leg.event_start ?? null);
      if (game && game.complete >= 100 && game.homeScore !== null && game.awayScore !== null) {
        const score = `${game.home} ${game.homeScore} v ${game.away} ${game.awayScore}`;
        if (!game.winner) return { status: "void" as const, note: `Draw — ${score}` };
        return game.winner === team
          ? { status: "won" as const, note: `${team} won ${score}` }
          : { status: "lost" as const, note: `${team} lost ${score}` };
      }
      // Known fixture, just not played yet — no point asking the model.
      if (game && new Date(game.startIso).getTime() > Date.now()) return null;
    }
  }

  // A leg from a slip rarely carries home/away teams, which blocks the fixture
  // feed. Try to recover them from the real fixture before grading.
  if (!leg.home_team && !leg.away_team) {
    const { findFixtureStart } = await import("./fixtures.server");
    const hit = await findFixtureStart(leg);
    const sides = hit?.event.split(/\s+(?:vs?\.?|@|versus)\s+/i) ?? [];
    if (sides.length === 2) {
      leg.home_team = sides[0]!.trim();
      leg.away_team = sides[1]!.trim();
    }
  }



  if (FEED_GRADABLE.has(leg.market_type) && leg.home_team && leg.away_team) {
    const result = await findMatchResult({
      homeTeam: leg.home_team,
      awayTeam: leg.away_team,
      eventStart: leg.event_start,
    });
    if (result) {
      const outcome = gradeBet(
        {
          market_type: leg.market_type,
          selection: leg.selection,
          line: leg.line === null ? null : Number(leg.line),
          home_team: leg.home_team,
          away_team: leg.away_team,
        },
        result,
      );
      if (outcome.status !== "pending") return { status: outcome.status, note: outcome.note };
    }
  }

  // Free feed covers a lot more than team footy — darts, tennis, snooker,
  // soccer, NRL/NBA/NFL, cricket, esports leagues. Always try it before paying.
  const free = await gradeFromFreeFeed(
    {
      sport: leg.sport,
      competition: leg.competition,
      event_name: leg.event_name,
      home_team: leg.home_team,
      away_team: leg.away_team,
      selection: leg.selection,
      market_type: leg.market_type,
      event_start: leg.event_start,
    },
    placedAt,
  );
  if (free) return free;

  const legRacing = isRacing(leg.sport, leg.competition, leg.event_name, leg.selection, leg.market_type);
  if (legRacing) {
    const race = await gradeThoroughbred({
      sport: leg.sport,
      competition: leg.competition,
      event_name: leg.event_name,
      selection: leg.selection,
      market_type: leg.market_type,
      event_start: leg.event_start,
      placed_at: placedAt ?? null,
    });
    if (race) return race;
  }

  // Paid lookup only once the event has had time to finish. A race is done in
  // minutes, so horses and greyhounds get looked up an hour after the jump.
  const waitMs = legRacing ? RACING_DELAY_MS : AI_AFTER_MS;
  const startedMs = leg.event_start ? new Date(leg.event_start).getTime() : NaN;
  if (Number.isFinite(startedMs) && startedMs > Date.now() - waitMs) return null;

  if (!apiKey) return null;
  const resolution = await resolveBetWithAI(apiKey, {
    sport: leg.sport,
    competition: leg.competition,
    event_name: leg.event_name,
    home_team: leg.home_team,
    away_team: leg.away_team,
    selection: leg.selection,
    market_type: leg.market_type,
    bet_type: "single",
    line: leg.line === null ? null : Number(leg.line),
    event_start: leg.event_start,
    placed_at: placedAt ?? null,

  });
  if (resolution && resolution.status !== "unknown" && resolution.confidence === "high") {
    return { status: resolution.status as "won" | "lost" | "void", note: resolution.note };
  }
  return null;
}

/**
 * Check every unfinished leg of one bet, oldest event first, and settle the bet
 * when the legs decide it.
 */
export async function settleLegsForBet(betId: string): Promise<LegSweep> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const apiKey = process.env["LOVABLE_API_KEY"];

  const [{ data: bet }, { data: legRows }] = await Promise.all([
    supabaseAdmin.from("bets").select("*").eq("id", betId).maybeSingle(),
    supabaseAdmin.from("bet_legs").select("*").eq("bet_id", betId),
  ]);

  const sweep: LegSweep = { graded: 0, legs: [], betStatus: "pending" };
  if (!bet || !legRows?.length) return sweep;
  sweep.betStatus = (bet.status as LegSweep["betStatus"]) ?? "pending";
  if (bet.status !== "pending") return sweep;

  // Chronological: the leg that started first is the one most likely decided.
  const legs = ([...legRows] as LegRow[]).sort((a, b) => {
    if (!a.event_start) return 1;
    if (!b.event_start) return -1;
    return a.event_start.localeCompare(b.event_start);
  });

  // Slips usually stamp the one time on every leg. Work out each leg's real start
  // time first, or an already-finished leg looks like it hasn't kicked off yet.
  // Only worth doing once: if the legs already carry different times they've been
  // resolved, and re-asking every hour just burns lookups.
  // Long random multis: we settle those ourselves. Free feeds (AFL draw, fixtures)
  // still run, but no AI lookups and no AI start-time resolution.
  const manualOnly = false;
  const legApiKey = manualOnly ? undefined : apiKey;

  const pendingLegs = legs.filter((leg) => leg.status === "pending");
  const startsUnresolved =
    !manualOnly &&
    pendingLegs.length > 1 &&
    new Set(pendingLegs.map((leg) => leg.event_start ?? "none")).size === 1;
  if (startsUnresolved) {
    const { resolveLegStarts } = await import("./legstart.server");
    const starts = await resolveLegStarts(
      legs.map((leg) => ({ ...leg, event_start: leg.event_start })),
      apiKey,
      bet.event_start as string | null,
      bet.placed_at as string | null,
    );
    await Promise.all(
      starts.map(async (iso, index) => {
        const leg = legs[index];
        if (!leg || !iso || iso === leg.event_start) return;
        leg.event_start = iso;
        await supabaseAdmin.from("bet_legs").update({ event_start: iso }).eq("id", leg.id);
      }),
    );
    legs.sort((a, b) => {
      if (!a.event_start) return 1;
      if (!b.event_start) return -1;
      return a.event_start.localeCompare(b.event_start);
    });
  }

  const cutoff = Date.now() - LEG_DELAY_MS;
  const statuses = new Map(legs.map((leg) => [leg.id, leg.status]));

  for (const leg of legs) {
    if (leg.status !== "pending") continue;
    // Already handed to the commish: the feeds and the model have had their go, so
    // don't pay for the same dead-end search on every sweep.
    if (leg.settlement_note === MANUAL_NOTE) continue;
    // Start times on legs are only ever a best guess (slips print the one time for
    // the whole bet), so a "future" time is not proof the game hasn't been played.
    // Only skip when the guess is clearly still ahead of us.
    const startMs = leg.event_start ? new Date(leg.event_start).getTime() : NaN;
    if (Number.isFinite(startMs) && startMs > Date.now() + 6 * 60 * 60 * 1000) continue;

    const graded = await gradeLeg(leg, legApiKey, bet.placed_at as string | null);
    if (!graded) continue;


    await supabaseAdmin
      .from("bet_legs")
      .update({ status: graded.status, settlement_note: graded.note })
      .eq("id", leg.id);
    statuses.set(leg.id, graded.status);
    sweep.graded += 1;
    sweep.legs.push({ id: leg.id, status: graded.status, note: graded.note });

    if (graded.status === "won") {
      await supabaseAdmin.from("notifications").insert({
        user_id: bet.user_id,
        title: "Leg up!",
        body: `${leg.selection} got there — ${graded.note}`,
        kind: "leg_won",
      });
    }

    // A dead leg kills the multi: no point checking the rest.
    if (graded.status === "lost") break;
  }

  // Anything still pending three hours after it started is beyond the feeds and
  // the model (obscure esports / table tennis micro-leagues). Put it in front of
  // the commish so it gets ticked by hand instead of sitting there forever.
  const stale = legs.filter(
    (leg) =>
      statuses.get(leg.id) === "pending" &&
      leg.event_start &&
      new Date(leg.event_start).getTime() <
        Date.now() - (manualOnly ? LEG_DELAY_MS : 3 * 60 * 60 * 1000),
  );
  // Park them so later sweeps skip straight past instead of searching again.
  const toPark = stale.filter((leg) => leg.settlement_note !== MANUAL_NOTE).map((leg) => leg.id);
  if (toPark.length) {
    await supabaseAdmin.from("bet_legs").update({ settlement_note: MANUAL_NOTE }).in("id", toPark);
  }
  if (stale.length && !bet.needs_admin) {
    await supabaseAdmin.from("bets").update({ needs_admin: true }).eq("id", bet.id);
    const { data: admins } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
    if (admins?.length) {
      await supabaseAdmin.from("notifications").insert(
        admins.map((admin) => ({
          user_id: admin.user_id,
          title: "Leg needs a manual tick",
          body: `Couldn't find a result for ${stale.map((leg) => leg.selection).join(", ")}`,
          kind: "admin",
        })),
      );
    }
  }

  const settled = await settleParentFromLegs(bet.id);
  if (settled) sweep.betStatus = settled;

  return sweep;
}


/**
 * Settle the parent bet off its legs: any dead leg kills it, all legs home pays it.
 * Returns the new bet status, or null when the multi is still live.
 */
export async function settleParentFromLegs(betId: string): Promise<"won" | "lost" | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [{ data: bet }, { data: legs }] = await Promise.all([
    supabaseAdmin.from("bets").select("*").eq("id", betId).maybeSingle(),
    supabaseAdmin.from("bet_legs").select("id, status, selection").eq("bet_id", betId),
  ]);
  if (!bet || bet.status !== "pending" || !legs?.length) return null;

  const all = legs.map((leg) => leg.status);
  const anyLost = all.includes("lost");
  const allDone = all.every((status) => status === "won" || status === "void" || status === "lost");
  if (!anyLost && !allDone) return null;

  const status: "won" | "lost" = anyLost ? "lost" : "won";
  const note = anyLost
    ? `Multi down — ${legs.find((leg) => leg.status === "lost")?.selection ?? "a leg"} lost`
    : `All ${all.length} legs got up`;

  await supabaseAdmin
    .from("bets")
    .update({
      status,
      actual_return: payoutFor(status, Number(bet.stake), Number(bet.odds), bet.is_bonus),
      settled_at: new Date().toISOString(),
      settlement_source: "auto-legs",
      settlement_note: note,
      needs_admin: false,
    })
    .eq("id", bet.id);

  await supabaseAdmin.from("notifications").insert({
    user_id: bet.user_id,
    title: `Bet ${status}: ${bet.selection}`,
    body: note,
    kind: status === "won" ? "win" : "loss",
  });

  return status;
}

/** Admin override for legs a feed or the model can't grade (esports, props, racing). */
export async function setLegStatusManually(
  legId: string,
  status: "won" | "lost" | "void" | "pending",
  who: string,
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: leg } = await supabaseAdmin
    .from("bet_legs")
    .select("id, bet_id, selection")
    .eq("id", legId)
    .maybeSingle();
  if (!leg) throw new Error("Leg not found");

  await supabaseAdmin
    .from("bet_legs")
    .update({
      status,
      settlement_note: status === "pending" ? null : `Marked ${status} by ${who}`,
    })
    .eq("id", legId);

  const betStatus = status === "pending" ? null : await settleParentFromLegs(leg.bet_id);
  return { betId: leg.bet_id, betStatus };
}
