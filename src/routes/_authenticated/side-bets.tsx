import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { useSideBetGames, useSideBetResults } from "@/hooks/useHistoryData";
import { useRoster } from "@/hooks/useSeasonData";
import { teamStyle } from "@/lib/club";
import { Badge } from "@/components/ui/badge";

const CATEGORY_LABEL: Record<string, string> = {
  baby: "Baby betting game",
  tipping: "Tipping comp",
  sweep: "Sweep",
  brownlow: "Brownlow",
  other: "Side bet",
};

export const Route = createFileRoute("/_authenticated/side-bets")({
  head: () => ({
    meta: [
      { title: "Side bets — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Every Maryboys side bet: footy and EPL tipping, World Cups, Big Bash and Melbourne Cup sweeps, Brownlow handicaps and the baby betting games.",
      },
      { property: "og:title", content: "Side bets — Maryboys Punters Club" },
      { property: "og:description", content: "Tipping comps, sweeps and the baby betting games." },
    ],
  }),
  component: SideBets,
});

function SideBets() {
  const games = useSideBetGames();
  const [openId, setOpenId] = useState<string | null>(null);

  const seasons = useMemo(() => {
    const map = new Map<string, typeof games.data>();
    for (const game of games.data ?? []) {
      const list = map.get(game.season_label) ?? [];
      list.push(game);
      map.set(game.season_label, list);
    }
    return [...map.entries()];
  }, [games.data]);

  return (
    <AppShell title="Side bets">
      <p className="mb-4 text-sm text-muted-foreground">
        Tipping comps, sweeps, Brownlow handicaps and the baby betting games. Tap one to see who was in it and how they
        went.
      </p>

      {games.isLoading ? <p className="text-sm text-muted-foreground">Loading side bets…</p> : null}

      <div className="space-y-5">
        {seasons.map(([season, list]) => (
          <section key={season}>
            <h2 className="mb-2 font-display text-2xl tracking-wide text-primary">{season}</h2>
            <div className="space-y-2">
              {(list ?? []).map((game) => {
                const open = openId === game.id;
                return (
                  <div key={game.id} className="overflow-hidden rounded-xl border border-border bg-card">
                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : game.id)}
                      className="flex w-full items-center justify-between gap-3 p-3 text-left"
                      aria-expanded={open}
                    >
                      <span className="min-w-0">
                        <span className="block font-semibold">{game.title}</span>
                        <span className="block text-xs text-muted-foreground">
                          {CATEGORY_LABEL[game.category] ?? "Side bet"}
                          {game.detail ? ` · ${game.detail}` : ""}
                        </span>
                      </span>
                      <ChevronDown className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
                    </button>
                    {open ? <GameResults gameId={game.id} notes={game.notes} /> : null}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </AppShell>
  );
}

function GameResults({ gameId, notes }: { gameId: string; notes: string | null }) {
  const results = useSideBetResults(gameId);
  const roster = useRoster();
  const byName = new Map((roster.data ?? []).map((member) => [member.display_name, member] as const));

  return (
    <div className="border-t border-border px-3 pb-3">
      {notes ? <p className="py-2 text-xs italic text-accent">{notes}</p> : null}
      {results.isLoading ? <p className="py-2 text-sm text-muted-foreground">Loading…</p> : null}
      <ul className="divide-y divide-border">
        {(results.data ?? []).map((row) => {
          const member = byName.get(row.member_name);
          return (
            <li key={row.id} className="flex items-center justify-between gap-3 py-1.5 text-sm">
              <span className="min-w-0">
                {member ? (
                  <Link
                    to="/punter/$member"
                    params={{ member: member.member_key }}
                    className={`font-medium underline-offset-2 hover:underline ${teamStyle(member.team).text}`}
                  >
                    {row.member_name}
                  </Link>
                ) : (
                  <span className="font-medium">{row.member_name}</span>
                )}
                {row.selection ? <span className="text-muted-foreground"> · {row.selection}</span> : null}
              </span>
              <span className="flex shrink-0 items-center gap-2">
                {row.score != null ? <span className="tabular-nums">{Number(row.score)}</span> : null}
                {row.placing_label ? (
                  <Badge variant="outline" className="border-primary/40 bg-primary/15 text-primary">
                    {row.placing_label}
                  </Badge>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
