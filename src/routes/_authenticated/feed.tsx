import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { AppShell } from "@/components/AppShell";
import { BetCard } from "@/components/BetCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import {
  useBets,
  useClubSettings,
  useMemberMap,
  useBonusCredits,
  bonusFor,
} from "@/hooks/useClubData";
import { useBetBeggarTasks } from "@/hooks/useBetBeggar";
import { useRoster, useSeasonTotals } from "@/hooks/useSeasonData";
import { collectOf, money, monthLabel, monthRange, spendOf } from "@/lib/club";

import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({
    meta: [
      { title: "My month — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Your monthly kitty in the Maryboys club: how much you've bet, how much is left and every bet you have running.",
      },
      { property: "og:title", content: "My month — Maryboys Punters Club" },
      { property: "og:description", content: "Your kitty, your spend and your live bets." },
    ],
  }),
  component: MyMonth,
});

function MyMonth() {
  const { userId, isGuest } = useAuth();
  const beggarTasks = useBetBeggarTasks(Boolean(userId) && !isGuest);
  const openBeggar = (beggarTasks.data ?? []).filter(
    (task) => task.user_id === userId && task.submitted_at == null,
  );
  const lockedTotal = openBeggar.reduce((sum, task) => sum + Number(task.unlock_amount ?? 0), 0);
  const bets = useBets();
  const { map } = useMemberMap();
  const settings = useClubSettings();
  const roster = useRoster();
  const totals = useSeasonTotals();
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("bets-feed")
      .on("postgres_changes", { event: "*", schema: "public", table: "bets" }, () => {
        queryClient.invalidateQueries({ queryKey: ["bets"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const mine = (bets.data ?? []).filter((bet) => bet.user_id === userId);
  const myLive = mine.filter((bet) => bet.status === "pending");
  const mySettled = mine.filter((bet) => bet.status !== "pending");

  const bonuses = useBonusCredits();
  const bonus = bonusFor(bonuses.data, userId);

  const budget = useMemo(() => {
    const allowance = Number(settings.data?.monthly_allowance ?? 40) + bonus;
    const { start, end } = monthRange();
    const thisMonth = mine.filter((bet) => bet.placed_at >= start && bet.placed_at < end);
    const spent = thisMonth.reduce((sum, bet) => sum + spendOf(bet), 0);
    const bonusStaked = thisMonth.some((bet) => bet.is_bonus);
    return {
      allowance,
      spent,
      left: Math.max(allowance - spent, 0),
      count: thisMonth.length,
      bonusStaked,
    };
  }, [mine, settings.data, bonus]);

  const toCollect = myLive.reduce((sum, bet) => sum + collectOf(bet), 0);

  /** How the month is going: returned vs staked on bets placed this month. */
  const monthForm = useMemo(() => {
    const { start, end } = monthRange();
    const thisMonth = mine.filter((bet) => bet.placed_at >= start && bet.placed_at < end);
    const staked = thisMonth.reduce((sum, bet) => sum + spendOf(bet), 0);
    const returned = thisMonth.reduce((sum, bet) => sum + Number(bet.actual_return ?? 0), 0);
    const riding = thisMonth
      .filter((bet) => bet.status === "pending")
      .reduce((sum, bet) => sum + collectOf(bet), 0);
    return {
      staked,
      returned,
      pct: staked ? (returned / staked) * 100 : null,
      bestCase: staked ? ((returned + riding) / staked) * 100 : null,
    };
  }, [mine]);

  /** What it takes to pass the punter directly above you on the season ladder. */
  const climb = useMemo(() => {
    const myKey = map.get(userId ?? "")?.member_key ?? null;
    if (!myKey) return null;
    const wonByKey = new Map(
      (totals.data ?? []).map((row) => [row.member_key, Number(row.total_won)] as const),
    );
    const nameByKey = new Map(
      (roster.data ?? []).map((row) => [row.member_key, row.display_name] as const),
    );
    const ladder = (roster.data ?? [])
      .map((row) => ({ key: row.member_key, won: wonByKey.get(row.member_key) ?? 0 }))
      .sort((a, b) => b.won - a.won);
    const index = ladder.findIndex((row) => row.key === myKey);
    if (index === -1) return null;
    if (index === 0) return { top: true, position: 1, gap: 0, name: null as string | null };
    const above = ladder[index - 1]!;
    return {
      top: false,
      position: index + 1,
      gap: Math.max(above.won - (ladder[index]?.won ?? 0), 0) + 0.01,
      name: nameByKey.get(above.key) ?? "the punter above",
    };
  }, [map, userId, totals.data, roster.data]);

  return (
    <AppShell title="My month">
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl tracking-wide">Your {monthLabel()} kitty</h2>
          <span className="text-sm text-muted-foreground">{budget.count} bets</span>
        </div>
        <p className="mt-2 text-3xl font-semibold text-primary">{money(budget.left)} left</p>
        <Progress className="mt-3" value={(budget.spent / budget.allowance) * 100} />
        <p className="mt-2 text-sm text-muted-foreground">
          {money(budget.spent)} of {money(budget.allowance)} used this month
        </p>
        {budget.bonusStaked ? (
          <p className="mt-1 text-xs text-muted-foreground">Bonus bets aren't counted in that.</p>
        ) : null}
        {openBeggar.length > 0 ? (
          <p className="mt-2 rounded-lg border border-primary/40 bg-primary/10 p-2 text-xs text-primary">
            {lockedTotal > 0
              ? `${money(lockedTotal)} is locked across the months you didn't bet. Each photo unlocks that month. `
              : "You've got a bet beggar photo to do. "}
            <Link to="/bet-beggar" className="font-semibold underline underline-offset-2">
              Complete your bet beggar photo
            </Link>
          </p>
        ) : null}
        {bonus > 0 ? (
          <p className="mt-2 rounded-lg border border-primary/40 bg-primary/10 p-2 text-xs text-primary">
            Includes {money(bonus)} extra in the kitty — use it before it expires.
          </p>
        ) : null}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-center">
          <Stat label="Potential to collect" value={money(toCollect)} />
          <Stat
            label={`${monthLabel()} performance`}
            value={monthForm.pct === null ? "—" : `${monthForm.pct.toFixed(0)}%`}
            tone={
              monthForm.pct !== null && monthForm.pct >= 100
                ? "good"
                : monthForm.pct !== null
                  ? "bad"
                  : undefined
            }
            note={
              monthForm.pct === null
                ? "No bets on yet this month"
                : `${money(monthForm.returned)} back off ${money(monthForm.staked)}${
                    monthForm.bestCase && monthForm.bestCase > monthForm.pct
                      ? ` · ${monthForm.bestCase.toFixed(0)}% if it all lands`
                      : ""
                  }`
            }
          />
        </div>
      </section>

      <section className="mt-3 rounded-xl border border-border bg-card p-5 text-center">
        {climb === null ? (
          <p className="text-sm text-muted-foreground">Ladder spot loading…</p>
        ) : climb.top ? (
          <>
            <p className="text-lg font-semibold text-primary">Top of the ladder</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">
              Nothing to chase — keep them behind you
            </p>
          </>
        ) : (
          <>
            <p className="text-2xl font-semibold text-primary">{money(climb.gap)}</p>
            <p className="mt-1 text-xs uppercase tracking-wide text-muted-foreground">
              To climb to {climb.position - 1}
              {climb.position - 1 === 1
                ? "st"
                : climb.position - 1 === 2
                  ? "nd"
                  : climb.position - 1 === 3
                    ? "rd"
                    : "th"}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              That's how much more you need to collect to pass {climb.name} (currently{" "}
              {climb.position}
              {climb.position === 1
                ? "st"
                : climb.position === 2
                  ? "nd"
                  : climb.position === 3
                    ? "rd"
                    : "th"}
              ).
            </p>
          </>
        )}
      </section>

      <h3 className="mt-6 font-display text-2xl tracking-wide">Your live bets ({myLive.length})</h3>
      <div className="mt-3 space-y-3">
        {bets.isLoading ? <Skeleton className="h-28 w-full" /> : null}
        {!bets.isLoading && myLive.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nothing of yours running. Get something on.
          </p>
        ) : null}
        {myLive.map((bet) => (
          <BetCard key={bet.id} bet={bet} member={map.get(bet.user_id) ?? null} />
        ))}
      </div>

      <h3 className="mt-8 font-display text-2xl tracking-wide">
        Your settled bets ({mySettled.length})
      </h3>
      <div className="mt-3 space-y-3">
        {mySettled.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Nothing settled yet.</p>
        ) : null}
        {mySettled.map((bet) => (
          <BetCard key={bet.id} bet={bet} member={map.get(bet.user_id) ?? null} />
        ))}
      </div>
    </AppShell>
  );
}

function Stat({
  label,
  value,
  note,
  tone,
}: {
  label: string;
  value: string;
  note?: string;
  tone?: "good" | "bad" | undefined;
}) {
  return (
    <div>
      <p
        className={`text-lg font-semibold ${
          tone === "good" ? "text-success" : tone === "bad" ? "text-destructive" : ""
        }`}
      >
        {value}
      </p>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      {note ? <p className="mt-1 text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}
