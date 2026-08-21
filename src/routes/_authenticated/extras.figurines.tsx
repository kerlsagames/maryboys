import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Boxes, X } from "lucide-react";

import { ExtrasPage } from "@/components/ExtrasPage";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FIGURINES, type Figurine } from "@/lib/figurines";

export const Route = createFileRoute("/_authenticated/extras/figurines")({
  head: () => ({
    meta: [
      { title: "Action figurines — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "The 2025 Maryboys action figurine range: every member immortalised in a blister pack with their own accessories.",
      },
      { property: "og:title", content: "Action figurines — Maryboys Punters Club" },
      { property: "og:description", content: "The 2025 Maryboys action figurine range, one pack per punter." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FigurinesPage,
});

function FigurinesPage() {
  const [active, setActive] = useState<Figurine | null>(null);

  return (
    <ExtrasPage
      skin="tropical"
      shellTitle="Action figurines"
      title="Maryboys action figurines"
      kicker="2025 collector range"
      blurb="Every punter, sealed in plastic with their own accessories. Tap a pack to inspect the goods."
      decoration={
        <Boxes className="extras-bob pointer-events-none absolute -right-6 top-4 size-32 opacity-10" />
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {FIGURINES.map((figurine) => (
          <button
            key={figurine.url}
            type="button"
            onClick={() => setActive(figurine)}
            className="group overflow-hidden rounded-2xl border border-current/25 bg-black/10 text-left transition hover:-translate-y-1 hover:shadow-xl"
          >
            <img
              src={figurine.url}
              alt={`${figurine.name} Maryboys action figurine pack`}
              loading="lazy"
              className="w-full object-contain"
            />
            <div className="p-3">
              <p className="skin-title text-2xl">{figurine.name}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.16em] opacity-70">{figurine.tagline}</p>
            </div>
          </button>
        ))}
      </div>

      <p className="mt-6 text-center text-[11px] uppercase tracking-[0.24em] opacity-60">
        {FIGURINES.length} packs · 2025 series
      </p>

      <Dialog open={active !== null} onOpenChange={(open) => !open && setActive(null)}>
        <DialogContent className="max-w-2xl border-party-1/40 bg-party-bg p-3 text-party-ink [&>button]:hidden">
          {active ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-2xl tracking-wide">{active.name}</p>
                  <p className="text-[11px] text-party-ink/65">{active.tagline}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  aria-label="Close"
                  className="rounded-full border border-party-1/40 p-1.5 text-party-1"
                >
                  <X className="size-4" />
                </button>
              </div>
              <img
                src={active.url}
                alt={`${active.name} action figurine pack`}
                className="mt-2 max-h-[70vh] w-full rounded-lg bg-black/40 object-contain"
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </ExtrasPage>
  );
}
