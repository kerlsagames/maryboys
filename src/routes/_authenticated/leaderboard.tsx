import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Crown } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { MonthlyChamps } from "@/components/MonthlyChamps";
import { MonthlyChampsHistory } from "@/components/MonthlyChampsHistory";
import { SeasonWins } from "@/components/SeasonWins";
import { useRoster, useSeasonTotals, CURRENT_SEASON } from "@/hooks/useSeasonData";
import { useBets, useMembers } from "@/hooks/useClubData";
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
  const members = useMembers();
  const bets = useBets();

  /** Potential return still riding on pending bets, per member key. */
  const pendingByKey = useMemo(() => {
    const keyByUser = new Map<string, string>();
    for (const member of members.data ?? []) {
      if (member.member_key) keyByUser.set(member.id, member.member_key);
    }
    const map = new Map<string, number>();
    for (const bet of bets.data ?? []) {
      if (bet.status !== "pending") continue;
      const key = keyByUser.get(bet.user_id);
      if (!key) continue;
      const potential = Number(bet.potential_return ?? Number(bet.stake) * Number(bet.odds)) || 0;
      map.set(key, (map.get(key) ?? 0) + potential);
    }
    return map;
  }, [members.data, bets.data]);

  const rows = useMemo(() => {
    const byKey = new Map<string, { staked: number; won: number; champs: number }>();
    for (const total of totals.data ?? []) {
      byKey.set(total.member_key, {
        staked: Number(total.total_staked),
        won: Number(total.total_won),
        champs: total.monthly_champ_wins,
      });
    }

    return (roster.data ?? [])
      .map((member) => {
        const stats = byKey.get(member.member_key) ?? { staked: 0, won: 0, champs: 0 };
        return {
          ...member,
          ...stats,
          pending: pendingByKey.get(member.member_key) ?? 0,
          percentage: stats.staked ? (stats.won / stats.staked) * 100 : 0,
        };
      })
      .sort((a, b) => b.won - a.won || b.percentage - a.percentage);
  }, [roster.data, totals.data, pendingByKey]);


  const teams = useMemo(() => {
    const map = new Map<string, { staked: number; won: number; pending: number }>();
    for (const row of rows) {
      const current = map.get(row.team) ?? { staked: 0, won: 0, pending: 0 };
      current.staked += row.staked;
      current.won += row.won;
      current.pending += row.pending;
      map.set(row.team, current);
    }
    return [...map.entries()]
      .map(([team, stats]) => ({
        team,
        ...stats,
        percentage: stats.staked ? (stats.won / stats.staked) * 100 : 0,
      }))
      .sort((a, b) => b.percentage - a.percentage || b.won - a.won);
  }, [rows]);


  return (
    <AppShell title={`Ladder · ${CURRENT_SEASON} season`}>
      <Tabs defaultValue="members">
        <TabsList className="grid w-full grid-cols-4 gap-1">
          <TabsTrigger value="members" className="text-xs">
            Members
          </TabsTrigger>
          <TabsTrigger value="teams" className="text-xs">
            Teams
          </TabsTrigger>
          <TabsTrigger value="wins" className="text-xs">
            {CURRENT_SEASON} wins
          </TabsTrigger>
          <TabsTrigger value="champs" className="text-xs">
            Monthly champs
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
              <div className="w-20 text-right">
                <p
                  className={`font-semibold ${
                    row.percentage >= 100 ? "text-success" : row.percentage >= 60 ? "text-foreground" : "text-destructive"
                  }`}
                >
                  {row.percentage.toFixed(2)}%
                </p>
                {row.pending > 0 ? (
                  <p className="mt-0.5 text-[11px] leading-tight text-primary">
                    {money(row.pending)} live
                  </p>
                ) : null}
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
                <div className="text-right">
                  <Badge variant="outline" className={index === 0 ? "border-primary/40 bg-primary/15 text-primary" : ""}>
                    {team.percentage.toFixed(2)}%
                  </Badge>
                  {team.pending > 0 ? (
                    <p className="mt-1 text-xs text-primary">{money(team.pending)} to win live</p>
                  ) : null}
                </div>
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

        <TabsContent value="wins" className="mt-4">
          <SeasonWins />
        </TabsContent>

        <TabsContent value="champs" className="mt-4 space-y-6">
          <MonthlyChamps />
          <MonthlyChampsHistory />
        </TabsContent>
      </Tabs>

      <p className="mt-6 text-center text-xs uppercase tracking-[0.18em] text-muted-foreground">
        Click a player to see individual statistics
      </p>
    </AppShell>

  );
}
