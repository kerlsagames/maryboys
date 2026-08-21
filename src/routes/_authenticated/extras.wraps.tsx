import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, ScrollText } from "lucide-react";

import { ExtrasPage } from "@/components/ExtrasPage";
import { SUMMARIES_1819 } from "@/lib/seasonSummaries";

export const Route = createFileRoute("/_authenticated/extras/wraps")({
  head: () => ({
    meta: [
      { title: "2018-19 season wraps — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Kerls' end-of-season write-ups for every 2018-19 Maryboys team: Goblet of fire, Alabama Hot Pockets, LeBricho and Is it our bet?",
      },
      { property: "og:title", content: "2018-19 season wraps — Maryboys Punters Club" },
      { property: "og:description", content: "The original end-of-season team write-ups, word for word." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: WrapsPage,
});

function WrapsPage() {
  const [open, setOpen] = useState<string | null>(SUMMARIES_1819[0]?.team ?? null);

  return (
    <ExtrasPage
      skin="newsprint"
      title="2018-19 season wraps"
      kicker="The Maryboys Gazette"
      blurb="Kerls' end-of-season write-ups, reprinted in full. No edits, no apologies."
      decoration={
        <ScrollText className="pointer-events-none absolute -right-6 top-4 size-36 rotate-6 opacity-10" />
      }
    >
      <div className="space-y-4">
        {SUMMARIES_1819.map((summary) => {
          const isOpen = open === summary.team;
          return (
            <article key={summary.team} className="rounded-lg border border-current/25 p-4">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : summary.team)}
                className="flex w-full items-start justify-between gap-3 text-left"
              >
                <div>
                  <h2 className="skin-title text-2xl leading-tight">{summary.team}</h2>
                  <p className="skin-sub mt-1 text-[11px] font-bold uppercase tracking-[0.22em] opacity-70">
                    {summary.members} · rating {summary.rating}
                  </p>
                </div>
                <ChevronDown className={`mt-1 size-5 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>

              {isOpen ? (
                <div className="mt-3 space-y-3 border-t border-current/20 pt-3 text-sm leading-relaxed opacity-90 sm:columns-2 sm:gap-6 sm:space-y-0 [&>p]:mb-3">
                  {summary.paragraphs.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </ExtrasPage>
  );
}
