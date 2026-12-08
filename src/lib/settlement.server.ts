import { gradeBet, payoutFor } from "./grading";
import { findMatchResult } from "./sports-results.server";
import { resolveBetWithAI } from "./results.ai.server";
import { gradeThoroughbred } from "./racing-results.server";
import { isRacing, RACING_DELAY_MS } from "./racing";

const FEED_GRADABLE = new Set(["h2h", "line", "total"]);
const SETTLE_DELAY_MS = 3 * 60 * 60 * 1000; // give the game time to finish
/**
 * Free feeds do the heavy lifting every sweep; a bet only gets paid AI lookups
 * for its first few attempts, then it's handed to the commish instead of being
 * searched forever.
 */
const AI_ATTEMPT_LIMIT = 3;
const MAX_ATTEMPTS = 12; // sweeps run often, so give futures plenty of room

export type SettleSummary = {
  checked: number;
  settled: number;
  flagged: number;
  results: { id: string; status: string; note: string }[];
};

export async function runAutoSettlement(): Promise<SettleSummary> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Pull racing in early (an hour after the jump) and hold everything else back
  // to the usual three hours; the per-bet check below enforces the difference.
  const cutoff = new Date(Date.now() - Math.min(SETTLE_DELAY_MS, RACING_DELAY_MS)).toISOString();
  const apiKey = process.env["LOVABLE_API_KEY"];

  const { data: bets, error } = await supabaseAdmin
    .from("bets")
    .select("*")
    .eq("status", "pending")
    .not("event_start", "is", null)
    .lt("event_start", cutoff)
    .order("event_start", { ascending: true })
    .limit(60);
  if (error) throw error;

  const summary: SettleSummary = { checked: bets?.length ?? 0, settled: 0, flagged: 0, results: [] };

  // Leg-by-leg pass first: a multi's own event_start is its LAST leg, so the
  // sweep above never sees it while the early legs are already decided. Ticking
  // legs off as they land also settles the multi the moment a leg goes down.
  const { settleLegsForBet } = await import("./legs.server");
  const settledByLegs = new Set<string>();
  const { data: multis } = await supabaseAdmin
    .from("bets")
    .select("id")
    .eq("status", "pending")
    .eq("bet_type", "multi")
    .order("placed_at", { ascending: true })
    .limit(40);
  for (const multi of multis ?? []) {
    try {
      const sweep = await settleLegsForBet(multi.id);
      if (sweep.betStatus !== "pending") {
        settledByLegs.add(multi.id);
        summary.settled += 1;
        summary.results.push({ id: multi.id, status: sweep.betStatus, note: "Settled off its legs" });
      }
    } catch (legError) {
      console.error("leg sweep failed", multi.id, legError);
    }
  }

  for (const bet of bets ?? []) {
    if (settledByLegs.has(bet.id)) continue;
    const racing = isRacing(bet.sport, bet.competition, bet.event_name, bet.selection, bet.market_type);
    const startedMs = bet.event_start ? new Date(bet.event_start).getTime() : NaN;
    const readyAfter = racing ? RACING_DELAY_MS : SETTLE_DELAY_MS;
    if (Number.isFinite(startedMs) && startedMs > Date.now() - readyAfter) continue;
    const attempts = bet.auto_attempts + 1;

    let status: "won" | "lost" | "void" | null = null;
    let note = "";
    let source = "auto";

    // 1. Free fixture feed for straight team markets — cheap and exact.
    if (FEED_GRADABLE.has(bet.market_type) && bet.home_team && bet.away_team) {
      const result = await findMatchResult({
        homeTeam: bet.home_team,
        awayTeam: bet.away_team,
        eventStart: bet.event_start,
      });
      if (result) {
        const outcome = gradeBet(
          {
            market_type: bet.market_type,
            selection: bet.selection,
            line: bet.line === null ? null : Number(bet.line),
            home_team: bet.home_team,
            away_team: bet.away_team,
          },
          result,
        );
        if (outcome.status !== "pending") {
          status = outcome.status;
          note = outcome.note;
          source = "auto-feed";
        }
      }
    }

    // 1b. Free feed for straight win markets in any sport the open feed carries.
    if (!status) {
      const { gradeFromFreeFeed } = await import("./freeresults.server");
      const free = await gradeFromFreeFeed(
        {
          sport: bet.sport,
          competition: bet.competition,
          event_name: bet.event_name,
          home_team: bet.home_team,
          away_team: bet.away_team,
          selection: bet.selection,
          market_type: bet.market_type,
          event_start: bet.event_start,
        },
        bet.placed_at as string | null,
      );
      if (free) {
        status = free.status;
        note = free.note;
        source = "auto-feed";
      }
    }

    // 1c. Thoroughbreds off the published finishing order, before any model guess.
    if (!status && racing) {
      const race = await gradeThoroughbred({
        sport: bet.sport,
        competition: bet.competition,
        event_name: bet.event_name,
        selection: bet.selection,
        market_type: bet.market_type,
        event_start: bet.event_start,
        placed_at: bet.placed_at,
      });
      if (race) {
        status = race.status;
        note = race.note;
        source = "auto-racing";
      }
    }

    // Past its paid-lookup budget: stop searching and let the club settle it.
    const manualOnly = attempts > AI_ATTEMPT_LIMIT;

    // 2. Anything the feed can't grade — multis, racing, props, awards — goes to AI.
    // Once a bet has been handed to the commish there is nothing left for the model
    // to find, so stop paying for the same search every hour.
    if (!status && apiKey && !bet.needs_admin && !manualOnly) {
      const resolution = await resolveBetWithAI(apiKey, {
        sport: bet.sport,
        competition: bet.competition,
        event_name: bet.event_name,
        home_team: bet.home_team,
        away_team: bet.away_team,
        selection: bet.selection,
        market_type: bet.market_type,
        bet_type: bet.bet_type,
        line: bet.line === null ? null : Number(bet.line),
        event_start: bet.event_start,
      });
      if (resolution && resolution.status !== "unknown" && resolution.confidence === "high") {
        status = resolution.status;
        note = resolution.note;
        source = "auto-ai";
      } else if (resolution && resolution.status !== "unknown") {
        // Confident enough to be worth a look, not confident enough to pay out.
        note = `Likely ${resolution.status} — ${resolution.note} (needs a check)`;
      }
    }

    // Still no answer: leave it pending for the next sweep, or hand it to the commish.
    if (!status) {
      const giveUp = attempts >= MAX_ATTEMPTS || manualOnly;
      await supabaseAdmin
        .from("bets")
        .update({
          auto_attempts: attempts,
          needs_admin: giveUp || bet.needs_admin,
          settlement_note:
            note ||
            (manualOnly
              ? "Couldn't be verified automatically — the club settles this one by hand"
              : giveUp
                ? "No result found automatically — admin to settle"
                : null),
        })
        .eq("id", bet.id);
      if (giveUp) summary.flagged += 1;
      continue;
    }

    await supabaseAdmin
      .from("bets")
      .update({
        status,
        actual_return: payoutFor(status, Number(bet.stake), Number(bet.odds), bet.is_bonus),
        settled_at: new Date().toISOString(),
        settlement_source: source,
        settlement_note: note,
        needs_admin: false,
        auto_attempts: attempts,
      })
      .eq("id", bet.id);

    await supabaseAdmin.from("notifications").insert({
      user_id: bet.user_id,
      title: `Bet ${status}: ${bet.selection}`,
      body: note,
      kind: status === "won" ? "win" : "loss",
    });

    if (status === "won") {
      const { pushToUsers, clubAudience } = await import("./push.server");
      const { data: punter } = await supabaseAdmin
        .from("profiles")
        .select("display_name")
        .eq("id", bet.user_id)
        .maybeSingle();
      await pushToUsers(await clubAudience("bet_won", null), {
        title: `${punter?.display_name ?? "A Maryboy"} got up!`,
        body: `${bet.selection} paid $${payoutFor(status, Number(bet.stake), Number(bet.odds), bet.is_bonus).toFixed(2)}`,
        url: "/feed",
        tag: `won-${bet.id}`,
      });
    }

    summary.settled += 1;
    summary.results.push({ id: bet.id, status, note });
  }

  return summary;
}

