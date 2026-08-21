import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Radio } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { BetCard } from "@/components/BetCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useBets, useMemberMap } from "@/hooks/useClubData";
import { formatKickoff, money } from "@/lib/club";

export const Route = createFileRoute("/_authenticated/live")({
  head: () => ({
    meta: [
      { title: "Live bet tracker — Maryboys Punters Club" },
      { name: "description", content: "Live tracker for every Maryboys bet still running: who's on, what's at stake and what the club stands to collect." },
      { property: "og:title", content: "Live bet tracker — Maryboys Punters Club" },
      { property: "og:description", content: "Every bet the boys have running right now." },
    ],
  }),
  component: LiveTracker,
});

function LiveTracker() {
  const bets = useBets();
  const { map } = useMemberMap();
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("live-tracker")
      .on("postgres_changes", { event: "*", schema: "public", table: "bets" }, () => {
        queryClient.invalidateQueries({ queryKey: ["bets"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const live = useMemo(
    () =>
      (bets.data ?? [])
        .filter((bet) => bet.status === "pending")
        .sort((a, b) => {
          // soonest finish first, bets with no known end date last
          if (!a.event_start) return 1;
          if (!b.event_start) return -1;
          return a.event_start.localeCompare(b.event_start);
        }),
    [bets.data],
  );

  const atStake = live.reduce((sum, bet) => sum + Number(bet.stake), 0);
  const toCollect = live.reduce((sum, bet) => sum + Number(bet.stake) * Number(bet.odds), 0);

  return (
    <AppShell title="Live bet tracker">
      <section className="rounded-xl border border-primary/30 bg-primary/10 p-5">
        <p className="flex items-center gap-2 text-xs uppercase tracking-widest text-primary">
          <Radio className="size-4 animate-pulse" />
          {live.length} bets running
        </p>
        <p className="mt-2 text-3xl font-semibold">{money(toCollect)}</p>
        <p className="text-sm text-muted-foreground">
          to collect if they all get up · {money(atStake)} at stake
        </p>
        {live[0]?.event_start ? (
          <p className="mt-3 text-xs text-muted-foreground">Next to settle: {formatKickoff(live[0].event_start)}</p>
        ) : null}
      </section>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button asChild variant="outline">
          <Link to="/feed">All bets &amp; my kitty</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/writeups">Weekly write-ups</Link>
        </Button>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-border bg-muted/40 px-4 py-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          <span>Bettor &amp; bet</span>
          <span className="text-right">To win / ends</span>
        </div>
        {live.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Nothing running right now. Get something on.
          </p>
        ) : null}
        {live.map((bet) => (
          <div
            key={bet.id}
            className="grid grid-cols-[1fr_auto] items-start gap-3 border-b border-border/60 px-4 py-3 last:border-b-0"
          >
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight tracking-wide text-primary">
                {map.get(bet.user_id)?.display_name ?? "Member"}
              </p>
              <p className="truncate text-sm font-medium">{bet.selection}</p>
              <p className="truncate text-xs text-muted-foreground">
                {[bet.event_name, bet.competition ?? bet.sport].filter(Boolean).join(" · ") || "—"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {money(Number(bet.stake))} @ {Number(bet.odds).toFixed(2)}
                {bet.bet_type !== "single" ? ` · ${bet.bet_type}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-base font-semibold text-success">
                {money(Number(bet.potential_return ?? Number(bet.stake) * Number(bet.odds)))}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {bet.event_start ? formatKickoff(bet.event_start) : "Date TBC"}
              </p>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
