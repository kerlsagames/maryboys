import { createFileRoute, Link } from "@tanstack/react-router";
import { PartyPopper, Shirt, Palmtree, Sparkles } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { SHIRT_SEASONS } from "@/lib/shirtAwards";

export const Route = createFileRoute("/_authenticated/extras/")({
  head: () => ({
    meta: [
      { title: "Extras — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "The fun stuff: shirt award nomination archives, trip legends and other Maryboys club nonsense.",
      },
      { property: "og:title", content: "Extras — Maryboys Punters Club" },
      { property: "og:description", content: "Shirt awards, trips and other Maryboys nonsense." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExtrasIndex,
});

function ExtrasIndex() {
  return (
    <AppShell title="Extras">
      <div className="space-y-5">
        <header className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/25 via-primary/10 to-accent/20 p-5">
          <Sparkles className="pointer-events-none absolute -right-4 -top-4 size-24 text-primary/20" />
          <h1 className="flex items-center gap-2 font-display text-2xl tracking-wide">
            <PartyPopper className="size-6 text-primary" />
            Extras
          </h1>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            The good stuff that has nothing to do with your kitty. Shirt award archives, trip
            legends and general filth.
          </p>
        </header>

        <div className="grid gap-3 sm:grid-cols-2">
          {SHIRT_SEASONS.map((season, i) => (
            <Link
              key={season.slug}
              to="/extras/shirt/$season"
              params={{ season: season.slug }}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg"
            >
              <span
                className={`absolute inset-x-0 top-0 h-1 ${
                  i % 2 === 0 ? "bg-primary" : "bg-accent"
                }`}
              />
              <Shirt className="size-7 text-primary transition-transform group-hover:rotate-6" />
              <h2 className="mt-3 font-display text-xl tracking-wide">
                {season.label} Shirt award
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">{season.blurb}</p>
              <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-primary">
                {season.nominations.filter((n) => n.nominated !== "None this week").length}{" "}
                nominations →
              </p>
            </Link>
          ))}

          <Link
            to="/extras/airlie"
            className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-accent/60 hover:shadow-lg"
          >
            <span className="absolute inset-x-0 top-0 h-1 bg-accent" />
            <Palmtree className="size-7 text-accent transition-transform group-hover:-rotate-6" />
            <h2 className="mt-3 font-display text-xl tracking-wide">2026 Airlie Beach</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Taffy award votes, day by day, with the running leaderboard.
            </p>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-accent">
              9 days of 3-2-1s →
            </p>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
