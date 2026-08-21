import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Radio } from "lucide-react";

import { AppShell } from "@/components/AppShell";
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

  return (
    <AppShell title="Live bet tracker">
      <p className="flex items-center gap-2 font-display text-2xl tracking-wide text-primary">
        <Radio className="size-5 animate-pulse" />
        {live.length} bets running
      </p>

      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-border bg-muted/40 px-4 py-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          <span>Maryboy &amp; bet</span>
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
