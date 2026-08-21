import { Link, useRouter } from "@tanstack/react-router";
import {
  Crown,
  Dice5,
  History,
  MessageSquare,
  PlusCircle,
  Radio,
  Trophy,
  LogOut,
  Shield,
  Newspaper,
  Wallet,
} from "lucide-react";
import type { ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import logo from "@/assets/maryboys-logo.png.asset.json";

const NAV = [
  { to: "/live", label: "Live", icon: Radio },
  { to: "/leaderboard", label: "Ladder", icon: Trophy },
  { to: "/new-bet", label: "Add bet", icon: PlusCircle },
  { to: "/chat", label: "Chat", icon: MessageSquare },
  { to: "/history", label: "History", icon: History },
] as const;

export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { profile, isAdmin } = useAuth();
  const router = useRouter();

  async function signOut() {
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link to="/live" className="shrink-0">
              <img src={logo.url} alt="Maryboys Punters Club" className="h-7 w-auto" />
              <h1 className="mt-0.5 truncate text-sm font-medium text-muted-foreground">{title}</h1>
            </Link>
            <Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5">
              <Link to="/feed">
                <Wallet className="size-4" />
                My month
              </Link>
            </Button>
          </div>
          <div className="flex items-center gap-1">
            <Button asChild variant="ghost" size="icon" aria-label="Champions">
              <Link to="/champions">
                <Crown className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label="Side bets">
              <Link to="/side-bets">
                <Dice5 className="size-4" />
              </Link>
            </Button>
            <Button asChild variant="ghost" size="icon" aria-label="Weekly write-ups">
              <Link to="/writeups">
                <Newspaper className="size-4" />
              </Link>
            </Button>
            {isAdmin ? (
              <Button asChild variant="ghost" size="icon" aria-label="Admin">
                <Link to="/admin">
                  <Shield className="size-4" />
                </Link>
              </Button>
            ) : null}
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {profile?.display_name ?? ""}
            </span>
            <Button variant="ghost" size="icon" aria-label="Sign out" onClick={signOut}>
              <LogOut className="size-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex flex-1 flex-col items-center gap-1 py-3 text-[11px] font-medium text-muted-foreground transition-colors data-[status=active]:text-primary"
              activeProps={{ "data-status": "active" }}
            >
              <Icon className="size-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
