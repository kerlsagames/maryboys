import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, Radio, ThumbsDown, Trophy } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { BetActions } from "@/components/BetActions";
import { BetLegs } from "@/components/BetLegs";
import { BetReactions } from "@/components/BetReactions";

import { EditBetDetails } from "@/components/EditBetDetails";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useBets, useMemberMap } from "@/hooks/useClubData";
import { collectOf, formatKickoff, money } from "@/lib/club";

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
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel("live-tracker")
      .on("postgres_changes", { event: "*", schema: "public", table: "bets" }, () => {
        queryClient.invalidateQueries({ queryKey: ["bets"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "bet_legs" }, () => {
        queryClient.invalidateQueries({ queryKey: ["bet-legs"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);


  const { upcoming, futures } = useMemo(() => {
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const pending = (bets.data ?? [])
      .filter((bet) => bet.status === "pending")
      .sort((a, b) => {
        if (!a.event_start) return 1;
        if (!b.event_start) return -1;
        return a.event_start.localeCompare(b.event_start);
      });
    return {
      upcoming: pending.filter((bet) => bet.event_start && new Date(bet.event_start).getTime() - now <= weekMs),
      futures: pending.filter((bet) => !bet.event_start || new Date(bet.event_start).getTime() - now > weekMs),
    };
  }, [bets.data]);

  return (
    <AppShell title="Live bet tracker">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 font-display text-2xl tracking-wide text-primary">
          <Radio className="size-5 animate-pulse" />
          {upcoming.length + futures.length} bets running
        </p>
        <Button
          asChild
          size="sm"
          className="gap-1.5 border border-primary/40 bg-primary/15 text-primary shadow-sm hover:bg-primary/25"
        >
          <Link to="/recent-wins">
            <Trophy className="size-4" />
            Recent wins
          </Link>
        </Button>
      </div>

      {["upcoming", "futures"].map((section) => {
        const isUpcoming = section === "upcoming";
        const sectionBets = isUpcoming ? upcoming : futures;
        if (sectionBets.length === 0 && !isUpcoming && upcoming.length === 0) return null;
        return (
          <div key={section} className="mt-4">
            <h3 className="mb-2 flex items-center gap-2 font-display text-sm uppercase tracking-widest text-muted-foreground">
              {isUpcoming ? (
                <>
                  <span className="size-2 rounded-full bg-primary" />
                  Within the next week
                </>
              ) : (
                <>
                  <span className="size-2 rounded-full bg-warning" />
                  Futures (more than a week)
                </>
              )}
            </h3>
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              {sectionBets.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  {isUpcoming ? "Nothing running in the next week." : "No long-term futures running."}
                </p>
              ) : (
                sectionBets.map((bet) => {
                  const expanded = openId === bet.id;
                  return (
                    <div key={bet.id} className="border-b border-border/60 last:border-b-0">
                      <button
                        type="button"
                        onClick={() => setOpenId(expanded ? null : bet.id)}
                        aria-expanded={expanded}
                        className="grid w-full grid-cols-[1fr_auto] items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
                      >
                        <div className="min-w-0">
                          <p className="font-display text-lg leading-tight tracking-wide text-primary">
                            {map.get(bet.user_id)?.display_name ?? "Member"}
                          </p>
                          <p className={`text-sm font-medium ${expanded ? "" : "truncate"}`}>{bet.selection}</p>
                          <p className={`text-xs text-muted-foreground ${expanded ? "" : "truncate"}`}>
                            {[bet.event_name, bet.competition ?? bet.sport].filter(Boolean).join(" · ") || "—"}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {money(Number(bet.stake))} @ {Number(bet.odds).toFixed(2)}
                            {bet.is_bonus ? " · bonus" : ""}
                            {bet.bet_type !== "single" ? ` · ${bet.bet_type}` : ""}
                          </p>
                        </div>
                        <div className="flex items-start gap-1 text-right">
                          <div>
                            <p className="text-base font-semibold text-success">
                              {money(collectOf(bet))}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {bet.event_start ? formatKickoff(bet.event_start) : "Date TBC"}
                            </p>
                          </div>
                          <ChevronDown
                            className={`mt-1 size-4 shrink-0 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`}
                          />
                        </div>
                      </button>

                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pb-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <BetReactions betId={bet.id} />
                          <EditBetDetails betId={bet.id} ownerId={bet.user_id} />
                        </div>
                        <BetActions
                          betId={bet.id}
                          ownerId={bet.user_id}
                          stake={Number(bet.stake)}
                          odds={Number(bet.odds)}
                          bonus={bet.is_bonus}
                        />
                      </div>

                      {expanded ? (
                        <>
                          {bet.bet_type === "multi" ? <BetLegs betId={bet.id} /> : null}
                          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/60 bg-muted/20 px-4 py-3 text-xs">
                          <Detail label="Maryboy" value={map.get(bet.user_id)?.display_name ?? "Member"} />
                          <Detail label="Bet type" value={bet.bet_type === "multi" ? "Multi" : "Single"} />
                          <Detail label="Selection" value={bet.selection} full />
                          <Detail
                            label="Event"
                            value={
                              bet.event_name ||
                              [bet.home_team, bet.away_team].filter(Boolean).join(" v ") ||
                              "—"
                            }
                            full
                          />
                          <Detail label="Sport" value={bet.competition ?? bet.sport ?? "—"} />
                          <Detail label="Market" value={bet.market_type} />
                          <Detail label="Stake" value={money(Number(bet.stake))} />
                          <Detail label="Odds" value={Number(bet.odds).toFixed(2)} />
                          <Detail
                            label="To collect"
                            value={money(collectOf(bet))}
                          />
                          <Detail
                            label="Ends"
                            value={bet.event_start ? formatKickoff(bet.event_start) : "Date TBC"}
                          />
                          <Detail label="Placed" value={formatKickoff(bet.placed_at)} />
                          {bet.needs_admin ? <Detail label="Status" value="With the admin" /> : null}
                        </dl>
                        </>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}

      <Button
        asChild
        size="sm"
        className="mt-4 w-full gap-1.5 border border-destructive/40 bg-destructive/15 text-destructive shadow-sm hover:bg-destructive/25"
      >
        <Link to="/losing-bets">
          <ThumbsDown className="size-4" />
          Losing bets
        </Link>
      </Button>
    </AppShell>
  );
}

function Detail({ label, value, full }: { label: string; value: string; full?: boolean }) {
  return (
    <div className={full ? "col-span-2" : ""}>
      <dt className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}

