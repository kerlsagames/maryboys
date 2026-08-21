import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Crown } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import {
  CURRENT_SEASON,
  useMonthlyChampions,
  useOverallTotals,
  useOverallWinnings,
  useRoster,
  useSeasonTotals,
  useWinningBets,
} from "@/hooks/useSeasonData";
import { money } from "@/lib/club";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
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

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: "History — Maryboys Punters Club" },
      { name: "description", content: "Every winning bet the Maryboys have landed, monthly champions and lifetime return percentages." },
      { property: "og:title", content: "History — Maryboys Punters Club" },
      { property: "og:description", content: "Winning bets, monthly champs and long-run percentages." },
    ],
  }),
  component: History,
});

function History() {
  const roster = useRoster();
  const totals = useSeasonTotals();
  const champions = useMonthlyChampions();
  const winners = useWinningBets();
  const overall = useOverallWinnings();
  const overallTotals = useOverallTotals();

  const nameFor = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of roster.data ?? []) map.set(member.member_key, member.display_name);
    return map;
  }, [roster.data]);

  const perMember = useMemo(() => {
    return (roster.data ?? [])
      .map((member) => {
        const total = (totals.data ?? []).find((row) => row.member_key === member.member_key);
        const bets = (winners.data ?? []).filter((row) => row.member_key === member.member_key);
        const staked = Number(total?.total_staked ?? 0);
        const won = Number(total?.total_won ?? 0);
        return {
          ...member,
          staked,
          won,
          percentage: staked ? (won / staked) * 100 : 0,
          bets,
        };
      })
      .sort((a, b) => b.won - a.won);
  }, [roster.data, totals.data, winners.data]);

  const club = useMemo(() => {
    const staked = perMember.reduce((sum, row) => sum + row.staked, 0);
    const won = perMember.reduce((sum, row) => sum + row.won, 0);
    return { staked, won, percentage: staked ? (won / staked) * 100 : 0, wins: winners.data?.length ?? 0 };
  }, [perMember, winners.data]);

  const allTime = useMemo(() => {
    const rows = (overallTotals.data ?? [])
      .map((row) => {
        const bet = Number(row.total_bet);
        const won = Number(row.total_won);
        const bySeason = new Map<string, number>();
        for (const season of overall.data ?? []) {
          if (season.member_key === row.member_key && season.amount !== null) {
            bySeason.set(season.season_label, Number(season.amount));
          }
        }
        return {
          key: row.member_key,
          name: nameFor.get(row.member_key) ?? row.member_key,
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
  }, [overallTotals.data, overall.data, nameFor]);

  return (
    <AppShell title="History">
      <div className="mb-4 grid grid-cols-3 gap-2">
        <Stat label="All-time bet" value={money(allTime.bet)} />
        <Stat label="All-time won" value={money(allTime.won)} />
        <Stat label="Return" value={`${allTime.percentage.toFixed(2)}%`} />
      </div>

      <Tabs defaultValue="alltime">
        <TabsList className="w-full">
          <TabsTrigger value="alltime" className="flex-1">
            All time
          </TabsTrigger>
          <TabsTrigger value="winners" className="flex-1">
            {CURRENT_SEASON} wins
          </TabsTrigger>
          <TabsTrigger value="champs" className="flex-1">
            Monthly champs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="alltime" className="mt-4 space-y-4">
          <div className="space-y-2">
            {allTime.rows.map((row, index) => (
              <div key={row.key} className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-center font-display text-lg text-muted-foreground">
                      {index + 1}
                    </span>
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
                        <p className="text-[11px] font-medium">
                          {amount === undefined ? "—" : amount.toFixed(0)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Season-by-season winnings since 13-14. Grey squares are seasons a member wasn't in the club.
          </p>
        </TabsContent>

        <TabsContent value="winners" className="mt-4">
          <p className="mb-3 text-xs text-muted-foreground">
            {club.wins} winning bets recorded in the {CURRENT_SEASON} season.
          </p>
          <Accordion type="single" collapsible className="space-y-2">
            {perMember.map((member) => (
              <AccordionItem
                key={member.member_key}
                value={member.member_key}
                className="rounded-xl border border-border bg-card px-3"
              >
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex w-full items-center justify-between gap-3 pr-2 text-left">
                    <div>
                      <p className="font-display text-xl tracking-wide">{member.display_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {member.bets.length} wins · {member.team}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{money(member.won)}</p>
                      <p className="text-xs text-muted-foreground">{member.percentage.toFixed(2)}%</p>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ul className="divide-y divide-border/60">
                    {member.bets.length === 0 ? (
                      <li className="py-2 text-sm text-muted-foreground">No winners logged yet.</li>
                    ) : null}
                    {member.bets.map((bet) => (
                      <li key={bet.id} className="flex items-center justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm">{bet.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {bet.bet_date
                              ? new Date(bet.bet_date).toLocaleDateString("en-AU", {
                                  day: "numeric",
                                  month: "short",
                                })
                              : "Date unknown"}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-success">
                          {money(Number(bet.amount))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </TabsContent>

        <TabsContent value="champs" className="mt-4 grid grid-cols-2 gap-2">
          {MONTHS.map((label, index) => {
            const champ = (champions.data ?? []).find((row) => row.month === index + 1);
            return (
              <div key={label} className="rounded-xl border border-border bg-card p-3">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
                {champ?.member_key ? (
                  <>
                    <p className="mt-1 flex items-center gap-1 font-display text-xl tracking-wide text-primary">
                      <Crown className="size-4" />
                      {nameFor.get(champ.member_key) ?? champ.member_key}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {money(Number(champ.percentage ?? 0))} won
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-sm text-muted-foreground">Up for grabs</p>
                )}
              </div>
            );
          })}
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
