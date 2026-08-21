import { createFileRoute, Link } from "@tanstack/react-router";
import { Crown, DollarSign, Flame, Shirt, Star, TriangleAlert } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { useSeasonHonours, honourMembers } from "@/hooks/useHistoryData";
import { useRoster } from "@/hooks/useSeasonData";
import { money, teamStyle } from "@/lib/club";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/champions")({
  head: () => ({
    meta: [
      { title: "Champions — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "The Maryboys honour roll: every season's winning team, hall of shame, biggest win, best individual, penalties and shirt trophy since 2013/14.",
      },
      { property: "og:title", content: "Champions — Maryboys Punters Club" },
      { property: "og:description", content: "Every winning team and every trophy since 2013/14." },
    ],
  }),
  component: Champions,
});

function Champions() {
  const honours = useSeasonHonours();
  const roster = useRoster();

  const teamOf = new Map((roster.data ?? []).map((member) => [member.display_name, member.team] as const));
  const keyOf = new Map((roster.data ?? []).map((member) => [member.display_name, member.member_key] as const));

  function PunterName({ name, pct }: { name: string; pct?: number | null }) {
    const key = keyOf.get(name);
    const label = pct != null ? `${name} ${Number(pct).toFixed(2)}%` : name;
    if (!key) return <span>{label}</span>;
    return (
      <Link
        to="/punter/$member"
        params={{ member: key }}
        className={`underline-offset-2 hover:underline ${teamStyle(teamOf.get(name)).text}`}
      >
        {label}
      </Link>
    );
  }

  return (
    <AppShell title="Champions · honour roll">
      <p className="mb-4 text-sm text-muted-foreground">
        Every season since 2013/14 — winners, wooden spoons and the trophies that came with them. Tap a name for that
        punter's full record.
      </p>

      {honours.isLoading ? <p className="text-sm text-muted-foreground">Loading the honour roll…</p> : null}

      <div className="space-y-3">
        {(honours.data ?? []).map((season) => {
          const winners = honourMembers(season.winners);
          const losers = honourMembers(season.losers);
          return (
            <article key={season.id} className="rounded-xl border border-border bg-card p-4">
              <header className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-2xl tracking-wide text-primary">{season.season_label}</p>
                  <h2 className="text-base font-semibold">{season.winning_team ?? "Season"}</h2>
                </div>
                {season.winning_pct != null ? (
                  <Badge variant="outline" className="border-primary/40 bg-primary/15 text-primary">
                    <Crown className="mr-1 size-3" />
                    {Number(season.winning_pct).toFixed(2)}%
                  </Badge>
                ) : null}
              </header>

              {winners.length ? (
                <p className="mt-2 flex flex-wrap gap-x-2 gap-y-1 text-sm">
                  {winners.map((winner, index) => (
                    <span key={`${winner.member}-${index}`}>
                      <PunterName name={winner.member} pct={winner.pct} />
                      {index < winners.length - 1 ? " ·" : ""}
                    </span>
                  ))}
                </p>
              ) : null}

              {season.losing_team ? (
                <div className="mt-3 rounded-lg border border-border bg-background/60 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Losing team · {season.losing_team}
                    {season.losing_pct != null ? ` · ${Number(season.losing_pct).toFixed(2)}%` : ""}
                  </p>
                  <p className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-sm">
                    {losers.map((loser, index) => (
                      <span key={`${loser.member}-${index}`}>
                        <PunterName name={loser.member} pct={loser.pct} />
                        {index < losers.length - 1 ? " ·" : ""}
                      </span>
                    ))}
                  </p>
                </div>
              ) : null}

              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                {season.hall_of_shame_member ? (
                  <Stat icon={<TriangleAlert className="size-3.5 text-destructive" />} label="Hall of shame">
                    <PunterName name={season.hall_of_shame_member} pct={season.hall_of_shame_pct} />
                  </Stat>
                ) : null}
                {season.biggest_win_member ? (
                  <Stat icon={<DollarSign className="size-3.5 text-success" />} label="Biggest win">
                    <PunterName name={season.biggest_win_member} />{" "}
                    <span className="text-success">{money(season.biggest_win_amount)}</span>
                  </Stat>
                ) : null}
                {season.best_individual_member ? (
                  <Stat icon={<Star className="size-3.5 text-primary" />} label="Best individual">
                    <PunterName name={season.best_individual_member} pct={season.best_individual_pct} />
                  </Stat>
                ) : null}
                {season.most_awards_member ? (
                  <Stat icon={<Crown className="size-3.5 text-primary" />} label="Most awards">
                    {season.most_awards_member}
                    {season.most_awards_count != null ? ` · ${season.most_awards_count}` : ""}
                  </Stat>
                ) : null}
                {season.most_penalties_member ? (
                  <Stat icon={<Flame className="size-3.5 text-destructive" />} label="Most penalties">
                    {season.most_penalties_member}
                    {season.most_penalties_count != null ? ` · ${season.most_penalties_count}` : ""}
                  </Stat>
                ) : null}
                {season.total_penalties != null ? (
                  <Stat icon={<Flame className="size-3.5 text-muted-foreground" />} label="Total penalties">
                    {season.total_penalties}
                  </Stat>
                ) : null}
                {season.total_club_pct != null ? (
                  <Stat icon={<Star className="size-3.5 text-muted-foreground" />} label="Club total">
                    {Number(season.total_club_pct).toFixed(2)}%
                  </Stat>
                ) : null}
                {season.shirt_trophy_member ? (
                  <Stat icon={<Shirt className="size-3.5 text-accent" />} label="Shirt trophy">
                    <PunterName name={season.shirt_trophy_member} />
                    {season.shirt_trophy_count != null ? ` · ${season.shirt_trophy_count}` : ""}
                  </Stat>
                ) : null}
              </dl>

              {season.shirt_note ? (
                <p className="mt-3 rounded-lg border border-accent/30 bg-accent/10 p-2 text-xs italic text-accent">
                  “{season.shirt_note}”
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </AppShell>
  );
}

function Stat({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-[11px] uppercase tracking-wide text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
