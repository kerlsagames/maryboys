import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Radio, ThumbsDown } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { BetReactions } from "@/components/BetReactions";
import { BetResultControls } from "@/components/BetResultControls";
import { Button } from "@/components/ui/button";
import { useBets, useMemberMap } from "@/hooks/useClubData";
import { formatKickoff, money } from "@/lib/club";

export const Route = createFileRoute("/_authenticated/losing-bets")({
  head: () => ({
    meta: [
      { title: "Losing bets — Maryboys Punters Club" },
      {
        name: "description",
        content: "The last 20 losing bets in the Maryboys Punters Club — what went down and how much went with it.",
      },
      { property: "og:title", content: "Losing bets — Maryboys Punters Club" },
      { property: "og:description", content: "The last 20 losers in the club." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LosingBets,
});

function LosingBets() {
  const bets = useBets();
  const { map } = useMemberMap();

  const losses = useMemo(() => {
    return (bets.data ?? [])
      .filter((bet) => bet.status === "lost")
      .sort((a, b) => b.placed_at.localeCompare(a.placed_at))
      .slice(0, 20);
  }, [bets.data]);

  return (
    <AppShell title="Losing bets">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-display text-2xl tracking-wide text-destructive">
          <ThumbsDown className="size-5" />
          Last {losses.length} losing bets
        </p>
        <Button
          asChild
          size="sm"
          className="gap-1.5 border border-primary/40 bg-primary/15 text-primary shadow-sm hover:bg-primary/25"
        >
          <Link to="/live">
            <Radio className="size-4" />
            Live bets
          </Link>
        </Button>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
        {losses.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No losing bets logged yet. The boys are on fire.
          </p>
        ) : null}
        {losses.map((bet) => (
          <div key={bet.id} className="border-b border-border/60 px-4 py-3 last:border-b-0">
            <div className="grid grid-cols-[1fr_auto] items-start gap-3">
              <div className="min-w-0">
                <p className="font-display text-lg leading-tight tracking-wide text-destructive">
                  {map.get(bet.user_id)?.display_name ?? "Member"}
                </p>
                <p className="text-sm font-medium">{bet.selection}</p>
                <p className="text-xs text-muted-foreground">
                  {[bet.event_name, bet.competition ?? bet.sport].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <div className="text-right">
                <p className="text-base font-semibold text-destructive">
                  {bet.is_bonus ? "Bonus" : `-${money(Number(bet.stake))}`}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{formatKickoff(bet.placed_at)}</p>
              </div>
            </div>
            <BetReactions betId={bet.id} />
            <BetResultControls betId={bet.id} status="lost" amount={Number(bet.actual_return ?? 0)} />
          </div>
        ))}
      </div>
    </AppShell>
  );
}
