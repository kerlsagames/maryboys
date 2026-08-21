import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, X } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { FONZ_GALLERY, SHIRT_ADS, STUBBY_HOLDERS, type GalleryItem } from "@/lib/extrasGallery";

export const Route = createFileRoute("/_authenticated/extras/gallery")({
  head: () => ({
    meta: [
      { title: "Club gallery — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Every Maryboys stubby holder design, the Kerlsbrokes shirt award ads and the Fonzarelli merch range.",
      },
      { property: "og:title", content: "Club gallery — Maryboys Punters Club" },
      { property: "og:description", content: "Stubby holders, Kerlsbrokes ads and Fonzarelli merch." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GalleryPage,
});

const SECTIONS: { id: string; title: string; blurb: string; hue: string; items: GalleryItem[] }[] = [
  {
    id: "stubbies",
    title: "Past stubby holders",
    blurb: "Printed every season and handed out at the wrap party.",
    hue: "text-party-1",
    items: STUBBY_HOLDERS,
  },
  {
    id: "ads",
    title: "Kerlsbrokes shirt specials",
    blurb: "Advertising the shirt award markets. Gamble irresponsibly.",
    hue: "text-party-3",
    items: SHIRT_ADS,
  },
  {
    id: "fonz",
    title: "Fonzarelli merch",
    blurb: "Our beloved greyhound, immortalised on cotton in 2017-18.",
    hue: "text-party-2",
    items: FONZ_GALLERY,
  },
];

function GalleryPage() {
  const [active, setActive] = useState<GalleryItem | null>(null);

  return (
    <AppShell title="Club gallery">
      <div className="-mx-4 -my-5 min-h-[70vh] bg-party-bg px-4 py-5 text-party-ink">
        <Link
          to="/extras"
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-party-2"
        >
          <ArrowLeft className="size-3.5" /> Extras
        </Link>

        {SECTIONS.map((section) => (
          <section key={section.id} className="mt-6">
            <h2 className={`font-display text-3xl tracking-wide ${section.hue}`}>{section.title}</h2>
            <p className="mt-1 text-xs text-party-ink/70">{section.blurb}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {section.items.map((item) => (
                <button
                  key={item.url}
                  type="button"
                  onClick={() => setActive(item)}
                  className="group overflow-hidden rounded-2xl border border-party-1/30 bg-party-card text-left transition-all hover:-translate-y-1 hover:border-party-1 hover:shadow-2xl"
                >
                  <img
                    src={item.url}
                    alt={`${item.title} — ${section.title}`}
                    loading="lazy"
                    className="w-full bg-black/40 object-contain transition-transform group-hover:scale-[1.02]"
                  />
                  <div className="p-3">
                    <p className="font-display text-xl tracking-wide text-party-ink">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-party-ink/65">{item.caption}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>

      <Dialog open={active !== null} onOpenChange={(open) => !open && setActive(null)}>
        <DialogContent className="max-w-3xl border-party-1/40 bg-party-bg p-3 text-party-ink [&>button]:hidden">
          {active ? (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-display text-2xl tracking-wide">{active.title}</p>
                  <p className="text-[11px] text-party-ink/65">{active.caption}</p>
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
                alt={active.title}
                className="mt-2 max-h-[70vh] w-full rounded-lg bg-black/40 object-contain"
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
