import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { DollarSign, Flame, Shirt, Star, TriangleAlert, Trophy } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { BackButton } from "@/components/BackButton";
import { Badge } from "@/components/ui/badge";
import { honourMembers, useSeasonHonours, useSeasonLadders } from "@/hooks/useHistoryData";
import { useOverallWinnings, useRoster } from "@/hooks/useSeasonData";
import { money } from "@/lib/club";
import { seasonSlug, seasonTitle } from "@/lib/seasons";

export const Route = createFileRoute("/_authenticated/season/$season")({
  head: () => ({
    meta: [
      { title: "Season ladder — Maryboys Punters Club" },
      {
        name: "description",
        content: "The full Maryboys ladder for a season: every team, every punter and their return.",
      },
      { property: "og:title", content: "Season ladder — Maryboys Punters Club" },
      { property: "og:description", content: "Every team and punter's return for the season." },
    ],
  }),
  component: SeasonPage,
});

function SeasonPage() {
  const { season: slug } = Route.useParams();
  const title = seasonTitle(slug);

  const ladders = useSeasonLadders();
  const honours = useSeasonHonours();
  const winnings = useOverallWinnings();
  const roster = useRoster();

  const teams = useMemo(
    () =>
      (ladders.data ?? [])
        .filter((team) => seasonSlug(team.season_label) === slug)
        .sort((a, b) => a.position - b.position),
    [ladders.data, slug],
  );

  const honour = useMemo(
    () => (honours.data ?? []).find((row) => seasonSlug(row.season_label) === slug),
    [honours.data, slug],
  );

  /** Every punter in this season's ladder, ranked by their own return. */
  const individuals = useMemo(() => {
    const rows = teams.flatMap((team) =>
      (team.season_ladder_members ?? []).map((member) => ({
        name: member.member_name,
        pct: member.member_pct == null ? null : Number(member.member_pct),
        team: team.team_name,
        teamPosition: team.position,
      })),
    );
    return rows
      .sort((a, b) => (b.pct ?? -1) - (a.pct ?? -1))
      .map((row, index) => ({ ...row, position: row.pct == null ? 0 : index + 1 }));
  }, [teams]);

  const rankFor = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of individuals) map.set(row.name, row.position);
    return map;
  }, [individuals]);

  /** Money collected that season, keyed by punter name. */
  const collected = useMemo(() => {
    const keyToName = new Map(
      (roster.data ?? []).map((row) => [row.member_key, row.display_name] as const),
    );
    const map = new Map<string, number>();
    for (const row of winnings.data ?? []) {
      if (seasonSlug(row.season_label) !== slug || row.amount == null) continue;
      const name = keyToName.get(row.member_key);
      if (name) map.set(name, Number(row.amount));
    }
    return map;
  }, [winnings.data, roster.data, slug]);

  const keyForName = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of roster.data ?? []) map.set(row.display_name, row.member_key);
    return map;
  }, [roster.data]);

  const facts = useMemo(() => {
    if (!honour) return [];
    const list: { label: string; value: string; icon: "cup" | "star" | "money" | "shame" | "flame" | "shirt" }[] = [];
    if (honour.winning_team) {
      list.push({
        label: "Champions",
        value: `${honour.winning_team}${honour.winning_pct != null ? ` · ${Number(honour.winning_pct).toFixed(2)}%` : ""}`,
        icon: "cup",
      });
    }
    if (honour.best_individual_member) {
      list.push({
        label: "Best individual",
        value: `${honour.best_individual_member}${honour.best_individual_pct != null ? ` · ${Number(honour.best_individual_pct).toFixed(2)}%` : ""}`,
        icon: "star",
      });
    }
    if (honour.biggest_win_member) {
      list.push({
        label: "Biggest win",
        value: `${honour.biggest_win_member} · ${money(honour.biggest_win_amount)}`,
        icon: "money",
      });
    }
    if (honour.hall_of_shame_member) {
      list.push({
        label: "Hall of shame",
        value: `${honour.hall_of_shame_member}${honour.hall_of_shame_pct != null ? ` · ${Number(honour.hall_of_shame_pct).toFixed(2)}%` : ""}`,
        icon: "shame",
      });
    }
    if (honour.most_awards_member) {
      list.push({
        label: "Most awards",
        value: `${honour.most_awards_member}${honour.most_awards_count != null ? ` (${honour.most_awards_count})` : ""}`,
        icon: "star",
      });
    }
    if (honour.most_penalties_member) {
      list.push({
        label: "Most penalties",
        value: `${honour.most_penalties_member}${honour.most_penalties_count != null ? ` (${honour.most_penalties_count})` : ""}`,
        icon: "flame",
      });
    }
    if (honour.shirt_trophy_member) {
      list.push({
        label: "Shirt trophy",
        value: `${honour.shirt_trophy_member}${honour.shirt_trophy_count != null ? ` (${honour.shirt_trophy_count})` : ""}`,
        icon: "shirt",
      });
    }
    if (honour.total_club_pct != null) {
      list.push({
        label: "Club return",
        value: `${Number(honour.total_club_pct).toFixed(2)}%`,
        icon: "money",
      });
    }
    return list;
  }, [honour]);

  return (
    <AppShell title={`${title} season`}>
      <BackButton />
      <header className="rounded-2xl border border-border bg-gradient-to-br from-card via-card to-primary/10 p-5">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Season ladder</p>
        <h2 className="font-display text-5xl leading-none tracking-wide text-primary">{title}</h2>
        {honour?.winning_team ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Won by <span className="text-foreground">{honour.winning_team}</span>
          </p>
        ) : null}
      </header>

      {facts.length > 0 ? (
        <section className="mt-4 rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-3 font-display text-xl tracking-wide">Season facts</h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {facts.map((fact) => (
              <li
                key={fact.label}
                className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-sm"
              >
                <FactIcon kind={fact.icon} />
                <span className="text-xs uppercase tracking-wide text-muted-foreground">{fact.label}</span>
                <span className="ml-auto min-w-0 truncate text-right">{fact.value}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="mt-4 rounded-2xl border border-border bg-card p-5">
        <h3 className="mb-3 font-display text-xl tracking-wide">Teams</h3>
        {teams.length === 0 ? (
          <p className="text-sm text-muted-foreground">No ladder recorded for this season.</p>
        ) : (
          <ul className="space-y-3">
            {teams.map((team) => (
              <li key={team.id} className="rounded-xl border border-border bg-background/60 p-3">
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-2xl leading-none text-primary/80">
                    {ordinal(team.position)}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">{team.team_name}</span>
                  {team.team_pct != null ? (
                    <span className="text-sm text-muted-foreground">
                      {Number(team.team_pct).toFixed(2)}%
                    </span>
                  ) : null}
                </div>
                <ul className="mt-2 space-y-1">
                  {(team.season_ladder_members ?? [])
                    .slice()
                    .sort((a, b) => a.sort_order - b.sort_order)
                    .map((member) => {
                      const key = keyForName.get(member.member_name);
                      const rank = rankFor.get(member.member_name) ?? 0;
                      const won = collected.get(member.member_name);
                      return (
                        <li
                          key={member.member_name}
                          className="flex items-center gap-2 text-sm"
                        >
                          {key ? (
                            <Link
                              to="/punter/$member"
                              params={{ member: key }}
                              className="min-w-0 flex-1 truncate underline-offset-4 hover:underline"
                            >
                              {member.member_name}
                            </Link>
                          ) : (
                            <span className="min-w-0 flex-1 truncate">{member.member_name}</span>
                          )}
                          {won != null ? (
                            <span className="text-xs text-success">{money(won)}</span>
                          ) : null}
                          {member.member_pct != null ? (
                            <span className="w-16 text-right text-xs text-muted-foreground">
                              {Number(member.member_pct).toFixed(2)}%
                            </span>
                          ) : null}
                          <Badge variant="outline" className="w-11 shrink-0 justify-center">
                            {ordinal(rank)}
                          </Badge>
                        </li>
                      );
                    })}
                </ul>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Placings beside each punter are their individual ranking for the season.
        </p>
      </section>
    </AppShell>
  );
}

function ordinal(position: number) {
  if (position <= 0) return "—";
  const suffix =
    position % 10 === 1 && position !== 11
      ? "st"
      : position % 10 === 2 && position !== 12
        ? "nd"
        : position % 10 === 3 && position !== 13
          ? "rd"
          : "th";
  return `${position}${suffix}`;
}

function FactIcon({ kind }: { kind: "cup" | "star" | "money" | "shame" | "flame" | "shirt" }) {
  switch (kind) {
    case "star":
      return <Star className="size-3.5 shrink-0 text-primary" />;
    case "money":
      return <DollarSign className="size-3.5 shrink-0 text-success" />;
    case "shame":
      return <TriangleAlert className="size-3.5 shrink-0 text-destructive" />;
    case "flame":
      return <Flame className="size-3.5 shrink-0 text-destructive" />;
    case "shirt":
      return <Shirt className="size-3.5 shrink-0 text-accent" />;
    default:
      return <Trophy className="size-3.5 shrink-0 text-primary" />;
  }
}
