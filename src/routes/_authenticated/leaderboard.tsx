import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Crown } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { MonthlyChamps } from "@/components/MonthlyChamps";
import { SeasonWins } from "@/components/SeasonWins";
import { useRoster, useSeasonTotals, CURRENT_SEASON } from "@/hooks/useSeasonData";
import { money, teamStyle } from "@/lib/club";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";


export const Route = createFileRoute("/_authenticated/leaderboard")({
  head: () => ({
    meta: [
      { title: "Ladder — Maryboys Punters Club" },
      { name: "description", content: "Club ladder: dollars bet, dollars won and return percentage for all twelve Maryboys members, plus the team standings." },
      { property: "og:title", content: "Ladder — Maryboys Punters Club" },
      { property: "og:description", content: "Who's up, who's down, and which team is winning." },
    ],
  }),
  component: Leaderboard,
});

function Leaderboard() {
  const roster = useRoster();
  const totals = useSeasonTotals();
  const bets = useBets();
  const members = useMembers();

  const rows = useMemo(() => {
    const byKey = new Map<string, { staked: number; won: number; champs: number }>();
    for (const total of totals.data ?? []) {
      byKey.set(total.member_key, {
        staked: Number(total.total_staked),
        won: Number(total.total_won),
        champs: total.monthly_champ_wins,
      });
    }

    // Fold in bets logged through the app, matched by the member's club nickname.
    const keyByProfile = new Map<string, string>();
    for (const profile of members.data ?? []) {
      if (profile.member_key) keyByProfile.set(profile.id, profile.member_key);
    }
    for (const bet of bets.data ?? []) {
      const key = keyByProfile.get(bet.user_id);
      if (!key) continue;
      const current = byKey.get(key) ?? { staked: 0, won: 0, champs: 0 };
      current.staked += Number(bet.stake);
      current.won += Number(bet.actual_return ?? 0);
      byKey.set(key, current);
    }

    return (roster.data ?? [])
      .map((member) => {
        const stats = byKey.get(member.member_key) ?? { staked: 0, won: 0, champs: 0 };
        return {
          ...member,
          ...stats,
          percentage: stats.staked ? (stats.won / stats.staked) * 100 : 0,
        };
      })
      .sort((a, b) => b.won - a.won);
  }, [roster.data, totals.data, bets.data, members.data]);

  const teams = useMemo(() => {
    const map = new Map<string, { staked: number; won: number }>();
    for (const row of rows) {
      const current = map.get(row.team) ?? { staked: 0, won: 0 };
      current.staked += row.staked;
      current.won += row.won;
      map.set(row.team, current);
    }
    return [...map.entries()]
      .map(([team, stats]) => ({
        team,
        ...stats,
        percentage: stats.staked ? (stats.won / stats.staked) * 100 : 0,
      }))
      .sort((a, b) => b.won - a.won);
  }, [rows]);

  return (
    <AppShell title={`Ladder · ${CURRENT_SEASON} season`}>
      <Tabs defaultValue="members">
        <TabsList className="w-full">
          <TabsTrigger value="members" className="flex-1">
            Members
          </TabsTrigger>
          <TabsTrigger value="teams" className="flex-1">
            Teams
          </TabsTrigger>
        </TabsList>

        <TabsContent value="members" className="mt-4 space-y-2">
          <div className="flex flex-wrap gap-2 pb-1">
            {teams.map((team) => (
              <span
                key={team.team}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs ${teamStyle(team.team).chip}`}
              >
                <span className={`size-2 rounded-full ${teamStyle(team.team).dot}`} />
                {team.team}
              </span>
            ))}
          </div>
          {rows.map((row, index) => (
            <Link
              key={row.member_key}
              to="/punter/$member"
              params={{ member: row.member_key }}
              className={`flex items-center gap-3 rounded-xl border border-l-4 border-border bg-card p-3 transition-colors hover:bg-card/70 ${teamStyle(row.team).edge}`}
            >
              <span
                className={`w-7 shrink-0 text-center font-display text-xl ${
                  index === 0 ? "text-primary" : index === rows.length - 1 ? "text-destructive" : "text-muted-foreground"
                }`}
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`truncate font-display text-xl tracking-wide ${teamStyle(row.team).text}`}>
                  {row.display_name}
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className={`size-2 rounded-full ${teamStyle(row.team).dot}`} />
                  {row.team}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm">
                  <span className="text-muted-foreground">bet </span>
                  {money(row.staked)}
                </p>
                <p className="text-sm">
                  <span className="text-muted-foreground">won </span>
                  {money(row.won)}
                </p>
              </div>
              <div className="w-16 text-right">
                <p
                  className={`font-semibold ${
                    row.percentage >= 100 ? "text-success" : row.percentage >= 60 ? "text-foreground" : "text-destructive"
                  }`}
                >
                  {row.percentage.toFixed(2)}%
                </p>
                {row.champs > 0 ? (
                  <p className="mt-0.5 flex items-center justify-end gap-1 text-xs text-primary">
                    <Crown className="size-3" />
                    {row.champs}
                  </p>
                ) : null}
              </div>
            </Link>
          ))}
        </TabsContent>

        <TabsContent value="teams" className="mt-4 space-y-2">
          {teams.map((team, index) => (
            <div
              key={team.team}
              className={`rounded-xl border border-l-4 border-border bg-card p-4 ${teamStyle(team.team).edge}`}
            >
              <div className="flex items-center justify-between">
                <h2 className={`font-display text-2xl tracking-wide ${teamStyle(team.team).text}`}>{team.team}</h2>
                <Badge variant="outline" className={index === 0 ? "border-primary/40 bg-primary/15 text-primary" : ""}>
                  {team.percentage.toFixed(2)}%
                </Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {money(team.staked)} bet · {money(team.won)} won
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                {rows
                  .filter((row) => row.team === team.team)
                  .map((row) => row.display_name)
                  .join(" · ")}
              </p>
            </div>
          ))}
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
