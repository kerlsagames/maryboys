import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Trophy, Radio, ChevronDown } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { BetReactions } from "@/components/BetReactions";
import { BetResultControls } from "@/components/BetResultControls";
import { Button } from "@/components/ui/button";
import { useRoster } from "@/hooks/useSeasonData";
import { useMemberWinningBets } from "@/hooks/useHistoryData";
import { useBets, useMemberMap } from "@/hooks/useClubData";
import { formatKickoff, money } from "@/lib/club";
import { normalizeSport } from "@/lib/sportGroups";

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

type WinRow = {
  id: string;
  betId: string | null;
  memberKey: string | null;
  name: string;
  description: string;
  amount: number;
  date: string;
  subtitle: string;
  sport: string;
};


function RecentWins() {
  const allWins = useMemberWinningBets(undefined);
  const roster = useRoster();
  const bets = useBets();
  const { map: profileMap } = useMemberMap();
  const [expanded, setExpanded] = useState<string | null>(null);

  const nameByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of roster.data ?? []) map.set(member.member_key, member.display_name);
    return map;
  }, [roster.data]);

  const wins = useMemo<WinRow[]>(() => {
    const historical: WinRow[] = (allWins.data ?? [])
      .filter((bet) => bet.bet_date && bet.source === "historical")
      .map((bet) => ({
        id: `hist-${bet.id}`,
        betId: null,
        memberKey: bet.member_key,
        name: nameByKey.get(bet.member_key) ?? bet.member_key,
        description: bet.description,
        amount: Number(bet.amount),
        date: bet.bet_date as string,
        subtitle: `${bet.season_year} season`,
        sport: normalizeSport(bet.sport, bet.description),
      }));

    const live: WinRow[] = (bets.data ?? [])
      .filter((bet) => bet.status === "won")
      .map((bet) => {
        const profile = profileMap.get(bet.user_id);
        return {
          id: `bet-${bet.id}`,
          betId: bet.id,
          memberKey: profile?.member_key ?? null,
          name: profile?.display_name ?? "Member",
          description: bet.selection,
          amount: Number(bet.actual_return ?? 0),
          date: bet.settled_at ?? bet.placed_at,
          subtitle: [bet.event_name, bet.competition ?? bet.sport].filter(Boolean).join(" · ") || "Settled bet",
          sport: normalizeSport(
            bet.sport,
            bet.competition,
            bet.event_name,
            bet.selection,
            bet.bet_type === "multi" ? "multi" : null,
          ),
        };
      });

    return [...live, ...historical]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10);
  }, [allWins.data, bets.data, nameByKey, profileMap]);

  return (
    <AppShell title="Recent wins">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-display text-2xl tracking-wide text-primary">
          <Trophy className="size-5" />
          Last {wins.length} winners
        </p>
        <Button
          asChild
          size="sm"
          className="gap-1.5 border border-destructive/40 bg-destructive/15 text-destructive shadow-sm hover:bg-destructive/25"
        >
          <Link to="/live">
            <Radio className="size-4" />
            Live bets
          </Link>
        </Button>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
        {wins.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No winners logged yet. Someone get up.
          </p>
        ) : null}
        {wins.map((bet) => {
          const open = expanded === bet.id;
          return (
            <div key={bet.id} className="border-b border-border/60 last:border-b-0">
              <button
                type="button"
                onClick={() => setExpanded(open ? null : bet.id)}
                aria-expanded={open}
                className="grid w-full grid-cols-[1fr_auto] items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/30"
              >
                <div className="min-w-0">
                  <p className="font-display text-lg leading-tight tracking-wide text-primary">{bet.name}</p>
                  <p className="flex items-center gap-1 text-sm font-medium text-muted-foreground">
                    {bet.sport}
                    <ChevronDown
                      className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`}
                      aria-hidden
                    />
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base font-semibold text-success">+{money(bet.amount)}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatKickoff(bet.date)}</p>
                </div>
              </button>

              {open ? (
                <div className="animate-fade-in px-4 pb-3">
                  <p className="text-sm font-medium">{bet.description}</p>
                  <p className="text-xs text-muted-foreground">{bet.subtitle}</p>
                  {bet.memberKey ? (
                    <Link
                      to="/punter/$member"
                      params={{ member: bet.memberKey }}
                      className="mt-1 inline-block text-xs text-primary underline"
                    >
                      View {bet.name}'s profile
                    </Link>
                  ) : null}
                  {bet.betId ? (
                    <>
                      <BetReactions betId={bet.betId} />
                      <BetResultControls betId={bet.betId} status="won" amount={bet.amount} />
                    </>
                  ) : null}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>

    </AppShell>
  );
}
