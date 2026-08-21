import { useMemo, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Crown, Shirt, Trophy, Vote } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getShirtSeason, SHIRT_SEASONS } from "@/lib/shirtAwards";

export const Route = createFileRoute("/_authenticated/extras/shirt/$season")({
  loader: ({ params }) => {
    const season = getShirtSeason(params.season);
    if (!season) throw notFound();
    return { slug: season.slug };
  },
  head: ({ params }) => {
    const season = getShirtSeason(params.season);
    const title = season
      ? `${season.label} Shirt award — Maryboys Punters Club`
      : "Shirt award — Maryboys Punters Club";
    const description = season?.blurb ?? "Maryboys shirt award nomination archive.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  errorComponent: () => (
    <AppShell title="Shirt award">
      <p className="text-sm text-muted-foreground">Couldn't load that shirt award season.</p>
    </AppShell>
  ),
  notFoundComponent: () => (
    <AppShell title="Shirt award">
      <p className="text-sm text-muted-foreground">No shirt award sheet for that season.</p>
    </AppShell>
  ),
  component: ShirtAwardPage,
});

const MEDAL = ["🥇", "🥈", "🥉"];

function ShirtAwardPage() {
  const { season: slug } = Route.useParams();
  const season = getShirtSeason(slug)!;
  const [query, setQuery] = useState("");
  const [who, setWho] = useState<string | null>(null);
  const [openRow, setOpenRow] = useState<string | null>(null);

  const real = useMemo(
    () => season.nominations.filter((n) => n.nominated !== "None this week"),
    [season],
  );

  const names = useMemo(
    () => [...new Set(real.map((n) => n.nominated))].sort((a, b) => a.localeCompare(b)),
    [real],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return real.filter((n) => {
      if (who && n.nominated !== who) return false;
      if (!q) return true;
      return (
        n.reason.toLowerCase().includes(q) ||
        n.nominated.toLowerCase().includes(q) ||
        n.date.toLowerCase().includes(q)
      );
    });
  }, [real, query, who]);

  const topDog = season.leaderboard[0];
  const winner = season.votes[0];

  return (
    <AppShell title={`${season.label} Shirt award`}>
      <div className="space-y-5">
        <Link
          to="/extras"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" /> Extras
        </Link>

        <header className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/25 via-primary/10 to-accent/20 p-5">
          <Shirt className="pointer-events-none absolute -right-3 -top-3 size-24 rotate-12 text-primary/20" />
          <h1 className="font-display text-2xl tracking-wide">{season.title}</h1>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{season.blurb}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant="secondary">{real.length} nominations</Badge>
            {topDog ? (
              <Badge variant="secondary">
                Most nominated: {topDog.name} ({topDog.count})
              </Badge>
            ) : null}
            {winner ? <Badge>Shirt of the year: {winner.nominated}</Badge> : null}
          </div>
        </header>

        <Tabs defaultValue="noms">
          <TabsList className="w-full">
            <TabsTrigger value="noms" className="flex-1 gap-1.5">
              <Shirt className="size-4" /> Noms
            </TabsTrigger>
            <TabsTrigger value="ladder" className="flex-1 gap-1.5">
              <Trophy className="size-4" /> Ladder
            </TabsTrigger>
            {season.votes.length ? (
              <TabsTrigger value="votes" className="flex-1 gap-1.5">
                <Vote className="size-4" /> Votes
              </TabsTrigger>
            ) : null}
          </TabsList>

          <TabsContent value="noms" className="space-y-3">
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search the filth…"
            />
            <div className="-mx-1 flex flex-wrap gap-1.5 px-1">
              <button
                type="button"
                onClick={() => setWho(null)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  who === null
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:border-primary/50"
                }`}
              >
                Everyone
              </button>
              {names.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setWho(who === name ? null : name)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    who === name
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>

            <ul className="space-y-2">
              {filtered.map((n, i) => {
                const key = `${n.date}-${n.nominated}-${i}`;
                const open = openRow === key;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => setOpenRow(open ? null : key)}
                      className={`w-full rounded-xl border p-3 text-left transition-colors ${
                        n.shortlisted
                          ? "border-primary/50 bg-primary/10"
                          : "border-border bg-card hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-display text-lg tracking-wide">
                            {n.nominated}
                          </span>
                          {n.shortlisted ? (
                            <Crown className="size-4 shrink-0 text-primary" />
                          ) : null}
                        </span>
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {n.date.replace(/^\w+day, /, "")}
                        </span>
                      </div>
                      <p
                        className={`mt-1 text-sm text-muted-foreground ${
                          open ? "" : "line-clamp-2"
                        }`}
                      >
                        {n.reason || "No reason recorded."}
                      </p>
                    </button>
                  </li>
                );
              })}
              {filtered.length === 0 ? (
                <li className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Nothing matches that. Clean season, apparently.
                </li>
              ) : null}
            </ul>
          </TabsContent>

          <TabsContent value="ladder">
            <ol className="overflow-hidden rounded-xl border border-border bg-card">
              {season.leaderboard.map((row, i) => {
                const max = season.leaderboard[0]?.count || 1;
                return (
                  <li
                    key={row.name}
                    className="relative flex items-center gap-3 border-b border-border/60 px-4 py-3 last:border-b-0"
                  >
                    <span
                      className="absolute inset-y-0 left-0 bg-primary/10"
                      style={{ width: `${(row.count / max) * 100}%` }}
                    />
                    <span className="relative w-6 text-center text-sm">
                      {MEDAL[i] ?? <span className="text-muted-foreground">{i + 1}</span>}
                    </span>
                    <span className="relative min-w-0 flex-1 truncate text-sm font-medium">
                      {row.name}
                    </span>
                    <span className="relative font-display text-lg tracking-wide text-primary">
                      {row.count}
                    </span>
                  </li>
                );
              })}
            </ol>
          </TabsContent>

          {season.votes.length ? (
            <TabsContent value="votes" className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Shirt of the year nominations and votes — highest total takes the shirt.
              </p>
              {season.votes.map((v, i) => (
                <div
                  key={`${v.nominated}-${i}`}
                  className={`rounded-xl border p-3 ${
                    i === 0 ? "border-primary bg-primary/10" : "border-border bg-card"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 font-display text-lg tracking-wide">
                      {i === 0 ? <Crown className="size-4 text-primary" /> : null}
                      {v.nominated}
                    </span>
                    <span className="font-display text-xl tracking-wide text-primary">
                      {v.total}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{v.reason}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {v.scores.map((s, j) => (
                      <span
                        key={j}
                        className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </TabsContent>
          ) : null}
        </Tabs>

        <div className="flex flex-wrap gap-2">
          {SHIRT_SEASONS.filter((s) => s.slug !== season.slug).map((s) => (
            <Link
              key={s.slug}
              to="/extras/shirt/$season"
              params={{ season: s.slug }}
              className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:border-primary/60"
            >
              {s.label} shirt award →
            </Link>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
