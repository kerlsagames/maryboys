import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";

import { AppShell } from "@/components/AppShell";
import { HonourRoll } from "@/components/HonourRoll";
import { SideBetsList } from "@/components/SideBetsList";
import {
  CURRENT_SEASON,
  useOverallTotals,
  useOverallWinnings,
  useRoster,
  useSeasonTotals,
} from "@/hooks/useSeasonData";
import { money } from "@/lib/club";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SEASON_LABELS = [
  "13-14",
  "14-15",
  "15-16",
  "16-17",
  "17-18",
  "18-19",
  "19-20",
  "20-21",
  "21-22",
  "2023",
  "2024",
  "2025",
  "2026",
  "2027",
  "2028",
];

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: "History — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Fifteen years of Maryboys history: all-time returns per punter, the champions honour board and every side bet.",
      },
      { property: "og:title", content: "History — Maryboys Punters Club" },
      { property: "og:description", content: "All-time returns, champions honour board and side bets." },
    ],
  }),
  component: History,
});

function History() {
  const roster = useRoster();
  const overall = useOverallWinnings();
  const overallTotals = useOverallTotals();
  const seasonTotals = useSeasonTotals();

  const allTime = useMemo(() => {
    // Drive off the roster so every current member appears, even brand new ones.
    const rows = (roster.data ?? [])
      .map((member) => {
        const history = (overallTotals.data ?? []).find((row) => row.member_key === member.member_key);
        // All-time figures include this season's live tally so they move in real time.
        const current = (seasonTotals.data ?? []).find((entry) => entry.member_key === member.member_key);
        const currentBet = Number(current?.total_staked ?? 0);
        const currentWon = Number(current?.total_won ?? 0);
        const bet = Number(history?.total_bet ?? 0) + currentBet;
        const won = Number(history?.total_won ?? 0) + currentWon;
        const bySeason = new Map<string, number>();
        for (const season of overall.data ?? []) {
          if (season.member_key === member.member_key && season.amount !== null) {
            bySeason.set(season.season_label, Number(season.amount));
          }
        }
        if (current) bySeason.set(String(CURRENT_SEASON), currentWon);
        return {
          key: member.member_key,
          name: member.display_name,
          bet,
          won,
          percentage: bet ? (won / bet) * 100 : 0,
          bySeason,
        };
      })
      .sort((a, b) => b.percentage - a.percentage);
    const bet = rows.reduce((sum, row) => sum + row.bet, 0);
    const won = rows.reduce((sum, row) => sum + row.won, 0);
    return { rows, bet, won, percentage: bet ? (won / bet) * 100 : 0 };
  }, [roster.data, overallTotals.data, overall.data, seasonTotals.data]);


  return (
    <AppShell title="History">
      <Tabs defaultValue="alltime">
        <TabsList className="grid w-full grid-cols-3 gap-1">
          <TabsTrigger value="alltime" className="text-xs">
            All time
          </TabsTrigger>
          <TabsTrigger value="champions" className="text-xs">
            Champions
          </TabsTrigger>
          <TabsTrigger value="sidebets" className="text-xs">
            Side bets
          </TabsTrigger>
        </TabsList>

        <TabsContent value="alltime" className="mt-4 space-y-4">
          <div className="space-y-2">
            {allTime.rows.map((row, index) => (
              <Link
                key={row.key}
                to="/punter/$member"
                params={{ member: row.key }}
                className="block rounded-xl border border-border bg-card p-3 transition-colors hover:bg-card/70"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-center font-display text-lg text-muted-foreground">{index + 1}</span>
                    <div>
                      <p className="font-display text-xl tracking-wide">{row.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {money(row.bet)} bet · {money(row.won)} won
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-semibold ${row.percentage >= 100 ? "text-success" : row.percentage >= 80 ? "text-foreground" : "text-destructive"}`}
                  >
                    {row.percentage.toFixed(2)}%
                  </span>
                </div>
                <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
                  {SEASON_LABELS.map((label) => {
                    const amount = row.bySeason.get(label);
                    return (
                      <div
                        key={label}
                        className={`min-w-[58px] shrink-0 rounded-md border px-1.5 py-1 text-center ${
                          amount === undefined ? "border-border/50 bg-muted/30" : "border-border bg-background"
                        }`}
                      >
                        <p className="text-[10px] text-muted-foreground">{label}</p>
                        <p className="text-[11px] font-medium">{amount === undefined ? "—" : amount.toFixed(0)}</p>
                      </div>
                    );
                  })}
                </div>
              </Link>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Season-by-season winnings since 13-14. Grey squares are seasons a member wasn't in the club.
          </p>

          <div className="grid grid-cols-3 gap-2 border-t border-border pt-4">
            <Stat label="All-time bet" value={money(allTime.bet)} />
            <Stat label="All-time won" value={money(allTime.won)} />
            <Stat label="All-time return" value={`${allTime.percentage.toFixed(2)}%`} />
          </div>
        </TabsContent>

        <TabsContent value="champions" className="mt-4">
          <HonourRoll showIntro={false} />
        </TabsContent>

        <TabsContent value="sidebets" className="mt-4">
          <SideBetsList />
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3 text-center">
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-xl tracking-wide">{value}</p>
    </div>
  );
}
