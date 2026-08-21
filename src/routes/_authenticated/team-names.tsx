import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Tags } from "lucide-react";

import { AppShell } from "@/components/AppShell";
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

  return (
    <AppShell title="Team names">
      <div className="mx-auto w-full max-w-2xl space-y-4 px-4 py-5">
        <header className="space-y-1">
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            <Tags className="size-5 text-primary" />
            Team names
          </h1>
          <p className="text-sm text-muted-foreground">
            Every name the boys have run with — {names.length} and counting.
          </p>
        </header>

        <ol className="overflow-hidden rounded-xl border border-border bg-card">
          {names.map((name, i) => (
            <li
              key={`${name}-${i}`}
              className="flex items-center gap-3 border-b border-border/60 px-4 py-3 text-sm last:border-b-0 odd:bg-muted/30"
            >
              <span className="w-6 shrink-0 font-mono text-xs text-muted-foreground">{i + 1}</span>
              <span className="font-medium">{name}</span>
            </li>
          ))}
        </ol>
      </div>
    </AppShell>
  );
}
