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
        .sort((a, b) => (a.event_start ?? "").localeCompare(b.event_start ?? "")),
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
          on the line to collect · {money(atStake)} at stake
        </p>
        {live[0]?.event_start ? (
          <p className="mt-3 text-xs text-muted-foreground">Next jump: {formatKickoff(live[0].event_start)}</p>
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



      <div className="mt-5 space-y-3">
        {live.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            Nothing running right now. Get something on.
          </p>
        ) : null}
        {live.map((bet) => (
          <BetCard key={bet.id} bet={bet} member={map.get(bet.user_id) ?? null} />
        ))}
      </div>
    </AppShell>
  );
}
