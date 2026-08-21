import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { Trophy, Camera, Wallet, MessageSquare } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Maryboys Punters Club — Members Only" },
      {
        name: "description",
        content:
          "The Maryboys punters club app: log every bet from a slip screenshot, track the $40 monthly kitty, watch the ladder and 15 years of club history.",
      },
      { property: "og:title", content: "Maryboys Punters Club — Members Only" },
      {
        property: "og:description",
        content: "Log bets, track budgets, climb the ladder. Twelve members, one club.",
      },
    ],
  }),
  component: Landing,
});

const FEATURES = [
  { icon: Camera, title: "Snap your slip", body: "Upload the Ladbrokes bet slip and the app reads the details for you." },
  { icon: Trophy, title: "Club ladder", body: "Profit, strike rate and ROI for all twelve members, updated as bets settle." },
  { icon: Wallet, title: "$40 a month", body: "Everyone's monthly kitty tracked, with reminders while there's cash left." },
  { icon: MessageSquare, title: "Club chat", body: "Live banter alongside every bet the boys have on." },
];

function Landing() {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && session) router.navigate({ to: "/feed" });
  }, [loading, session, router]);

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5 py-14">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">Members only</p>
        <h1 className="mt-3 font-display text-6xl leading-[0.9] tracking-wide text-primary sm:text-7xl">
          MARYBOYS
          <span className="block text-foreground">PUNTERS CLUB</span>
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          Twelve mates, forty bucks a month each, and fifteen years of arguing about it. Log your bets,
          watch the ladder and keep the club honest.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link to="/auth">Sign in to the club</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link to="/auth" search={{ mode: "signup" }}>
              Create my member account
            </Link>
          </Button>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-xl border border-border bg-card p-5">
              <Icon className="size-5 text-primary" />
              <h2 className="mt-3 font-display text-2xl tracking-wide">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
