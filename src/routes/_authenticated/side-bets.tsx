import { createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/AppShell";
import { SideBetsList } from "@/components/SideBetsList";

export const Route = createFileRoute("/_authenticated/side-bets")({
  head: () => ({
    meta: [
      { title: "Side bets — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Tipping comps, sweeps, Brownlow handicaps and the famous Maryboys baby betting games, season by season.",
      },
      { property: "og:title", content: "Side bets — Maryboys Punters Club" },
      { property: "og:description", content: "Every Maryboys side bet, sweep and tipping comp." },
    ],
  }),
  component: SideBets,
});

function SideBets() {
  return (
    <AppShell title="Side bets">
      <h1 className="mb-1 font-display text-3xl tracking-wide">Side bets</h1>
      <SideBetsList />
    </AppShell>
  );
}
