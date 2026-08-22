import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { emailForUsername, padPassword } from "@/lib/members";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import logo from "@/assets/maryboys-logo.png.asset.json";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Member sign in — Maryboys Punters Club" },
      {
        name: "description",
        content: "Maryboys members sign in with their club name and password to log bets, check the ladder and track the monthly kitty.",
      },
      { property: "og:title", content: "Member sign in — Maryboys Punters Club" },
      { property: "og:description", content: "Club members only. Sign in to log bets and see the ladder." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const router = useRouter();
  const { session, loading } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && session) router.navigate({ to: "/live" });
  }, [loading, session, router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailForUsername(username),
        password: padPassword(password),
      });
      if (error) throw new Error("That name and password combo doesn't match. Check your spelling.");
      router.navigate({ to: "/live" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign you in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-sm">
        <Link to="/" className="block">
          <img src={logo.url} alt="Maryboys Punters Club" className="h-10 w-auto" />
        </Link>
        <h1 className="mt-4 text-2xl font-semibold">Members only</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Use your club name and the password the boys gave you. Everything you do shows up in your name.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">Club name</Label>
            <Input
              id="username"
              autoComplete="username"
              autoCapitalize="characters"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="e.g. TUCKA"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Hang on…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-xs text-muted-foreground">
          Just having a look? Sign in with <span className="font-medium text-foreground">guest</span> / <span className="font-medium text-foreground">guest</span> — read-only, no betting.
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          Twelve accounts, already set up — there's no sign-up. Lost your password? Ask Kerls, Ash or Aram.
        </p>
      </div>
    </div>
  );
}
