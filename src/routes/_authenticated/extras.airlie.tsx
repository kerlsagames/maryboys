import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ChevronDown, Palmtree, Trophy, Vote } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { TAFFY_DAYS, taffyDayTally, taffyStandings } from "@/lib/taffyAwards";

export const Route = createFileRoute("/_authenticated/extras/airlie")({
  head: () => ({
    meta: [
      { title: "2026 Airlie Beach — Taffy award votes | Maryboys" },
      {
        name: "description",
        content:
          "Every Taffy award vote from the 2026 Maryboys Airlie Beach trip, day by day, with the running leaderboard.",
      },
      { property: "og:title", content: "2026 Airlie Beach — Taffy award votes" },
      {
        property: "og:description",
        content: "Day-by-day Taffy award votes and the running leaderboard.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AirlieBeachPage,
});

const MEDAL = ["🥇", "🥈", "🥉"];
const POINT_TONE: Record<number, string> = {
  3: "bg-primary/20 text-primary border-primary/40",
  2: "bg-accent/20 text-accent border-accent/40",
  1: "bg-muted text-muted-foreground border-border",
};

function AirlieBeachPage() {
  const [openDay, setOpenDay] = useState<number | null>(1);
  const overall = taffyStandings(99);
  const maxPoints = overall[0]?.points ?? 1;

  return (
    <AppShell title="Airlie Beach">
      <div className="space-y-5">
        <Link
          to="/extras"
          className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Extras
        </Link>

        <header className="relative overflow-hidden rounded-2xl border border-accent/40 bg-gradient-to-br from-accent/25 via-primary/10 to-accent/10 p-5">
          <Palmtree className="pointer-events-none absolute -right-3 -top-3 size-24 text-accent/20" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            2026 Airlie Beach
          </p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-3xl tracking-wide">
            <Trophy className="size-7 text-primary" />
            Taffy award votes
          </h1>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Nine nights of 3-2-1s. Tap a day to see every card and where the count stood after it.
          </p>
        </header>

        {/* Overall leaderboard */}
        <section className="rounded-2xl border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 font-display text-xl tracking-wide">
            <Vote className="size-5 text-primary" /> Overall standings
          </h2>
          <ul className="mt-3 space-y-1.5">
            {overall.map((row, i) => (
              <li
                key={row.name}
                className="relative overflow-hidden rounded-xl border border-border/70 bg-background/60 px-3 py-2"
              >
                <span
                  className="absolute inset-y-0 left-0 bg-primary/10"
                  style={{ width: `${(row.points / maxPoints) * 100}%` }}
                />
                <div className="relative flex items-center gap-3">
                  <span className="w-7 text-sm font-bold text-muted-foreground">
                    {MEDAL[i] ?? i + 1}
                  </span>
                  <span className="flex-1 truncate text-sm font-semibold">{row.name}</span>
                  <span className="text-[11px] text-muted-foreground">{row.votes} votes</span>
                  <Badge variant="outline" className="border-primary/40 bg-primary/15 text-primary">
                    {row.points} pts
                  </Badge>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Day buttons */}
        <section className="space-y-2">
          {TAFFY_DAYS.map((day) => {
            const open = openDay === day.day;
            const dayTally = taffyDayTally(day);
            const running = taffyStandings(day.day);
            const empty = day.ballots.length === 0;
            return (
              <div
                key={day.day}
                className="overflow-hidden rounded-2xl border border-border bg-card"
              >
                <button
                  type="button"
                  onClick={() => setOpenDay(open ? null : day.day)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted/40"
                >
                  <span className="grid size-9 place-items-center rounded-xl bg-primary/15 font-display text-lg text-primary">
                    {day.day}
                  </span>
                  <span className="flex-1">
                    <span className="block font-display text-lg tracking-wide">{day.label}</span>
                    <span className="block text-[11px] text-muted-foreground">
                      {empty
                        ? "Votes still to come"
                        : `${day.ballots.length} cards · leader ${dayTally[0]?.name} (${dayTally[0]?.points})`}
                    </span>
                  </span>
                  <ChevronDown
                    className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </button>

                {open && (
                  <div className="space-y-4 border-t border-border/70 bg-background/40 p-4">
                    {empty ? (
                      <p className="text-sm text-muted-foreground">
                        No votes logged for this day yet.
                      </p>
                    ) : (
                      <>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {day.ballots.map((ballot) => (
                            <div
                              key={ballot.voter}
                              className="rounded-xl border border-border/70 bg-card p-3"
                            >
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                                {ballot.voter}'s card
                              </p>
                              <ul className="mt-2 space-y-1.5">
                                {[...ballot.votes]
                                  .sort((a, b) => b.points - a.points)
                                  .map((vote, i) => (
                                    <li key={i} className="flex gap-2 text-sm">
                                      <span
                                        className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border text-[11px] font-bold ${POINT_TONE[vote.points]}`}
                                      >
                                        {vote.points}
                                      </span>
                                      <span>
                                        <span className="font-semibold">{vote.target}</span>
                                        {vote.reason && vote.reason !== vote.target && (
                                          <span className="text-muted-foreground">
                                            {" "}
                                            — {vote.reason}
                                          </span>
                                        )}
                                      </span>
                                    </li>
                                  ))}
                              </ul>
                            </div>
                          ))}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="rounded-xl border border-border/70 bg-card p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              {day.label} points
                            </p>
                            <ul className="mt-2 space-y-1">
                              {dayTally.map((row, i) => (
                                <li key={row.name} className="flex items-center gap-2 text-sm">
                                  <span className="w-6 text-muted-foreground">
                                    {MEDAL[i] ?? i + 1}
                                  </span>
                                  <span className="flex-1 truncate">{row.name}</span>
                                  <span className="font-semibold text-primary">{row.points}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="rounded-xl border border-primary/30 bg-primary/5 p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                              Leaderboard after {day.label.toLowerCase()}
                            </p>
                            <ul className="mt-2 space-y-1">
                              {running.slice(0, 10).map((row, i) => (
                                <li key={row.name} className="flex items-center gap-2 text-sm">
                                  <span className="w-6 text-muted-foreground">
                                    {MEDAL[i] ?? i + 1}
                                  </span>
                                  <span className="flex-1 truncate">{row.name}</span>
                                  <span className="font-semibold">{row.points}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      </div>
    </AppShell>
  );
}
