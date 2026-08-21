import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Dices, Skull, Zap } from "lucide-react";

import { ExtrasPage } from "@/components/ExtrasPage";
import { TRIPS, tripBySlug } from "@/lib/tripPenalties";

export const Route = createFileRoute("/_authenticated/extras/penalty-roulette")({
  head: () => ({
    meta: [
      { title: "Penalty roulette — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Pick a Maryboys trip and spin the penalty deck. 200 penalties from Geelong, Byron, Echuca, the camping trip and Bundalong.",
      },
      { property: "og:title", content: "Penalty roulette — Maryboys Punters Club" },
      { property: "og:description", content: "Spin the deck and cop a random Maryboys trip penalty." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PenaltyRoulette,
});

function PenaltyRoulette() {
  const [slug, setSlug] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [landed, setLanded] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const timers = useRef<number[]>([]);

  const trip = slug ? tripBySlug(slug) : undefined;

  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  /** Flick through the deck quickly, slowing down before it stops on one. */
  const spin = () => {
    if (!trip || spinning) return;
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setSpinning(true);
    setLanded(null);

    const deck = trip.penalties;
    const final = deck[Math.floor(Math.random() * deck.length)]!;
    let delay = 0;
    let gap = 45;
    const steps = 18;


    for (let i = 0; i < steps; i += 1) {
      const isLast = i === steps - 1;
      const text = isLast ? final : deck[Math.floor(Math.random() * deck.length)]!;
      delay += gap;
      gap = Math.round(gap * 1.14);
      const id = window.setTimeout(() => {
        setFlash(text);
        if (isLast) {
          setLanded(text);
          setSpinning(false);
        }
      }, delay);
      timers.current.push(id);
    }
  };

  return (
    <ExtrasPage
      skin="neon"
      title="Penalty roulette"
      kicker="No takesies backsies"
      blurb="Pick a trip, spin the deck, cop whatever it lands on. Every penalty below is straight off the original sheets."
      decoration={
        <>
          <Skull className="extras-bob pointer-events-none absolute right-3 top-8 size-28 rotate-6 text-white/10" />
          <Dices className="pointer-events-none absolute -left-5 bottom-8 size-32 -rotate-12 text-white/[0.07]" />
        </>
      }
    >
      <div className="grid gap-2 sm:grid-cols-2">
        {TRIPS.map((item) => {
          const active = item.slug === slug;
          return (
            <button
              key={item.slug}
              type="button"
              onClick={() => {
                setSlug(item.slug);
                setLanded(null);
                setFlash(null);
              }}
              className={`neon-frame rounded-xl border p-3 text-left transition ${
                active ? "border-current bg-white/10" : "border-current/25 bg-white/[0.03] hover:border-current/60"
              }`}
              aria-pressed={active}
            >
              <span className="skin-sub block text-[11px] font-bold uppercase tracking-[0.2em] opacity-80">
                {item.year}
              </span>
              <span className="mt-0.5 block text-lg font-semibold">{item.name}</span>
              <span className="mt-1 block text-xs opacity-70">{item.blurb}</span>
              <span className="mt-2 inline-block rounded-full border border-current/30 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em]">
                {item.penalties.length} penalties
              </span>
            </button>
          );
        })}
      </div>

      {trip ? (
        <section className="mt-6 rounded-2xl border border-current/25 bg-white/[0.04] p-4">
          <h2 className="skin-title text-2xl">{trip.name}</h2>

          <div
            className="mt-3 min-h-[112px] rounded-xl border border-current/25 bg-black/30 p-4 text-center"
            aria-live="polite"
          >
            {flash ? (
              <p className={`text-base leading-snug ${spinning ? "opacity-70 blur-[0.4px]" : "font-semibold"}`}>
                {flash}
              </p>
            ) : (
              <p className="text-sm opacity-60">Hit the button and pray.</p>
            )}
            {landed ? (
              <p className="skin-sub mt-3 text-[11px] font-bold uppercase tracking-[0.2em] opacity-80">
                <Zap className="mr-1 inline size-3.5" /> That's your penalty
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={spin}
            disabled={spinning}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-current bg-white/10 px-5 py-3 text-sm font-bold uppercase tracking-[0.16em] transition hover:bg-white/20 active:scale-[0.98] disabled:opacity-60"
          >
            <Dices className={`size-4 ${spinning ? "animate-spin" : ""}`} />
            {spinning ? "Spinning…" : `Random penalty from ${trip.place}`}
          </button>

          <details className="mt-4 rounded-xl border border-current/20 bg-black/20 p-3">
            <summary className="cursor-pointer text-sm font-semibold">The full deck</summary>
            <ol className="mt-2 space-y-1.5 pl-5 text-sm opacity-80">
              {trip.penalties.map((penalty, index) => (
                <li key={`${trip.slug}-${index}`} className="list-decimal">
                  {penalty}
                </li>
              ))}
            </ol>
          </details>
        </section>
      ) : (
        <p className="mt-6 text-sm opacity-70">Pick a trip above to load its deck.</p>
      )}
    </ExtrasPage>
  );
}
