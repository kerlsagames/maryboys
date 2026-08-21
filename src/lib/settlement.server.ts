import { gradeBet, payoutFor } from "./grading";
import { findMatchResult } from "./sports-results.server";

const AUTO_GRADABLE = new Set(["h2h", "line", "total"]);
const SETTLE_DELAY_MS = 3 * 60 * 60 * 1000; // give the game time to finish

export type SettleSummary = {
  checked: number;
  settled: number;
  flagged: number;
  results: { id: string; status: string; note: string }[];
};

export async function runAutoSettlement(): Promise<SettleSummary> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const cutoff = new Date(Date.now() - SETTLE_DELAY_MS).toISOString();

  const { data: bets, error } = await supabaseAdmin
    .from("bets")
    .select("*")
    .eq("status", "pending")
    .eq("needs_admin", false)
    .not("event_start", "is", null)
    .lt("event_start", cutoff)
    .limit(100);
  if (error) throw error;

  const summary: SettleSummary = { checked: bets?.length ?? 0, settled: 0, flagged: 0, results: [] };

  for (const bet of bets ?? []) {
    const attempts = bet.auto_attempts + 1;

    if (!AUTO_GRADABLE.has(bet.market_type)) {
      await supabaseAdmin
        .from("bets")
        .update({ needs_admin: true, auto_attempts: attempts, settlement_note: "Needs a manual result" })
        .eq("id", bet.id);
      summary.flagged += 1;
      continue;
    }

    const result = await findMatchResult({
      homeTeam: bet.home_team,
      awayTeam: bet.away_team,
      eventStart: bet.event_start,
    });

    if (!result) {
      const giveUp = attempts >= 6;
      await supabaseAdmin
        .from("bets")
        .update({
          auto_attempts: attempts,
          needs_admin: giveUp,
          settlement_note: giveUp ? "No result found automatically — admin to settle" : null,
        })
        .eq("id", bet.id);
      if (giveUp) summary.flagged += 1;
      continue;
    }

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

    if (outcome.status === "pending") {
      await supabaseAdmin
        .from("bets")
        .update({ auto_attempts: attempts, needs_admin: true, settlement_note: outcome.note })
        .eq("id", bet.id);
      summary.flagged += 1;
      continue;
    }

    await supabaseAdmin
      .from("bets")
      .update({
        status: outcome.status,
        actual_return: payoutFor(outcome.status, Number(bet.stake), Number(bet.odds)),
        settled_at: new Date().toISOString(),
        settlement_source: "auto",
        settlement_note: outcome.note,
        auto_attempts: attempts,
      })
      .eq("id", bet.id);

    await supabaseAdmin.from("notifications").insert({
      user_id: bet.user_id,
      title: `Bet ${outcome.status}: ${bet.selection}`,
      body: outcome.note,
      kind: outcome.status === "won" ? "win" : "loss",
    });

    summary.settled += 1;
    summary.results.push({ id: bet.id, status: outcome.status, note: outcome.note });
  }

  return summary;
}

export async function runBudgetReminders() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [{ data: settings }, { data: profiles }, { data: bets }] = await Promise.all([
    supabaseAdmin.from("club_settings").select("monthly_allowance").maybeSingle(),
    supabaseAdmin.from("profiles").select("id, display_name"),
    supabaseAdmin.from("bets").select("user_id, stake").gte("placed_at", start),
  ]);

  const allowance = Number(settings?.monthly_allowance ?? 40);
  const spent = new Map<string, number>();
  for (const bet of bets ?? []) {
    spent.set(bet.user_id, (spent.get(bet.user_id) ?? 0) + Number(bet.stake));
  }

  const rows = (profiles ?? []).map((profile) => {
    const used = spent.get(profile.id) ?? 0;
    const left = Math.max(allowance - used, 0);
    return {
      user_id: profile.id,
      title: left > 0 ? `You've still got $${left.toFixed(2)} this month` : "Monthly kitty is spent",
      body:
        left > 0
          ? `You've bet $${used.toFixed(2)} of your $${allowance.toFixed(2)} allowance. Get it on before the month ticks over.`
          : `You've used all $${allowance.toFixed(2)} for ${now.toLocaleDateString("en-AU", { month: "long" })}.`,
      kind: left > 0 ? "reminder" : "budget",
    };
  });

  if (rows.length) {
    const { error } = await supabaseAdmin.from("notifications").insert(rows);
    if (error) throw error;
  }

  return { reminders: rows.length, allowance };
}
