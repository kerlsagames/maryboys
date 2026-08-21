import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { AppShell } from "@/components/AppShell";
import { BetCard } from "@/components/BetCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useBets, useClubSettings, useMemberMap, useBonusCredits, bonusFor } from "@/hooks/useClubData";
import { usePayments } from "@/hooks/usePayments";
import { CURRENT_SEASON } from "@/hooks/useSeasonData";
import { money, monthLabel, monthRange } from "@/lib/club";
import { seasonDues } from "@/lib/dues";

import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({
    meta: [
      { title: "My month — Maryboys Punters Club" },
      {
        name: "description",
        content: "Your monthly kitty in the Maryboys club: how much you've bet, how much is left and every bet you have running.",
      },
      { property: "og:title", content: "My month — Maryboys Punters Club" },
      { property: "og:description", content: "Your kitty, your spend and your live bets." },
    ],
  }),
  component: MyMonth,
});

function MyMonth() {
  const { userId } = useAuth();
  const bets = useBets();
  const { map } = useMemberMap();
  const settings = useClubSettings();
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
    const spent = thisMonth.reduce((sum, bet) => sum + Number(bet.stake), 0);
    return { allowance, spent, left: Math.max(allowance - spent, 0), count: thisMonth.length };
  }, [mine, settings.data, bonus]);

  const toCollect = myLive.reduce(
    (sum, bet) => sum + Number(bet.potential_return ?? Number(bet.stake) * Number(bet.odds)),
    0,
  );

  const paymentsQuery = usePayments();
  const owing = useMemo(() => {
    // Flat monthly dues — bets never change what you owe.
    const dues = seasonDues(CURRENT_SEASON, Number(settings.data?.monthly_allowance ?? 40));
    const paid = (paymentsQuery.data ?? [])
      .filter((payment) => payment.user_id === userId)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);
    return dues - paid;
  }, [paymentsQuery.data, settings.data, userId]);


  return (
    <AppShell title="My month">
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl tracking-wide">
            Your {monthLabel()} kitty
          </h2>
          <span className="text-sm text-muted-foreground">{budget.count} bets</span>
        </div>
        <p className="mt-2 text-3xl font-semibold text-primary">{money(budget.left)} left</p>
        <Progress className="mt-3" value={(budget.spent / budget.allowance) * 100} />
        <p className="mt-2 text-sm text-muted-foreground">
          {money(budget.spent)} of {money(budget.allowance)} used this month
        </p>
        {bonus > 0 ? (
          <p className="mt-2 rounded-lg border border-primary/40 bg-primary/10 p-2 text-xs text-primary">
            Includes {money(bonus)} bonus from the admin — use it before it expires.
          </p>
        ) : null}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-center">
          <Stat label="Potential to collect" value={money(toCollect)} />
          <Stat label="Owing to the club" value={owing > 0 ? money(owing) : owing < 0 ? `${money(-owing)} credit` : "Square"} />
        </div>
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

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-lg font-semibold">{value}</p>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  );
}
