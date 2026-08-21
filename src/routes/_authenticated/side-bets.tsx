import { createFileRoute } from "@tanstack/react-router";
import { Dice5 } from "lucide-react";

import { ExtrasPage } from "@/components/ExtrasPage";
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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SideBets,
});

function SideBets() {
  return (
    <ExtrasPage
      skin="felt"
      title="Side bets"
      kicker="The house always wins"
      blurb="Tipping comps, sweeps, Brownlow handicaps and the baby betting games — every game we've ever run."
      decoration={
        <>
          <Dice5 className="extras-bob pointer-events-none absolute right-4 top-6 size-24 rotate-12 text-white/10" />
          <Dice5 className="pointer-events-none absolute -left-4 bottom-10 size-32 -rotate-12 text-white/[0.06]" />
        </>
      }
    >
      <SideBetsList />
    </ExtrasPage>
  );
}
