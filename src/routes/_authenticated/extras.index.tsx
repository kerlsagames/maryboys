import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Boxes, Brain, CloudRain, Dice5, Images, Palmtree, PartyPopper, ScrollText, Shirt, Smile, Sparkles, Tags } from "lucide-react";

import { ExtrasPage } from "@/components/ExtrasPage";
import { SHIRT_SEASONS } from "@/lib/shirtAwards";
import { useAuth } from "@/hooks/useAuth";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** Guests get a look at these; everything else in Extras is members only. */
const GUEST_ALLOWED = new Set([
  "/extras/fun-facts",
  "/side-bets",
  "/extras/penalty-roulette",
  "/extras/figurines",
  "/extras/gallery",
]);

export const Route = createFileRoute("/_authenticated/extras/")({
  head: () => ({
    meta: [
      { title: "Extras — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "The fun stuff: shirt award nomination archives, trip legends, the club gallery, side bets and every team name the Maryboys have ever used.",
      },
      { property: "og:title", content: "Extras — Maryboys Punters Club" },
      { property: "og:description", content: "Shirt awards, trips, gallery, side bets and team names." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ExtrasIndex,
});

type Tile = {
  to: string;
  params?: Record<string, string>;
  title: string;
  blurb: string;
  cta: string;
  icon: typeof Shirt;
  hue: "party-1" | "party-2" | "party-3";
};

const HUE: Record<Tile["hue"], { text: string; border: string; glow: string; bar: string }> = {
  "party-1": {
    text: "text-party-1",
    border: "border-party-1/40 hover:border-party-1",
    glow: "bg-party-1/25",
    bar: "bg-party-1",
  },
  "party-2": {
    text: "text-party-2",
    border: "border-party-2/40 hover:border-party-2",
    glow: "bg-party-2/25",
    bar: "bg-party-2",
  },
  "party-3": {
    text: "text-party-3",
    border: "border-party-3/40 hover:border-party-3",
    glow: "bg-party-3/25",
    bar: "bg-party-3",
  },
};

/** Little bit of fairground nonsense the boys can poke at. */
const TAGLINES = [
  "No kitty. No ladder. No rules.",
  "Where the receipts live.",
  "Nominations open. Dignity closed.",
  "15 seasons of poor decisions.",
  "Gamble irresponsibly.",
];

function ExtrasIndex() {
  const [spin, setSpin] = useState(0);
  const { isGuest } = useAuth();
  const [blocked, setBlocked] = useState<string | null>(null);

  const tiles: Tile[] = [
    {
      to: "/extras/fun-facts",
      title: "Fun facts",
      blurb: "The weirdest numbers in club history — droughts, tiny collects and lucky days.",
      cta: "Worked out live",
      icon: Brain,
      hue: "party-1",
    },
    {
      to: "/extras/figurines",
      title: "Action figurines",
      blurb: "The 2025 collector range — every punter sealed in a blister pack with accessories.",
      cta: "11 packs",
      icon: Boxes,
      hue: "party-3",
    },
    {
      to: "/extras/smiles",
      title: "Pics to make you smile",
      blurb: "A random pic from the club bank every time you tap. Upload your own — no moderation.",
      cta: "More smiles",
      icon: Smile,
      hue: "party-3",
    },
    {
      to: "/extras/cry",
      title: "Pics to make you cry",
      blurb: "One photo. One loss. Enter quietly.",
      cta: "Have a cry",
      icon: CloudRain,
      hue: "party-2",
    },
    {
      to: "/extras/gallery",
      title: "Club gallery",
      blurb: "Every stubby holder, the Kerlsbrokes ads and the Fonzarelli merch range.",
      cta: "Tap to blow them up",
      icon: Images,
      hue: "party-2",
    },
    {
      to: "/extras/penalty-roulette",
      title: "Penalty roulette",
      blurb: "Pick a trip, spin the deck and cop a random penalty off the original sheets.",
      cta: "200 penalties, 5 trips",
      icon: Dice5,
      hue: "party-1",
    },
    {
      to: "/side-bets",
      title: "Side bets",
      blurb: "Tipping comps, sweeps, Brownlow handicaps and the baby betting games.",
      cta: "Every game we've run",
      icon: Dice5,
      hue: "party-3",
    },
    {
      to: "/team-names",
      title: "Team names",
      blurb: "The full roll call of filth we've slapped on a team over 15 seasons.",
      cta: "Every name ever used",
      icon: Tags,
      hue: "party-1",
    },
    {
      to: "/extras/airlie",
      title: "2026 Airlie Beach",
      blurb: "Taffy award votes, day by day, with the running leaderboard.",
      cta: "9 days of 3-2-1s",
      icon: Palmtree,
      hue: "party-2",
    },
    {
      to: "/extras/wraps",
      title: "2018-19 season wraps",
      blurb: "Kerls' end-of-season write-ups for all four teams, reprinted in full.",
      cta: "4 team wraps",
      icon: ScrollText,
      hue: "party-2",
    },
    ...SHIRT_SEASONS.map((season, i) => ({
      to: "/extras/shirt/$season",
      params: { season: season.slug },
      title: `${season.label} Shirt award`,
      blurb: season.blurb,
      cta: `${season.nominations.filter((n) => n.nominated !== "None this week").length} nominations`,
      icon: Shirt,
      hue: (i % 2 === 0 ? "party-1" : "party-3") as Tile["hue"],
    })),
  ];


  return (
    <ExtrasPage
      skin="carnival"
      back={false}
      title="Extras"
      kicker="Off the record"
      decoration={
        <>
          <Sparkles className="pointer-events-none absolute -right-8 top-2 size-40 rotate-12 text-party-3/20" />
          <PartyPopper className="pointer-events-none absolute -left-6 bottom-6 size-32 -rotate-12 text-party-1/15" />
        </>
      }
    >
      <button
        type="button"
        onClick={() => setSpin((value) => (value + 1) % TAGLINES.length)}
        className="mb-5 inline-flex items-center gap-2 rounded-full border border-party-2/50 bg-party-card px-4 py-2 text-left text-sm text-party-ink transition hover:border-party-2 active:scale-95"
      >
        <PartyPopper className="size-4 shrink-0 text-party-3" />
        <span className="skin-sub">{TAGLINES[spin]}</span>
      </button>

      <div className="grid grid-cols-2 gap-3">
        {tiles.map((tile) => {
          const hue = HUE[tile.hue];
          const Icon = tile.icon;
          const locked = isGuest && !GUEST_ALLOWED.has(tile.to);
          const className = `group relative overflow-hidden rounded-3xl border bg-party-card p-3.5 text-left transition-all sm:p-5 duration-300 hover:-translate-y-1.5 hover:rotate-[-0.6deg] hover:shadow-2xl ${hue.border} ${locked ? "opacity-70" : ""}`;
          const Wrapper = ({ children }: { children: ReactNode }) =>
            locked ? (
              <button type="button" onClick={() => setBlocked(tile.title)} className={className}>
                {children}
              </button>
            ) : (
              <Link to={tile.to} params={tile.params as never} className={className}>
                {children}
              </Link>
            );
          return (
            <Wrapper key={tile.title}>
              <span className={`absolute inset-x-0 top-0 h-1.5 ${hue.bar}`} />
              <span
                className={`pointer-events-none absolute -bottom-10 -right-10 size-32 rounded-full opacity-50 blur-2xl transition-opacity group-hover:opacity-100 ${hue.glow}`}
              />
              <Icon
                className={`size-7 sm:size-8 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110 ${hue.text}`}
              />
              <h2 className="skin-title mt-3 text-xl leading-tight text-party-ink sm:text-2xl">{tile.title}</h2>
              <p className="mt-1 text-[11px] leading-snug text-party-ink/70 sm:text-xs">{tile.blurb}</p>
              <p className={`mt-3 text-[10px] font-bold uppercase tracking-[0.16em] sm:mt-4 sm:text-[11px] ${hue.text}`}>
                {tile.cta} →
              </p>
            </Wrapper>
          );
        })}
      </div>

      <AlertDialog open={blocked !== null} onOpenChange={(open) => !open && setBlocked(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Members only</AlertDialogTitle>
            <AlertDialogDescription>
              Guests are not allowed access to this page{blocked ? ` (${blocked})` : ""}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setBlocked(null)}>Fair enough</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <p className="mt-6 text-center text-[11px] uppercase tracking-[0.24em] text-party-ink/50">
        Maryboys · off the record
      </p>
    </ExtrasPage>
  );
}
