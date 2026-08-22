import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Brain, Dice5, Shuffle } from "lucide-react";

import { ExtrasPage } from "@/components/ExtrasPage";
import { useRoster } from "@/hooks/useSeasonData";
import { useMemberWinningBets } from "@/hooks/useHistoryData";
import { buildFunFacts } from "@/lib/funFacts";
import { buildLiveFacts } from "@/lib/liveFacts";
import { useBets, useMembers } from "@/hooks/useClubData";

export const Route = createFileRoute("/_authenticated/extras/fun-facts")({
  head: () => ({
    meta: [
      { title: "Fun facts — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "The strangest numbers in Maryboys history: longest droughts between wins, the smallest collect ever, luckiest day of the week and more.",
      },
      { property: "og:title", content: "Fun facts — Maryboys Punters Club" },
      { property: "og:description", content: "Longest droughts, smallest wins and the club's luckiest day." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: FunFactsPage,
  errorComponent: ({ error }) => (
    <ExtrasPage skin="newsprint" title="Fun facts">
      <p role="alert" className="text-sm">
        {error.message}
      </p>
    </ExtrasPage>
  ),
});

const TONE: Record<"good" | "bad" | "odd", string> = {
  good: "border-success/50",
  bad: "border-destructive/50",
  odd: "border-current/30",
};

function FunFactsPage() {
  const wins = useMemberWinningBets(undefined);
  const roster = useRoster();
  const bets = useBets();
  const profiles = useMembers();
  const [seed, setSeed] = useState(0);
  const [spotlight, setSpotlight] = useState<number | null>(null);

  const nameFor = useMemo(() => {
    const map = new Map((roster.data ?? []).map((row) => [row.member_key, row.display_name]));
    return (key: string) => map.get(key) ?? key;
  }, [roster.data]);

  /** Live bets know about losses, so those facts are built separately and merged in. */
  const nameForUser = useMemo(() => {
    const map = new Map((profiles.data ?? []).map((row) => [row.id, row.display_name]));
    return (userId: string) => map.get(userId) ?? "A Maryboy";
  }, [profiles.data]);

  const facts = useMemo(
    () => [...buildLiveFacts(bets.data ?? [], nameForUser), ...buildFunFacts(wins.data ?? [], nameFor)],
    [bets.data, nameForUser, wins.data, nameFor],
  );

  const ordered = useMemo(() => {
    if (seed === 0) return facts;
    // Deterministic shuffle so "shuffle" reorders without random hydration churn.
    return [...facts].sort(
      (a, b) => ((a.id.length * 7 + seed * 13) % 31) - ((b.id.length * 7 + seed * 17) % 31),
    );
  }, [facts, seed]);

  const random = spotlight === null ? null : (facts[spotlight % facts.length] ?? null);

  function spin() {
    if (facts.length === 0) return;
    setSpotlight((current) => {
      let pick = Math.floor(Math.random() * facts.length);
      let guard = 0;
      while (facts.length > 1 && pick === current && guard < 12) {
        pick = Math.floor(Math.random() * facts.length);
        guard += 1;
      }
      return pick;
    });
  }

  return (
    <ExtrasPage
      skin="newsprint"
      shellTitle="Fun facts"
      title="Fun facts"
      kicker="Statistically indefensible"
      blurb="Every number below is worked out live off the club's books — the full winning-bet history, plus every win and loss logged in the app. Nobody typed these in."
      decoration={<Brain className="pointer-events-none absolute -right-6 top-2 size-36 opacity-10" />}
    >
      {wins.isLoading ? (
        <p className="text-sm opacity-70">Crunching 13 years of receipts…</p>
      ) : ordered.length === 0 ? (
        <p className="text-sm opacity-70">No winning bets recorded yet.</p>
      ) : (
        <>
          <section className="rounded-2xl border-2 border-current/40 bg-black/5 p-5 text-center">
            <p className="skin-sub text-[11px] font-bold uppercase tracking-[0.28em] opacity-70">
              Random fact generator
            </p>
            {random ? (
              <div className="mt-3">
                <p className="skin-sub text-[11px] font-bold uppercase tracking-[0.18em] opacity-75">
                  {random.headline}
                </p>
                <p className="skin-title mt-1 text-4xl leading-none">{random.figure}</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-snug opacity-80">{random.detail}</p>
              </div>
            ) : (
              <p className="mt-3 text-sm opacity-70">
                Hit the button and the club coughs up one number at random.
              </p>
            )}
            <button
              type="button"
              onClick={spin}
              className="mt-4 inline-flex items-center gap-2 rounded-full border-2 border-current/50 px-5 py-2.5 text-xs font-black uppercase tracking-[0.18em] transition active:scale-95"
            >
              <Dice5 className="size-4" /> {random ? "Another one" : "Give me a fact"}
            </button>
            <p className="mt-3 text-[10px] uppercase tracking-[0.2em] opacity-50">
              Or scroll down for the full list
            </p>
          </section>

          <button
            type="button"
            onClick={() => setSeed((value) => value + 1)}
            className="mb-4 mt-6 inline-flex items-center gap-2 rounded-full border-2 border-current/40 px-4 py-2 text-xs font-black uppercase tracking-[0.18em] transition active:scale-95"
          >
            <Shuffle className="size-4" /> Shuffle the facts
          </button>

          <div className="grid gap-3 sm:grid-cols-2">
            {ordered.map((fact) => (
              <article
                key={fact.id}
                className={`rounded-2xl border-2 bg-black/5 p-4 ${TONE[fact.tone]}`}
              >
                <h2 className="skin-sub text-[11px] font-bold uppercase tracking-[0.18em] opacity-75">
                  {fact.headline}
                </h2>
                <p className="skin-title mt-1 text-3xl leading-none">{fact.figure}</p>
                <p className="mt-2 text-sm leading-snug opacity-80">{fact.detail}</p>
              </article>
            ))}
          </div>

          <p className="mt-6 text-center text-[11px] uppercase tracking-[0.2em] opacity-60">
            {ordered.length} facts · recalculated every time a bet settles
          </p>
        </>
      )}
    </ExtrasPage>
  );
}

