import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import {
  Crown,
  DollarSign,
  Dice5,
  Flame,
  Medal,
  Shirt,
  Star,
  Target,
  TriangleAlert,
  Trophy,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { BackButton } from "@/components/BackButton";
import { MemberAvatar } from "@/components/MemberAvatar";
import { useBets, useMembers } from "@/hooks/useClubData";
import {
  CURRENT_SEASON,
  useOverallWinnings,
  useRoster,
  useSeasonTotals,
} from "@/hooks/useSeasonData";
import {
  honourMembers,
  useMemberSideBets,
  useMemberWinningBets,
  useSeasonHonours,
  useSeasonLadders,
} from "@/hooks/useHistoryData";
import { money, teamStyle } from "@/lib/club";
import { buildRecord } from "@/lib/record";
import { seasonSlug } from "@/lib/seasons";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

/** Every member stakes $40 a month, so a full season is $480 in the kitty. */
const SEASON_KITTY = 480;

export const Route = createFileRoute("/_authenticated/punter/$member")({
  head: () => ({
    meta: [
      { title: "Punter profile — Maryboys Punters Club" },
      {
        name: "description",
        content: "One punter's full Maryboys record: trophies, biggest wins, season placings and side bets.",
      },
      { property: "og:title", content: "Punter profile — Maryboys Punters Club" },
      { property: "og:description", content: "Trophies, big wins, placings and side bets." },
    ],
  }),
  component: Punter,
  errorComponent: ({ error }) => (
    <AppShell title="Punter">
      <p role="alert" className="text-sm text-destructive">
        {error.message}
      </p>
    </AppShell>
  ),
  notFoundComponent: () => (
    <AppShell title="Punter">
      <p className="text-sm text-muted-foreground">No punter with that name.</p>
    </AppShell>
  ),
});

function Punter() {
  const { member: memberKey } = Route.useParams();
  const roster = useRoster();
  const member = (roster.data ?? []).find((row) => row.member_key === memberKey);
  const name = member?.display_name;
  const style = teamStyle(member?.team);

  const seasonTotals = useSeasonTotals();
  const honours = useSeasonHonours();
  const winningBets = useMemberWinningBets(memberKey);
  const sideBets = useMemberSideBets(name);
  const allWinnings = useOverallWinnings();
  const ladders = useSeasonLadders();
  const profiles = useMembers();

  /** The signed-in account behind this roster spot — owns the profile pic. */
  const memberProfile = (profiles.data ?? []).find((row) => row.member_key === memberKey);
  const allBets = useBets();

  const current = (seasonTotals.data ?? []).find((row) => row.member_key === memberKey);

  /** Season-by-season card: money won, team that year, return % and finishing spot. */
  const seasons = useMemo(() => {
    const rows = allWinnings.data ?? [];
    const bySeason = new Map<string, { member_key: string; amount: number }[]>();
    for (const row of rows) {
      if (row.amount == null) continue;
      const list = bySeason.get(row.season_label) ?? [];
      list.push({ member_key: row.member_key, amount: Number(row.amount) });
      bySeason.set(row.season_label, list);
    }

    const honourFor = new Map<string, (typeof honours.data extends undefined ? never : NonNullable<typeof honours.data>[number])>();
    for (const season of honours.data ?? []) honourFor.set(season.season_label, season);

    const mine = rows
      .filter((row) => row.member_key === memberKey && row.amount != null)
      .sort((a, b) => b.season_order - a.season_order);

    return mine.map((row) => {
      const field = (bySeason.get(row.season_label) ?? []).sort((a, b) => b.amount - a.amount);
      const position = field.findIndex((entry) => entry.member_key === memberKey) + 1;
      const amount = Number(row.amount);
      const honour = honourFor.get(row.season_label);
      let team: string | null = null;
      let pct: number | null = null;
      if (honour && name) {
        const winners = honourMembers(honour.winners).find((entry) => entry.member === name);
        const losers = honourMembers(honour.losers).find((entry) => entry.member === name);
        if (winners) {
          team = honour.winning_team ?? null;
          pct = winners.pct;
        } else if (losers) {
          team = honour.losing_team ?? null;
          pct = losers.pct;
        }
      }
      return {
        label: row.season_label,
        amount,
        team,
        pct: pct ?? (amount / SEASON_KITTY) * 100,
        position,
        field: field.length,
      };
    });
  }, [allWinnings.data, honours.data, memberKey, name]);

  const placings = useMemo(() => {
    const counts = [0, 0, 0, 0];
    for (const season of seasons) {
      if (season.position >= 1 && season.position <= 4) counts[season.position - 1]! += 1;
    }
    return counts;
  }, [seasons]);

  const spoonCount = useMemo(
    () => (honours.data ?? []).filter((season) => season.hall_of_shame_member === name).length,
    [honours.data, name],
  );

  const trophies = useMemo(() => {
    if (!name) return [];
    const list: { season: string; label: string; icon: "cup" | "shame" | "money" | "star" | "shirt" | "flame" }[] = [];
    for (const season of honours.data ?? []) {
      if (honourMembers(season.winners).some((entry) => entry.member === name)) {
        list.push({
          season: season.season_label,
          label: `Champion — ${season.winning_team ?? "winning team"}`,
          icon: "cup",
        });
      }
      if (season.best_individual_member === name) {
        list.push({
          season: season.season_label,
          label: `Best individual${season.best_individual_pct != null ? ` (${Number(season.best_individual_pct).toFixed(0)}%)` : ""}`,
          icon: "star",
        });
      }
      if (season.biggest_win_member === name) {
        list.push({
          season: season.season_label,
          label: `Biggest win ${money(season.biggest_win_amount)}`,
          icon: "money",
        });
      }
      if (season.hall_of_shame_member === name) {
        list.push({
          season: season.season_label,
          label: `Hall of shame${season.hall_of_shame_pct != null ? ` (${Number(season.hall_of_shame_pct).toFixed(2)}%)` : ""}`,
          icon: "shame",
        });
      }
      if (season.most_awards_member?.includes(name)) {
        list.push({
          season: season.season_label,
          label: `Most individual awards${season.most_awards_count != null ? ` (${season.most_awards_count})` : ""}`,
          icon: "star",
        });
      }
      if (season.most_penalties_member?.includes(name)) {
        list.push({
          season: season.season_label,
          label: `Most penalties${season.most_penalties_count != null ? ` (${season.most_penalties_count})` : ""}`,
          icon: "flame",
        });
      }
      if (season.shirt_trophy_member === name) {
        list.push({
          season: season.season_label,
          label: `Shirt trophy${season.shirt_trophy_count != null ? ` (${season.shirt_trophy_count})` : ""}`,
          icon: "shirt",
        });
      }
    }
    return list;
  }, [honours.data, name]);

  const record = useMemo(() => {
    const bets = winningBets.data ?? [];
    if (bets.length === 0) return null;
    const amounts = bets.map((bet) => Number(bet.amount));
    const total = amounts.reduce((sum, value) => sum + value, 0);
    const biggest = bets.reduce((best, bet) => (Number(bet.amount) > Number(best.amount) ? bet : best), bets[0]!);
    const sports = new Map<string, { wins: number; collected: number }>();
    for (const bet of bets) {
      const key = sportOf([bet.sport, bet.description].filter(Boolean).join(" · "));
      const entry = sports.get(key) ?? { wins: 0, collected: 0 };
      entry.wins += 1;
      entry.collected += Number(bet.amount);
      sports.set(key, entry);
    }
    const allSports = [...sports.entries()].sort(
      (a, b) => b[1].wins - a[1].wins || b[1].collected - a[1].collected,
    );
    const topSports = allSports.slice(0, 3);
    return { count: bets.length, total, average: total / bets.length, biggest, topSports, allSports };
  }, [winningBets.data]);


  const sideBetHonours = useMemo(
    () =>
      (sideBets.data ?? [])
        .filter((row) => row.placing_label)
        .sort((a, b) => (b.side_bet_games?.season_order ?? 0) - (a.side_bet_games?.season_order ?? 0)),
    [sideBets.data],
  );

  /** Where this punter's team finished in each season ladder, plus their own rank. */
  const teamRuns = useMemo(() => {
    if (!name) return [];
    const all = ladders.data ?? [];
    /** Individual rankings per season, worked out from every ladder member's %. */
    const rankBySeason = new Map<string, Map<string, number>>();
    for (const team of all) {
      const bucket = rankBySeason.get(team.season_label) ?? new Map<string, number>();
      rankBySeason.set(team.season_label, bucket);
    }
    for (const [season, bucket] of rankBySeason) {
      const rows = all
        .filter((team) => team.season_label === season)
        .flatMap((team) => team.season_ladder_members ?? [])
        .map((row) => ({ name: row.member_name, pct: row.member_pct == null ? null : Number(row.member_pct) }))
        .sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1));
      rows.forEach((row, index) => {
        if (row.pct != null) bucket.set(row.name, index + 1);
      });
    }

    return all
      .filter((team) =>
        (team.season_ladder_members ?? []).some((row) => row.member_name === name),
      )
      .map((team) => {
        const mine = (team.season_ladder_members ?? []).find((row) => row.member_name === name);
        return {
          season: team.season_label,
          slug: seasonSlug(team.season_label),
          order: team.season_order,
          position: team.position,
          team: team.team_name,
          pct: team.team_pct == null ? null : Number(team.team_pct),
          myPct: mine?.member_pct == null ? null : Number(mine.member_pct),
          myPosition: rankBySeason.get(team.season_label)?.get(name) ?? 0,
        };
      })
      .sort((a, b) => b.order - a.order);
  }, [ladders.data, name]);

  /** Team name for a season label, taken from the ladder data. */
  const teamBySeasonSlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const run of teamRuns) map.set(run.slug, run.team);
    return map;
  }, [teamRuns]);

  const teamPlacings = useMemo(() => {
    const counts = [0, 0, 0, 0];
    for (const run of teamRuns) {
      if (run.position >= 1 && run.position <= 4) counts[run.position - 1]! += 1;
    }
    return counts;
  }, [teamRuns]);

  if (roster.isLoading) {
    return (
      <AppShell title="Punter">
        <p className="text-sm text-muted-foreground">Loading…</p>
      </AppShell>
    );
  }

  if (!member) {
    return (
      <AppShell title="Punter">
        <p className="text-sm text-muted-foreground">No punter with that name.</p>
      </AppShell>
    );
  }

  const myBets = (allBets.data ?? []).filter((bet) => bet.user_id === memberProfile?.id);
  const liveRecord = buildRecord(myBets);

  const currentPct =
    current && Number(current.total_staked) > 0
      ? (Number(current.total_won) / Number(current.total_staked)) * 100
      : 0;

  return (
    <AppShell title="Punter profile">
      <BackButton />
      <header
        className={`relative overflow-hidden rounded-2xl border border-border border-l-4 bg-gradient-to-br from-card via-card to-primary/10 p-5 ${style.edge}`}
      >
        <Trophy className="pointer-events-none absolute -right-4 -top-4 size-32 text-primary/5" />
        <div className="flex items-start gap-4">
          <MemberAvatar
            profileId={memberProfile?.id ?? null}
            displayName={member.display_name}
            avatarUrl={memberProfile?.avatar_url ?? null}
          />
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-muted-foreground">
              <span className={`size-2 rounded-full ${style.dot}`} />
              {member.team}
            </p>
            <h2 className={`mt-1 font-display text-4xl leading-none tracking-wide sm:text-5xl ${style.text}`}>
              {member.display_name}
            </h2>
          </div>
        </div>
        <p className="mt-4 font-display text-2xl tracking-wide text-primary">{CURRENT_SEASON} stats</p>
        <div className="mt-2 flex flex-wrap items-end gap-x-6 gap-y-3">
          <BigFigure label={`${CURRENT_SEASON} return`} value={`${currentPct.toFixed(1)}%`} tone={currentPct >= 100 ? "text-success" : currentPct >= 60 ? "text-foreground" : "text-destructive"} />
          <BigFigure label={`${CURRENT_SEASON} won`} value={money(current?.total_won ?? 0)} tone="text-success" />
          <BigFigure label={`${CURRENT_SEASON} bet`} value={money(current?.total_staked ?? 0)} />
        </div>
        {current && current.monthly_champ_wins > 0 ? (
          <Badge variant="outline" className="mt-4 border-primary/40 bg-primary/15 text-primary">
            <Crown className="mr-1 size-3" />
            {current.monthly_champ_wins} monthly champ win{current.monthly_champ_wins === 1 ? "" : "s"} this season
          </Badge>
        ) : null}
      </header>

      {liveRecord.settled > 0 || liveRecord.pending > 0 ? (
        <section className="mt-6 rounded-2xl border border-border bg-card p-4">
          <p className="mb-1 text-xs uppercase tracking-[0.15em] text-muted-foreground">
            Win / loss record (bets logged in the app)
          </p>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <BigFigure
              label="Record"
              value={`${liveRecord.wins}\u2013${liveRecord.losses}`}
              tone={liveRecord.strikeRate >= 50 ? "text-success" : "text-foreground"}
            />
            <BigFigure
              label="Strike rate"
              value={`${liveRecord.strikeRate.toFixed(0)}%`}
              tone={liveRecord.strikeRate >= 50 ? "text-success" : "text-destructive"}
            />
            <BigFigure
              label="Profit"
              value={`${liveRecord.profit >= 0 ? "+" : "-"}${money(Math.abs(liveRecord.profit))}`}
              tone={liveRecord.profit >= 0 ? "text-success" : "text-destructive"}
            />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Figure label="Staked" value={money(liveRecord.staked)} />
            <Figure label="Collected" value={money(liveRecord.returned)} tone="text-success" />
            <Figure label="Pending" value={String(liveRecord.pending)} />
            <Figure
              label="Current streak"
              value={
                liveRecord.currentStreak.kind === "none"
                  ? "\u2014"
                  : `${liveRecord.currentStreak.length} ${liveRecord.currentStreak.kind === "won" ? "W" : "L"}`
              }
              tone={liveRecord.currentStreak.kind === "lost" ? "text-destructive" : "text-success"}
            />
            <Figure label="Best win streak" value={`${liveRecord.longestWinStreak}`} />
            <Figure label="Worst losing run" value={`${liveRecord.longestLoseStreak}`} tone="text-destructive" />
            <Figure
              label="Biggest collect"
              value={liveRecord.biggestWin ? money(Number(liveRecord.biggestWin.actual_return ?? 0)) : "\u2014"}
              tone="text-success"
            />
            <Figure
              label="Biggest loss"
              value={liveRecord.biggestLoss ? money(Number(liveRecord.biggestLoss.stake)) : "\u2014"}
              tone="text-destructive"
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Only counts bets logged in the app \u2014 the old books recorded wins only.
          </p>
        </section>
      ) : null}

      <h3 className="mb-2 mt-6 font-display text-2xl tracking-wide">Career stats</h3>

      <section className="rounded-2xl border border-border bg-card p-4">
        <p className="mb-2 text-xs uppercase tracking-[0.15em] text-muted-foreground">
          Individual finishes
        </p>
        <div className="grid grid-cols-4 gap-2">
          {[placings[0] ?? 0, placings[1] ?? 0, placings[2] ?? 0, spoonCount].map((count, index) => (
            <PlacingCard key={index} index={index} count={count} label={index === 3 ? "Spoons" : undefined} />
          ))}
        </div>
      </section>

      <section className="mt-3 rounded-2xl border border-border bg-card p-4">
        <p className="mb-2 text-xs uppercase tracking-[0.15em] text-muted-foreground">Team finishes</p>
        <div className="grid grid-cols-4 gap-2">
          {teamPlacings.map((count, index) => (
            <PlacingCard key={index} index={index} count={count} />
          ))}
        </div>
      </section>

      <section className="mt-3 rounded-2xl border border-border bg-card p-4">
        <p className="mb-2 text-xs uppercase tracking-[0.15em] text-muted-foreground">Season by season</p>
        {teamRuns.length > 0 ? (
          <>
            <div className="grid grid-cols-[2.75rem_1fr_3rem_2.5rem_3rem_2.5rem] gap-x-1.5 border-b border-border pb-1 text-[9px] uppercase leading-tight tracking-wide text-muted-foreground sm:grid-cols-[4rem_1fr_4rem_3rem_4rem_3rem] sm:text-[10px]">
              <span>Season</span>
              <span>Team</span>
              <span className="text-right">Team %</span>
              <span className="text-right">Team pos</span>
              <span className="text-right">Ind %</span>
              <span className="text-right">Ind pos</span>
            </div>
            <ul className="mt-1 space-y-1.5">
              {teamRuns.map((run) => (
                <li
                  key={`${run.season}-${run.team}`}
                  className="grid grid-cols-[2.75rem_1fr_3rem_2.5rem_3rem_2.5rem] items-center gap-x-1.5 text-sm sm:grid-cols-[4rem_1fr_4rem_3rem_4rem_3rem]"
                >
                  <Link
                    to="/season/$season"
                    params={{ season: run.slug }}
                    className="font-display text-base tracking-wide text-primary underline-offset-4 hover:underline sm:text-lg"
                  >
                    {run.season}
                  </Link>
                  <span className="min-w-0 truncate">{run.team}</span>
                  <span className="text-right text-xs text-muted-foreground">
                    {run.pct != null ? `${run.pct.toFixed(2)}%` : "—"}
                  </span>
                  <span
                    className={`text-right text-xs font-semibold ${
                      run.position === 1 ? "text-primary" : "text-foreground"
                    }`}
                  >
                    {ordinal(run.position)}
                  </span>
                  <span className="text-right text-xs text-muted-foreground">
                    {run.myPct != null ? `${run.myPct.toFixed(2)}%` : "—"}
                  </span>
                  <span
                    className={`text-right text-xs font-semibold ${
                      run.myPosition === 1 ? "text-primary" : "text-foreground"
                    }`}
                  >
                    {ordinal(run.myPosition)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Tap a season for that year's full ladder.</p>
          </>
        ) : (
          <p className="mt-2 text-xs text-muted-foreground">No team ladders recorded yet.</p>
        )}
      </section>


      {record ? (
        <>
          <section className="mt-4 overflow-hidden rounded-2xl border border-success/40 bg-gradient-to-br from-success/15 via-card to-card p-5">
            <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-muted-foreground">
              <Flame className="size-3.5 text-success" />
              Career biggest win
            </p>
            <p className="mt-1 font-display text-5xl leading-none text-success">{money(record.biggest.amount)}</p>
            <p className="mt-2 text-sm">
              {record.biggest.description}
              <span className="text-muted-foreground"> · {seasonLabel(record.biggest.season_year)}</span>
            </p>
          </section>

          <section className="mt-4 rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-2 font-display text-xl tracking-wide">
              <Target className="size-4 text-accent" />
              Top three sports
            </h3>
            <ul className="space-y-2">
              {record.topSports.map(([sport, stats], index) => (
                <li key={sport} className="flex items-center gap-3">
                  <span className="font-display text-2xl leading-none text-primary/70">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{sport}</span>
                  <span className="text-xs text-muted-foreground">{stats.wins} wins</span>
                  <span className="w-20 text-right text-sm text-success">{money(stats.collected)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-4 rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-3 flex items-center gap-2 font-display text-xl tracking-wide">
              <DollarSign className="size-4 text-success" />
              Betting record
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Figure label="Winning bets" value={String(record.count)} />
              <Figure label="Average win" value={money(record.average)} />
              <Figure label="Collected all time" value={money(record.total)} tone="text-success" />
            </div>
          </section>
        </>
      ) : null}

      <Section title="Trophy cabinet" icon={<Trophy className="size-4 text-primary" />}>
        {trophies.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing in the cabinet yet.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {trophies.map((trophy, index) => (
              <li
                key={index}
                className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-sm"
              >
                <TrophyIcon kind={trophy.icon} />
                <span className="font-display text-lg tracking-wide text-muted-foreground">{trophy.season}</span>
                <span className="min-w-0">{trophy.label}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Season by season" icon={<Star className="size-4 text-accent" />}>
        {seasons.length === 0 ? (
          <p className="text-sm text-muted-foreground">No season history recorded.</p>
        ) : (
          <Accordion type="multiple" className="w-full">
            {seasons.map((season) => {
              const year = yearForLabel(season.label);
              const bets = (winningBets.data ?? []).filter((bet) => bet.season_year === year);
              return (
                <AccordionItem key={season.label} value={season.label}>
                  <AccordionTrigger className="gap-3">
                    <span className="flex w-full items-center gap-3 pr-2 text-left">
                      <span className="font-display text-xl tracking-wide">{season.label}</span>
                      <span className="min-w-0 flex-1 truncate text-xs font-normal text-muted-foreground">
                        {teamBySeasonSlug.get(seasonSlug(season.label)) ?? season.team ?? "Team not recorded"}
                      </span>
                      <span className="text-sm text-success">{money(season.amount)}</span>
                      <span className="w-14 text-right text-xs font-normal text-muted-foreground">
                        {season.pct.toFixed(1)}%
                      </span>
                      <Badge
                        variant="outline"
                        className={`w-12 shrink-0 justify-center ${
                          season.position === 1 ? "border-primary/50 bg-primary/15 text-primary" : "border-border"
                        }`}
                      >
                        {ordinal(season.position)}
                      </Badge>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid grid-cols-3 gap-2 pb-3 text-center">
                      <Figure label="Wins" value={String(bets.length)} />
                      <Figure label="Collected" value={money(season.amount)} tone="text-success" />
                      <Figure
                        label="Finished"
                        value={`${ordinal(season.position)} of ${season.field}`}
                      />
                    </div>
                    {bets.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No winning bets logged for this season.</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {bets.map((bet) => (
                          <li key={bet.id} className="flex items-start justify-between gap-3 text-sm">
                            <span>
                              {bet.description}
                              {bet.bet_date ? (
                                <span className="text-muted-foreground">
                                  {" "}
                                  ·{" "}
                                  {new Date(bet.bet_date).toLocaleDateString("en-AU", {
                                    day: "numeric",
                                    month: "short",
                                  })}
                                </span>
                              ) : null}
                            </span>
                            <span className="shrink-0 text-success">{money(bet.amount)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
        <p className="mt-2 text-xs text-muted-foreground">Tap a season for the full rundown.</p>
      </Section>


      <Section title="Side bets" icon={<Dice5 className="size-4 text-accent" />}>
        {sideBetHonours.length === 0 ? (
          <p className="text-sm text-muted-foreground">No side bet placings recorded.</p>
        ) : (
          <ul className="space-y-1.5">
            {sideBetHonours.map((row) => (
              <li key={row.id} className="flex items-start justify-between gap-3 text-sm">
                <span>
                  <span className="font-display text-lg tracking-wide text-muted-foreground">
                    {row.side_bet_games?.season_label}
                  </span>{" "}
                  {row.side_bet_games?.title}
                  {row.selection ? <span className="text-muted-foreground"> · {row.selection}</span> : null}
                </span>
                <Badge variant="outline" className="shrink-0 border-primary/40 bg-primary/15 text-primary">
                  {row.placing_label}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          {(sideBets.data ?? []).length} side bet entries all time.
        </p>
      </Section>

      <Section title="Wins by sport" icon={<Target className="size-4 text-accent" />}>
        {record && record.allSports.length > 0 ? (
          <ul className="space-y-1.5">
            {record.allSports.map(([sport, stats], index) => (
              <li key={sport} className="flex items-center gap-3 text-sm">
                <span className="w-5 font-display text-lg leading-none text-muted-foreground">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{sport}</span>
                <span className="text-xs text-muted-foreground">
                  {stats.wins} {stats.wins === 1 ? "win" : "wins"}
                </span>
                <span className="w-20 text-right text-success">{money(stats.collected)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No winning bets logged yet.</p>
        )}
      </Section>
    </AppShell>
  );
}

/** Seasons up to 2022 ran October → September, so show them as split years. */
function seasonLabel(year: number) {
  if (year > 2022) return String(year);
  return `${String(year - 1).slice(2)}-${String(year).slice(2)}`;
}

/** '13-14' -> 2014, '2023' -> 2023. */
function yearForLabel(label: string) {
  const parts = label.split("-");
  if (parts.length === 2) return 2000 + Number(parts[1]);
  return Number(label);
}

/** Groups bet descriptions into one sport bucket, so "NBA multi" and "3 NBA" both count as NBA. */
const SPORT_PATTERNS: [RegExp, string][] = [
  [/\bnba\b|basketball|nbl\b/i, "NBA / Basketball"],
  [/\bafl\b|brownlow|footy|aussie rules/i, "AFL"],
  [/\bnrl\b|rugby|league\b.*(nrl)?/i, "NRL / Rugby"],
  [/\bnfl\b|super bowl|superbowl|american football/i, "NFL"],
  [/\bmlb\b|baseball/i, "MLB / Baseball"],
  [/\bnhl\b|ice hockey/i, "NHL"],
  [/horse|race\b|racing|gallop|melbourne cup|trots|greyhound|dogs\b/i, "Racing"],
  [/tennis|atp\b|wta\b|open\b.*(tennis)?|wimbledon/i, "Tennis"],
  [/golf|pga|masters\b/i, "Golf"],
  [/cricket|bbl\b|ipl\b|test\b|t20/i, "Cricket"],
  [/soccer|epl\b|premier league|a-league|champions league|uefa|fifa|world cup/i, "Soccer"],
  [/ufc|mma|boxing|fight/i, "Combat sports"],
  [
    /esport|e-sport|csgo|cs:?go|cs2\b|counter[- ]strike|dota|league of legends|\blol\b|\blpl\b|\blck\b|\blec\b|\blcs\b|valorant|overwatch|rocket league|starcraft|call of duty|\bcod\b|bilibili|\bblg\b|weibo gaming|\bjdg\b|\btes\b|\bt1\b|gen\.?\s?g|\bg2\b|fnatic|navi|faze|cloud9|\btsm\b|\bskt\b|worlds\b/i,
    "Esports",
  ],
  [/darts/i, "Darts"],
  [/politic|election|novelty|survivor|bachelor/i, "Novelty"],
];

function sportOf(description: string) {
  for (const [pattern, label] of SPORT_PATTERNS) {
    if (pattern.test(description)) return label;
  }
  const first = description.split(/[-–,]/)[0]!.trim();
  return first.length > 0 && first.length < 24 ? first : "Other";
}

function ordinal(position: number) {
  if (position <= 0) return "—";
  const suffix = position % 10 === 1 && position !== 11 ? "st" : position % 10 === 2 && position !== 12 ? "nd" : position % 10 === 3 && position !== 13 ? "rd" : "th";
  return `${position}${suffix}`;
}

const PLACING_LABELS = ["1sts", "2nds", "3rds", "4ths"] as const;
const PLACING_STYLES = [
  { card: "border-primary/50 bg-primary/10", medal: "text-primary" },
  { card: "border-slate-400/50 bg-slate-400/10", medal: "text-slate-300" },
  { card: "border-amber-700/50 bg-amber-700/10", medal: "text-amber-600" },
  { card: "border-border bg-card", medal: "text-muted-foreground" },
] as const;

function PlacingCard({ index, count, label }: { index: number; count: number; label?: string | undefined }) {
  const tone = PLACING_STYLES[index] ?? PLACING_STYLES[3];
  return (
    <div className={`rounded-2xl border p-3 text-center ${tone.card}`}>
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {label ?? PLACING_LABELS[index]}
      </p>
      <Medal className={`mx-auto mt-1 size-5 ${tone.medal}`} />
      <p className="mt-1 font-display text-3xl leading-none">{count}</p>
    </div>
  );
}

function BigFigure({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">{label}</p>
      <p className={`font-display text-3xl leading-none ${tone ?? ""}`}>{value}</p>
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-lg border border-border bg-background/60 p-2">
      <p className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className={`font-semibold ${tone ?? ""}`}>{value}</p>
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mt-4 rounded-2xl border border-border bg-card p-5">
      <h3 className="mb-3 flex items-center gap-2 font-display text-xl tracking-wide">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );
}

function TrophyIcon({ kind }: { kind: "cup" | "shame" | "money" | "star" | "shirt" | "flame" }) {
  switch (kind) {
    case "shame":
      return <TriangleAlert className="size-3.5 shrink-0 text-destructive" />;
    case "money":
      return <DollarSign className="size-3.5 shrink-0 text-success" />;
    case "star":
      return <Star className="size-3.5 shrink-0 text-primary" />;
    case "shirt":
      return <Shirt className="size-3.5 shrink-0 text-accent" />;
    case "flame":
      return <Flame className="size-3.5 shrink-0 text-destructive" />;
    default:
      return <Trophy className="size-3.5 shrink-0 text-primary" />;
  }
}
