import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Crown, DollarSign, Dice5, Flame, Shirt, Star, TriangleAlert, Trophy } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useRoster, useSeasonTotals, CURRENT_SEASON } from "@/hooks/useSeasonData";
import {
  honourMembers,
  useMemberSideBets,
  useMemberWinningBets,
  useSeasonHonours,
} from "@/hooks/useHistoryData";
import { money, teamStyle } from "@/lib/club";
import { Badge } from "@/components/ui/badge";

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

  const winnings = useQuery({
    queryKey: ["member-overall-winnings", memberKey],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("overall_winnings")
        .select("*")
        .eq("member_key", memberKey)
        .order("season_order", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const overall = useQuery({
    queryKey: ["member-overall-totals", memberKey],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("overall_totals")
        .select("*")
        .eq("member_key", memberKey)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const current = (seasonTotals.data ?? []).find((row) => row.member_key === memberKey);

  const trophies = useMemo(() => {
    if (!name) return [];
    const list: { season: string; label: string; icon: "cup" | "shame" | "money" | "star" | "shirt" | "flame" }[] = [];
    for (const season of honours.data ?? []) {
      if (honourMembers(season.winners).some((entry) => entry.member === name)) {
        list.push({ season: season.season_label, label: `Champion — ${season.winning_team ?? "winning team"}`, icon: "cup" });
      }
      if (season.best_individual_member === name) {
        list.push({
          season: season.season_label,
          label: `Best individual${season.best_individual_pct != null ? ` (${Number(season.best_individual_pct).toFixed(0)}%)` : ""}`,
          icon: "star",
        });
      }
      if (season.biggest_win_member === name) {
        list.push({ season: season.season_label, label: `Biggest win ${money(season.biggest_win_amount)}`, icon: "money" });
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
    const sports = new Map<string, number>();
    for (const bet of bets) {
      const label = bet.description.split(/[-–]/)[0]!.trim();
      const key = label.length > 0 && label.length < 22 ? label : "Other";
      sports.set(key, (sports.get(key) ?? 0) + 1);
    }
    const favourite = [...sports.entries()].sort((a, b) => b[1] - a[1])[0];
    return {
      count: bets.length,
      total,
      average: total / bets.length,
      biggest,
      favourite,
    };
  }, [winningBets.data]);

  const betsBySeason = useMemo(() => {
    type WinRow = NonNullable<typeof winningBets.data>[number];
    const groups = new Map<number, WinRow[]>();
    for (const bet of winningBets.data ?? []) {
      const list = groups.get(bet.season_year) ?? [];
      list.push(bet);
      groups.set(bet.season_year, list);
    }
    return [...groups.entries()].sort((a, b) => b[0] - a[0]);
  }, [winningBets.data]);

  const sideBetHonours = useMemo(
    () =>
      (sideBets.data ?? [])
        .filter((row) => row.placing_label)
        .sort((a, b) => (b.side_bet_games?.season_order ?? 0) - (a.side_bet_games?.season_order ?? 0)),
    [sideBets.data],
  );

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

  const currentPct = current && Number(current.total_staked) > 0
    ? (Number(current.total_won) / Number(current.total_staked)) * 100
    : 0;

  return (
    <AppShell title="Punter profile">
      <header className={`rounded-xl border border-l-4 border-border bg-card p-4 ${style.edge}`}>
        <h2 className={`font-display text-4xl tracking-wide ${style.text}`}>{member.display_name}</h2>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
          <span className={`size-2 rounded-full ${style.dot}`} />
          {member.team}
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Figure label={`${CURRENT_SEASON} bet`} value={money(current?.total_staked ?? 0)} />
          <Figure label={`${CURRENT_SEASON} won`} value={money(current?.total_won ?? 0)} />
          <Figure
            label={`${CURRENT_SEASON} return`}
            value={`${currentPct.toFixed(2)}%`}
            tone={currentPct >= 100 ? "text-success" : currentPct >= 60 ? "" : "text-destructive"}
          />
        </div>
        {overall.data ? (
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <Figure label="All-time bet" value={money(overall.data.total_bet)} />
            <Figure label="All-time won" value={money(overall.data.total_won)} />
            <Figure
              label="All-time return"
              value={`${
                Number(overall.data.total_bet) > 0
                  ? ((Number(overall.data.total_won) / Number(overall.data.total_bet)) * 100).toFixed(2)
                  : "0.00"
              }%`}
            />
          </div>
        ) : null}
        {current && current.monthly_champ_wins > 0 ? (
          <Badge variant="outline" className="mt-3 border-primary/40 bg-primary/15 text-primary">
            <Crown className="mr-1 size-3" />
            {current.monthly_champ_wins} monthly champ win{current.monthly_champ_wins === 1 ? "" : "s"} this season
          </Badge>
        ) : null}
      </header>

      <Section title="Trophy cabinet" icon={<Trophy className="size-4 text-primary" />}>
        {trophies.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing in the cabinet yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {trophies.map((trophy, index) => (
              <li key={index} className="flex items-center gap-2 text-sm">
                <TrophyIcon kind={trophy.icon} />
                <span className="font-display text-lg tracking-wide text-muted-foreground">{trophy.season}</span>
                <span>{trophy.label}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Season by season" icon={<Star className="size-4 text-accent" />}>
        {(winnings.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No season history recorded.</p>
        ) : (
          <ul className="divide-y divide-border">
            {(winnings.data ?? []).map((row) => (
              <li key={row.id} className="flex items-center justify-between py-1.5 text-sm">
                <span className="font-display text-lg tracking-wide">{row.season_label}</span>
                <span className={Number(row.amount ?? 0) > 0 ? "text-success" : "text-muted-foreground"}>
                  {row.amount == null ? "—" : money(row.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {record ? (
        <Section title="Betting record" icon={<Flame className="size-4 text-accent" />}>
          <div className="grid grid-cols-2 gap-2 text-center">
            <Figure label="Winning bets" value={String(record.count)} />
            <Figure label="Collected all time" value={money(record.total)} tone="text-success" />
            <Figure label="Average win" value={money(record.average)} />
            <Figure label="Biggest win" value={money(record.biggest.amount)} tone="text-success" />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Biggest: {record.biggest.description} ({seasonLabel(record.biggest.season_year)})
            {record.favourite ? ` · Go-to market: ${record.favourite[0]} (${record.favourite[1]} wins)` : ""}
          </p>
        </Section>
      ) : null}

      <Section title="Winning bets" icon={<DollarSign className="size-4 text-success" />}>
        {betsBySeason.length === 0 ? (
          <p className="text-sm text-muted-foreground">No winning bets logged yet.</p>
        ) : (
          <div className="space-y-3">
            {betsBySeason.map(([season, bets]) => (
              <div key={season}>
                <div className="mb-1 flex items-baseline justify-between border-b border-border pb-1">
                  <h4 className="font-display text-lg tracking-wide">{seasonLabel(season)}</h4>
                  <span className="text-xs text-muted-foreground">
                    {bets.length} wins ·{" "}
                    {money(bets.reduce((sum, bet) => sum + Number(bet.amount), 0))}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {bets.map((bet) => (
                    <li key={bet.id} className="flex items-start justify-between gap-3 text-sm">
                      <span>
                        {bet.description}
                        {bet.bet_date ? (
                          <span className="text-muted-foreground">
                            {" "}
                            · {new Date(bet.bet_date).toLocaleDateString("en-AU", { day: "numeric", month: "short" })}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-success">{money(bet.amount)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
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
    </AppShell>
  );
}

/** Seasons up to 2022 ran October → September, so show them as split years. */
function seasonLabel(year: number) {
  if (year > 2022) return String(year);
  return `${String(year - 1).slice(2)}-${String(year).slice(2)}`;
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
    <section className="mt-4 rounded-xl border border-border bg-card p-4">
      <h3 className="mb-2 flex items-center gap-2 font-display text-xl tracking-wide">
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
