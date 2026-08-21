import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Trophy } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { useBets, useMemberMap } from "@/hooks/useClubData";
import { formatKickoff, money } from "@/lib/club";

export const Route = createFileRoute("/_authenticated/recent-wins")({
  head: () => ({
    meta: [
      { title: "Recent wins — Maryboys Punters Club" },
      {
        name: "description",
        content: "The last 10 winning bets in the Maryboys Punters Club — who got up, what they were on and what it paid.",
      },
      { property: "og:title", content: "Recent wins — Maryboys Punters Club" },
      { property: "og:description", content: "The 10 most recent winners in the club." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecentWins,
});

function RecentWins() {
  const bets = useBets();
  const { map } = useMemberMap();

  const wins = useMemo(() => {
    const when = (bet: { settled_at: string | null; placed_at: string }) => bet.settled_at ?? bet.placed_at;
    return (bets.data ?? [])
      .filter((bet) => bet.status === "won")
      .sort((a, b) => when(b).localeCompare(when(a)))
      .slice(0, 10);
  }, [bets.data]);

  return (
    <AppShell title="Recent wins">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-display text-2xl tracking-wide text-primary">
          <Trophy className="size-5" />
          Last {wins.length} winners
        </p>
        <Link to="/live" className="text-xs font-semibold uppercase tracking-widest text-muted-foreground hover:text-foreground">
          Live tracker
        </Link>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
        {wins.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No winners logged yet. Someone get up.
          </p>
        ) : null}
        {wins.map((bet) => (
          <div
            key={bet.id}
            className="grid grid-cols-[1fr_auto] items-start gap-3 border-b border-border/60 px-4 py-3 last:border-b-0"
          >
            <div className="min-w-0">
              <p className="font-display text-lg leading-tight tracking-wide text-primary">
                {map.get(bet.user_id)?.display_name ?? "Member"}
              </p>
              <p className="text-sm font-medium">{bet.selection}</p>
              <p className="text-xs text-muted-foreground">
                {[bet.event_name, bet.competition ?? bet.sport].filter(Boolean).join(" · ") || "—"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {money(Number(bet.stake))} @ {Number(bet.odds).toFixed(2)}
                {bet.bet_type !== "single" ? ` · ${bet.bet_type}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="text-base font-semibold text-success">
                +{money(Number(bet.actual_return ?? Number(bet.stake) * Number(bet.odds)))}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatKickoff(bet.settled_at ?? bet.placed_at)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