/**
 * Check one bet on demand. Only the punter who placed it or a commissioner can
 * ask, and it only pays out when the result is confident.
 */
export async function checkSingleBet(betId: string, requesterId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const [{ data: bet, error }, { data: isAdmin }] = await Promise.all([
    supabaseAdmin.from("bets").select("*").eq("id", betId).single(),
    supabaseAdmin.rpc("has_role", { _user_id: requesterId, _role: "admin" }),
  ]);
  if (error) throw error;
  if (bet.user_id !== requesterId && !isAdmin) throw new Error("Not your bet");
  if (bet.status !== "pending") {
    return { settled: false, status: bet.status, note: "This bet is already settled." };
  }

  // A multi is checked leg by leg first: any finished leg gets its own tick or
  // cross, and if the legs decide the bet we're done here.
  if (bet.bet_type === "multi") {
    const { settleLegsForBet } = await import("./legs.server");
    const sweep = await settleLegsForBet(betId);
    if (sweep.betStatus !== "pending") {
      return {
        settled: true,
        status: sweep.betStatus,
        note: sweep.betStatus === "won" ? "Every leg got up." : "A leg went down.",
      };
    }
    if (sweep.graded > 0) {
      return {
        settled: false,
        status: "pending",
        note: `${sweep.graded} leg${sweep.graded === 1 ? "" : "s"} updated — the rest are still to come.`,
      };
    }
  }



  let status: "won" | "lost" | "void" | null = null;
  let note = "";
  let source = "manual-check";

  if (FEED_GRADABLE.has(bet.market_type) && bet.home_team && bet.away_team) {
    const result = await findMatchResult({
      homeTeam: bet.home_team,
      awayTeam: bet.away_team,
      eventStart: bet.event_start,
    });
    if (result) {
      const outcome = gradeBet(
        {
          market_type: bet.market_type,
          selection: bet.selection,
          line: bet.line === null ? null : Number(bet.line),
          home_team: bet.home_team,
          away_team: bet.away_team,
        },
        result,
      );
      if (outcome.status !== "pending") {
        status = outcome.status;
        note = outcome.note;
        source = "check-feed";
      }
    }
  }

  if (!status && isRacing(bet.sport, bet.competition, bet.event_name, bet.selection, bet.market_type)) {
    const race = await gradeThoroughbred({
      sport: bet.sport,
      competition: bet.competition,
      event_name: bet.event_name,
      selection: bet.selection,
      market_type: bet.market_type,
      event_start: bet.event_start,
      placed_at: bet.placed_at,
    });
    if (race) {
      status = race.status;
      note = race.note;
      source = "check-racing";
    }
  }

  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!status && apiKey) {
    const resolution = await resolveBetWithAI(apiKey, {
      sport: bet.sport,
      competition: bet.competition,
      event_name: bet.event_name,
      home_team: bet.home_team,
      away_team: bet.away_team,
      selection: bet.selection,
      market_type: bet.market_type,
      bet_type: bet.bet_type,
      line: bet.line === null ? null : Number(bet.line),
      event_start: bet.event_start,
    });
    if (resolution && resolution.status !== "unknown" && resolution.confidence === "high") {
      status = resolution.status;
      note = resolution.note;
      source = "check-ai";
    } else if (resolution && resolution.status !== "unknown") {
      note = `Likely ${resolution.status} — ${resolution.note} (needs a check)`;
    }
  }

  if (!status) {
    // Nothing we can verify: obscure markets (simulated esports, novelty bets)
    // simply aren't in any feed and the model has no live web access. Rather
    // than dead-end the punter, hand it to the commish to settle.
    const started = bet.event_start ? new Date(bet.event_start).getTime() < Date.now() - 30 * 60 * 1000 : true;
    const message = note
      || (started
        ? "Couldn't verify this one automatically — sent to the commish to settle."
        : "No result yet — the event hasn't finished.");

    await supabaseAdmin
      .from("bets")
      .update({
        settlement_note: message,
        needs_admin: started ? true : bet.needs_admin,
        auto_attempts: (bet.auto_attempts ?? 0) + 1,
      })
      .eq("id", betId);

    if (started && !bet.needs_admin) {
      const { data: admins } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
      const { data: punter } = await supabaseAdmin
        .from("profiles")
        .select("display_name")
        .eq("id", bet.user_id)
        .maybeSingle();
      const rows = (admins ?? []).map((row) => ({
        user_id: row.user_id,
        title: "Bet needs settling",
        body: `${punter?.display_name ?? "A Maryboy"}: ${bet.selection} ($${Number(bet.stake).toFixed(2)} @ ${Number(bet.odds).toFixed(2)}) couldn't be settled automatically.`,
        kind: "needs_admin",
      }));
      if (rows.length) await supabaseAdmin.from("notifications").insert(rows);
    }

    return { settled: false, status: "pending", note: message };
  }


  await supabaseAdmin
    .from("bets")
    .update({
      status,
      actual_return: payoutFor(status, Number(bet.stake), Number(bet.odds), bet.is_bonus),
      settled_at: new Date().toISOString(),
      settlement_source: source,
      settlement_note: note,
      needs_admin: false,
    })
    .eq("id", betId);

  await supabaseAdmin.from("notifications").insert({
    user_id: bet.user_id,
    title: `Bet ${status}: ${bet.selection}`,
    body: note,
    kind: status === "won" ? "win" : "loss",
  });

  return { settled: true, status, note };
}




