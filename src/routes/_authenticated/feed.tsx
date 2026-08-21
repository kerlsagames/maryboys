import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { AppShell } from "@/components/AppShell";
import { BetCard } from "@/components/BetCard";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useBets, useClubSettings, useMemberMap } from "@/hooks/useClubData";
import { money, monthLabel, monthRange, signedMoney, totalsFor } from "@/lib/club";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/feed")({
  head: () => ({
    meta: [
      { title: "Club bets — Maryboys Punters Club" },
      { name: "description", content: "Every live and settled bet in the Maryboys club, and how your monthly kitty is tracking." },
      { property: "og:title", content: "Club bets — Maryboys Punters Club" },
      { property: "og:description", content: "Live bets, settled bets and monthly budgets for the club." },
    ],
  }),
  component: Feed,
});

function Feed() {
  const { userId } = useAuth();
  const bets = useBets();
  const { map } = useMemberMap();
  const settings = useClubSettings();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("live");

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

  const all = bets.data ?? [];
  const live = all.filter((bet) => bet.status === "pending");
  const past = all.filter((bet) => bet.status !== "pending");

  const budget = useMemo(() => {
    const allowance = Number(settings.data?.monthly_allowance ?? 40);
    const { start, end } = monthRange();
    const mine = all.filter(
      (bet) => bet.user_id === userId && bet.placed_at >= start && bet.placed_at < end,
    );
    const spent = mine.reduce((sum, bet) => sum + Number(bet.stake), 0);
    return { allowance, spent, left: Math.max(allowance - spent, 0), count: mine.length };
  }, [all, settings.data, userId]);

  const myTotals = totalsFor(all.filter((bet) => bet.user_id === userId));

  const yearToDate = useMemo(() => {
    const year = new Date().getFullYear();
    const mine = all.filter(
      (bet) => bet.user_id === userId && new Date(bet.placed_at).getFullYear() === year,
    );
    return {
      year,
      staked: mine.reduce((sum, bet) => sum + Number(bet.stake), 0),
      count: mine.length,
    };
  }, [all, userId]);

  return (
    <AppShell title="Club bets">
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl tracking-wide">Your {monthLabel()} kitty</h2>
          <span className="text-sm text-muted-foreground">{budget.count} bets</span>
        </div>
        <p className="mt-2 text-3xl font-semibold text-primary">{money(budget.left)} left</p>
        <Progress className="mt-3" value={(budget.spent / budget.allowance) * 100} />
        <p className="mt-2 text-sm text-muted-foreground">
          {money(budget.spent)} of {money(budget.allowance)} used this month · {money(yearToDate.staked)}{" "}
          bet across {yearToDate.year} ({yearToDate.count} bets)
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4 text-center">
          <Stat label="All-time P/L" value={signedMoney(myTotals.profit)} />
          <Stat label="Strike rate" value={`${myTotals.strikeRate.toFixed(0)}%`} />
          <Stat label="Live bets" value={String(myTotals.pending)} />
        </div>
      </section>

      <Tabs value={tab} onValueChange={setTab} className="mt-5">
        <TabsList className="w-full">
          <TabsTrigger value="live" className="flex-1">
            Live ({live.length})
          </TabsTrigger>
          <TabsTrigger value="past" className="flex-1">
            Settled ({past.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="live" className="mt-4 space-y-3">
          {bets.isLoading ? <Skeleton className="h-28 w-full" /> : null}
          {!bets.isLoading && live.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Nothing running. Someone put something on.
            </p>
          ) : null}
          {live.map((bet) => (
            <BetCard key={bet.id} bet={bet} member={map.get(bet.user_id) ?? null} />
          ))}
        </TabsContent>

        <TabsContent value="past" className="mt-4 space-y-3">
          {past.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No settled bets yet.</p>
          ) : null}
          {past.map((bet) => (
            <BetCard key={bet.id} bet={bet} member={map.get(bet.user_id) ?? null} />
          ))}
        </TabsContent>
      </Tabs>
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
