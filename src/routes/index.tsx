import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { InstallPrompt } from "@/components/InstallPrompt";
import logo from "@/assets/maryboys-logo.png.asset.json";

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
        <img src={logo.url} alt="Maryboys Punters Club" className="mx-auto w-full max-w-sm" />
        <h1 className="mt-2 font-display text-3xl tracking-[0.3em] text-foreground">PUNTERS CLUB</h1>
        <Button asChild size="lg" className="mt-10 w-full">
          <Link to="/auth">Sign in</Link>
        </Button>
      </div>
      <InstallPrompt />
    </div>
  );
}
