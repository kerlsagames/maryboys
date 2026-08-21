import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Search, Shuffle } from "lucide-react";

import { ExtrasPage } from "@/components/ExtrasPage";
import { Input } from "@/components/ui/input";
import { useRoster } from "@/hooks/useSeasonData";
import { useSeasonHonours, useSeasonLadders } from "@/hooks/useHistoryData";

/** Legacy names the boys sent through — merged with every team found in season data. */
const LEGACY_NAMES = [
  "WRRs",
  "Black Jews",
  "Redskins",
  "Wacky waving inflatable flailing arm tube men",
  "Bird is the word",
  "Syncronised swimmers",
  "DVDA",
  "The Urkles",
  "Nocturnal Emissions",
  "Ashjew, Bless you",
  "Pink Socks",
  "I'm with stupid",
  "Foreskin Brothers",
  "The Plebs",
  "The C.U.N.T.s",
  "The Red Pill",
  "Lenny and Carl",
  "John Mullens Football Academy",
  "Unplanned Pregnancies",
  "Goonbunyah!!!",
  "The Goblet of Fire",
  "Is it our bet?",
  "LeBricho",
  "Alabama Hot Pockets",
  "Macgil and Warne",
  "The Skeletons",
  "Its its, it\u2019s a betson",
  "Fots",
  "Skank",
  "Cisgender Native Americans",
  "Pink Socks 2.0",
  "Krap Nippa",
];

/** Loose key so "WRRS" and "WRRs" (or trailing punctuation) collapse to one entry. */
const nameKey = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .replace(/^(the|a)/, "");

export const Route = createFileRoute("/_authenticated/team-names")({
  head: () => ({
    meta: [
      { title: "Team names — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "The full roll call of Maryboys team names used across every season of the punters club.",
      },
      { property: "og:title", content: "Team names — Maryboys Punters Club" },
      { property: "og:description", content: "Every team name the Maryboys have ever run with." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TeamNames,
});

function TeamNames() {
  const ladders = useSeasonLadders();
  const honours = useSeasonHonours();
  const roster = useRoster();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const names = useMemo(() => {
    const seen = new Map<string, string>();
    const add = (value: string | null | undefined) => {
      const name = value?.trim();
      if (!name) return;
      const key = nameKey(name);
      if (!key || seen.has(key)) return;
      seen.set(key, name);
    };

    // Legacy list first so its nicer spellings win over the raw season data.
    LEGACY_NAMES.forEach(add);
    for (const team of ladders.data ?? []) add(team.team_name);
    for (const season of honours.data ?? []) {
      add(season.winning_team);
      add(season.losing_team);
    }
    for (const member of roster.data ?? []) add(member.team);

    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }, [ladders.data, honours.data, roster.data]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return names;
    return names.filter((name) => name.toLowerCase().includes(q));
  }, [names, query]);

  return (
    <ExtrasPage
      skin="typewriter"
      title="Team names"
      kicker="Club records · confidential"
      blurb={`${names.length} names typed into the club ledger over 15 seasons. Search them, or let the machine pick one.`}
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 opacity-60" />
          <Input
            className="border-current/25 bg-black/20 pl-9 font-[inherit] placeholder:opacity-50"
            placeholder="Search the roll call…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <button
          type="button"
          onClick={() => setPicked(names[Math.floor(Math.random() * names.length)] ?? null)}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-current/30 bg-black/25 px-4 py-2 text-sm uppercase tracking-[0.14em] transition hover:bg-black/40 active:scale-95"
        >
          <Shuffle className="size-4" /> Random name
        </button>
      </div>

      {picked ? (
        <div className="relative mt-3 overflow-hidden rounded-lg border border-current/25 bg-black/25 px-4 py-3">
          <p className="text-[10px] uppercase tracking-[0.24em] opacity-60">Machine says</p>
          <p className="skin-title mt-1 text-2xl">{picked}</p>
        </div>
      ) : null}

      <ol className="mt-4 overflow-hidden rounded-lg border border-current/25 bg-black/20">
        {filtered.map((name, i) => (
          <li
            key={`${name}-${i}`}
            className="flex items-center gap-3 border-b border-current/15 px-4 py-2.5 text-sm transition last:border-b-0 odd:bg-black/15 hover:bg-black/35"
          >
            <span className="w-7 shrink-0 text-xs opacity-55">{String(i + 1).padStart(2, "0")}</span>
            <span>{name}</span>
          </li>
        ))}
        {filtered.length === 0 ? (
          <li className="px-4 py-6 text-center text-sm opacity-60">Nothing matches "{query}".</li>
        ) : null}
      </ol>
    </ExtrasPage>
  );
}
