import { Link } from "@tanstack/react-router";
import { Crown, DollarSign, Flame, Shirt, Star, TriangleAlert, Trophy } from "lucide-react";

import { useSeasonHonours, honourMembers, useSeasonLadders } from "@/hooks/useHistoryData";
import { useRoster } from "@/hooks/useSeasonData";
import { money } from "@/lib/club";
import { Badge } from "@/components/ui/badge";

/** The club's season-by-season honour board, shared by the History tab and the Champions page. */
export function HonourRoll({ showIntro = true }: { showIntro?: boolean }) {
  const honours = useSeasonHonours();
  const ladders = useSeasonLadders();
  const roster = useRoster();

  const laddersBySeason = new Map<string, NonNullable<typeof ladders.data>>();
  for (const team of ladders.data ?? []) {
    const list = laddersBySeason.get(team.season_label) ?? [];
    list.push(team);
    laddersBySeason.set(team.season_label, list);
  }

  const keyOf = new Map((roster.data ?? []).map((member) => [member.display_name, member.member_key] as const));

  function PunterName({ name, pct }: { name: string; pct?: number | null }) {
    const key = keyOf.get(name);
    const label = pct != null ? `${name} ${Number(pct).toFixed(2)}%` : name;
    if (!key) return <span>{label}</span>;
    return (
      <Link to="/punter/$member" params={{ member: key }} className="underline-offset-2 hover:underline">
        {label}
      </Link>
    );
  }

  return (
    <>
      {showIntro ? (
        <div className="relative mb-5 overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/25 via-card to-card p-5">
          <Trophy className="absolute -right-4 -top-4 size-28 text-primary/15" />
          <p className="font-display text-3xl leading-none tracking-wide text-primary">Honour roll</p>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Every season since 2013/14 — winners, wooden spoons and the trophies that came with them. Tap a name
            for that punter's full record.
          </p>
        </div>
      ) : null}

      {honours.isLoading ? <p className="text-sm text-muted-foreground">Loading the honour roll…</p> : null}

      <div className="space-y-5">
        {(honours.data ?? []).map((season) => {
          const winners = honourMembers(season.winners);
          const losers = honourMembers(season.losers);
          return (
            <article
              key={season.id}
              className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/20"
            >
              <header className="relative overflow-hidden border-b border-primary/25 bg-gradient-to-r from-primary/25 via-primary/10 to-transparent px-4 py-4">
                <Crown className="absolute -right-2 -top-3 size-20 text-primary/15" />
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/80">
                  {season.season_label} champions
                </p>
                <h2 className="mt-1 flex flex-wrap items-center gap-2 font-display text-3xl leading-none tracking-wide">
                  {season.winning_team ?? "Season"}
                  {season.winning_pct != null ? (
                    <Badge variant="outline" className="border-primary/40 bg-primary/20 text-primary">
                      {Number(season.winning_pct).toFixed(2)}%
                    </Badge>
                  ) : null}
                </h2>
                {winners.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {winners.map((winner, index) => (
                      <span
                        key={`${winner.member}-${index}`}
                        className="rounded-full border border-primary/30 bg-background/70 px-2.5 py-1 text-xs font-medium"
                      >
                        <PunterName name={winner.member} pct={winner.pct} />
                      </span>
                    ))}
                  </div>
                ) : null}
              </header>

              <div className="p-4">
                {season.losing_team ? (
                  <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-destructive/80">
                      Wooden spoon · {season.losing_team}
                      {season.losing_pct != null ? ` · ${Number(season.losing_pct).toFixed(2)}%` : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {losers.map((loser, index) => (
                        <span
                          key={`${loser.member}-${index}`}
                          className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-xs"
                        >
                          <PunterName name={loser.member} pct={loser.pct} />
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                {(laddersBySeason.get(season.season_label) ?? []).length > 1 && !isModernSeason(season.season_label) ? (
                  <div className="mt-3 overflow-hidden rounded-xl border border-border">
                    <p className="border-b border-border bg-background/60 px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                      {season.season_label} ladder
                    </p>
                    <ul className="divide-y divide-border/60">
                      {(laddersBySeason.get(season.season_label) ?? []).map((team) => (
                        <li key={team.id} className="px-3 py-2.5">
                          <div className="flex items-baseline justify-between gap-3">
                            <p className="font-medium">
                              <span className="mr-2 text-xs text-muted-foreground">{team.position}.</span>
                              {team.team_name}
                            </p>
                            {team.team_pct != null ? (
                              <span className="text-sm font-semibold text-primary">
                                {Number(team.team_pct).toFixed(2)}%
                              </span>
                            ) : null}
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {[...team.season_ladder_members]
                              .sort((a, b) => a.sort_order - b.sort_order)
                              .map((entry, index) => (
                                <span
                                  key={`${entry.member_name}-${index}`}
                                  className="rounded-full border border-border bg-background/60 px-2.5 py-1 text-xs"
                                >
                                  <PunterName name={entry.member_name} pct={entry.member_pct} />
                                </span>
                              ))}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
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
                  <p className="mt-3 rounded-xl border border-accent/30 bg-accent/10 p-3 text-xs italic text-accent">
                    “{season.shirt_note}”
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}

function isModernSeason(label: string): boolean {
  const yearMatch = label.match(/^(\d{4})/);
  return yearMatch ? Number(yearMatch[1]) >= 2023 : false;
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
    <div className="rounded-xl border border-border bg-background/50 p-2.5">
      <dt className="flex items-center gap-1 text-[10px] uppercase tracking-[0.15em] text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="mt-1 text-sm font-medium">{children}</dd>
    </div>
  );
}
