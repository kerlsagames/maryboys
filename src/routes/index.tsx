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

function Landing() {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && session) router.navigate({ to: "/live", replace: true });
  }, [loading, session, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-md text-center">
        <h1 className="font-display text-6xl leading-[0.9] tracking-wide text-primary sm:text-7xl">
          MARYBOYS
          <span className="block text-foreground">PUNTERS CLUB</span>
        </h1>
        <Button asChild size="lg" className="mt-10 w-full">
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
    </div>
  );
}
