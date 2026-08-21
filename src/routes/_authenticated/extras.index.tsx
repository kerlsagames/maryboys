import { createFileRoute, Link } from "@tanstack/react-router";
import { Dice5, Palmtree, PartyPopper, Shirt, Sparkles, Tags } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { SHIRT_SEASONS } from "@/lib/shirtAwards";

export const Route = createFileRoute("/_authenticated/extras/")({
  head: () => ({
    meta: [
      { title: "Extras — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "The fun stuff: shirt award nomination archives, trip legends, side bets and every team name the Maryboys have ever used.",
      },
      { property: "og:title", content: "Extras — Maryboys Punters Club" },
      { property: "og:description", content: "Shirt awards, trips, side bets and team names." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExtrasIndex,
});

type Tile = {
  to: string;
  params?: Record<string, string>;
  title: string;
  blurb: string;
  cta: string;
  icon: typeof Shirt;
  hue: "party-1" | "party-2" | "party-3";
};

const HUE: Record<Tile["hue"], { text: string; border: string; glow: string; bar: string }> = {
  "party-1": {
    text: "text-party-1",
    border: "border-party-1/40 hover:border-party-1",
    glow: "bg-party-1/25",
    bar: "bg-party-1",
  },
  "party-2": {
    text: "text-party-2",
    border: "border-party-2/40 hover:border-party-2",
    glow: "bg-party-2/25",
    bar: "bg-party-2",
  },
  "party-3": {
    text: "text-party-3",
    border: "border-party-3/40 hover:border-party-3",
    glow: "bg-party-3/25",
    bar: "bg-party-3",
  },
};

function ExtrasIndex() {
  const tiles: Tile[] = [
    ...SHIRT_SEASONS.map((season, i) => ({
      to: "/extras/shirt/$season",
      params: { season: season.slug },
      title: `${season.label} Shirt award`,
      blurb: season.blurb,
      cta: `${season.nominations.filter((n) => n.nominated !== "None this week").length} nominations`,
      icon: Shirt,
      hue: (i % 2 === 0 ? "party-1" : "party-3") as Tile["hue"],
    })),
    {
      to: "/extras/airlie",
      title: "2026 Airlie Beach",
      blurb: "Taffy award votes, day by day, with the running leaderboard.",
      cta: "9 days of 3-2-1s",
      icon: Palmtree,
      hue: "party-2",
    },
    {
      to: "/side-bets",
      title: "Side bets",
      blurb: "Tipping comps, sweeps, Brownlow handicaps and the baby betting games.",
      cta: "Every game we've run",
      icon: Dice5,
      hue: "party-3",
    },
    {
      to: "/team-names",
      title: "Team names",
      blurb: "The full roll call of filth we've slapped on a team over 15 seasons.",
      cta: "Every name ever used",
      icon: Tags,
      hue: "party-1",
    },
  ];

  return (
    <AppShell title="Extras">
      <div className="-mx-4 -my-5 min-h-[70vh] bg-party-bg px-4 py-5 text-party-ink">
        <header className="relative overflow-hidden rounded-3xl border border-party-1/40 bg-gradient-to-br from-party-1/35 via-party-bg to-party-2/30 p-6">
          <Sparkles className="pointer-events-none absolute -right-6 -top-6 size-32 rotate-12 text-party-3/30" />
          <p className="text-[11px] font-bold uppercase tracking-[0.32em] text-party-2">
            No kitty. No ladder.
          </p>
          <h1 className="mt-1 flex items-center gap-2 font-display text-4xl tracking-wide text-party-ink">
            <PartyPopper className="size-8 text-party-3" />
            Extras
          </h1>
          <p className="mt-2 max-w-md text-sm text-party-ink/75">
            Shirt award archives, trip legends, side bets and the team name hall of filth.
          </p>
        </header>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {tiles.map((tile) => {
            const hue = HUE[tile.hue];
            const Icon = tile.icon;
            return (
              <Link
                key={tile.title}
                to={tile.to}
                params={tile.params as never}
                className={`group relative overflow-hidden rounded-3xl border bg-party-card p-5 transition-all hover:-translate-y-1 hover:shadow-2xl ${hue.border}`}
              >
                <span className={`absolute inset-x-0 top-0 h-1.5 ${hue.bar}`} />
                <span
                  className={`pointer-events-none absolute -bottom-10 -right-10 size-32 rounded-full blur-2xl transition-opacity group-hover:opacity-100 ${hue.glow} opacity-60`}
                />
                <Icon
                  className={`size-8 transition-transform group-hover:-rotate-12 group-hover:scale-110 ${hue.text}`}
                />
                <h2 className="mt-3 font-display text-2xl tracking-wide text-party-ink">{tile.title}</h2>
                <p className="mt-1 text-xs text-party-ink/70">{tile.blurb}</p>
                <p className={`mt-4 text-[11px] font-bold uppercase tracking-[0.18em] ${hue.text}`}>
                  {tile.cta} →
                </p>
              </Link>
            );
          })}
        </div>

        <p className="mt-6 text-center text-[11px] uppercase tracking-[0.24em] text-party-ink/50">
          Maryboys · off the record
        </p>
      </div>
    </AppShell>
  );
}