export async function runBudgetReminders() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const now = new Date();
  const sydney = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Australia/Sydney",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const [year, month, day] = sydney.split("-").map(Number);
  if (!year || !month || !day) return { reminders: 0, allowance: 40 };

  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const daysLeft = lastDay - day;
  const isMissedCheck = day === 1;
  if (!isMissedCheck && daysLeft !== 2 && daysLeft !== 1) {
    return { reminders: 0, allowance: 40 };
  }

  const targetMonth = isMissedCheck ? month === 1 ? 12 : month - 1 : month;
  const targetYear = isMissedCheck && month === 1 ? year - 1 : year;
  const start = new Date(Date.UTC(targetYear, targetMonth - 1, 1)).toISOString();
  const end = new Date(Date.UTC(targetYear, targetMonth, 1)).toISOString();

  const [{ data: settings }, { data: profiles }, { data: bets }, { data: preferences }] = await Promise.all([
    supabaseAdmin.from("club_settings").select("monthly_allowance").maybeSingle(),
    supabaseAdmin.from("profiles").select("id, display_name"),
    supabaseAdmin.from("bets").select("user_id, stake, is_bonus").gte("placed_at", start).lt("placed_at", end),
    supabaseAdmin.from("notification_preferences").select("user_id, monthly_reminders"),
  ]);

  const allowance = Number(settings?.monthly_allowance ?? 40);
  const spent = new Map<string, number>();
  for (const bet of bets ?? []) {
    if (bet.is_bonus) continue;
    spent.set(bet.user_id, (spent.get(bet.user_id) ?? 0) + Number(bet.stake));
  }
  const optedOut = new Set((preferences ?? []).filter((row) => !row.monthly_reminders).map((row) => row.user_id));
  const monthName = new Date(Date.UTC(targetYear, targetMonth - 1, 1)).toLocaleDateString("en-AU", {
    month: "long",
    timeZone: "UTC",
  });

  const rows = (profiles ?? []).flatMap((profile) => {
    if (optedOut.has(profile.id)) return [];
    const used = spent.get(profile.id) ?? 0;
    const left = Math.max(allowance - used, 0);
    if (left <= 0) return [];
    if (isMissedCheck) {
      return [{
        user_id: profile.id,
        title: "You fucked up and missed your bet",
        body: `You left $${left.toFixed(2)} of your ${monthName} allowance unused. Penalty coming your way.`,
        kind: "missed_budget",
      }];
    }
    return [{
      user_id: profile.id,
      title: daysLeft === 2 ? "2 days left to get your bet on" : "Last day to get your bet on",
      body: `You've still got $${left.toFixed(2)} of your $${allowance.toFixed(2)} monthly allowance left.`,
      kind: daysLeft === 2 ? "budget_48h" : "budget_24h",
    }];
  });

  if (rows.length) {
    const { error } = await supabaseAdmin.from("notifications").insert(rows);
    if (error) throw error;
  }
  return { reminders: rows.length, allowance };
}
