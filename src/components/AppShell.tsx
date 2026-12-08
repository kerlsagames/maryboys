import { Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import {
  History,
  Menu,
  MessageSquare,
  PlusCircle,
  Radio,
  Trophy,
  LogOut,
  Shield,
  Wallet,
  TriangleAlert,
  Newspaper,
  PartyPopper,
  Camera,
} from "lucide-react";
import type { ReactNode } from "react";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useRecordAppOpen } from "@/hooks/useAppOpens";
import { useClubNotifications } from "@/hooks/useClubNotifications";
import { NotificationBell } from "@/components/NotificationBell";
import { BetBeggarGate } from "@/components/BetBeggarGate";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import logo from "@/assets/maryboys-logo.png.asset.json";

const NAV = [
  { to: "/live", label: "Live", icon: Radio },
  { to: "/leaderboard", label: "Ladder", icon: Trophy },
  { to: "/new-bet", label: "Add bet", icon: PlusCircle },
  { to: "/payments", label: "Payments", icon: Wallet },
  { to: "/history", label: "History", icon: History },
] as const;

const MENU = [
  { to: "/chat", label: "Chat", icon: MessageSquare, hint: "Club chat, gifs and reactions" },
  { to: "/feed", label: "My month", icon: Wallet, hint: "Your kitty and your live bets" },
  { to: "/penalties", label: "Penalties", icon: TriangleAlert, hint: "Who missed their $40" },
  { to: "/bet-beggar", label: "Bet beggar", icon: Camera, hint: "Your photo job, if you've got one" },
  { to: "/writeups", label: "Weekly write-ups", icon: Newspaper, hint: "The week that was" },
  { to: "/extras", label: "Extras", icon: PartyPopper, hint: "Shirt awards, trips and nonsense" },
] as const;


export function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { profile, isAdmin, userId, isGuest } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useClubNotifications();
  useRecordAppOpen(userId);


  async function signOut() {
    setOpen(false);
    await supabase.auth.signOut();
    router.navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-20 border-b border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link to="/live" className="flex min-w-0 flex-col">
            <img src={logo.url} alt="Maryboys Punters Club" className="h-7 w-auto self-start -ml-1" />
            <span className="mt-0.5 truncate text-xs font-medium text-muted-foreground">{title}</span>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="shrink-0 gap-1.5">
                  <Menu className="size-4" />
                  Menu
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[280px] p-0">
                <SheetHeader className="px-5 pt-5 text-left">
                  <SheetTitle className="font-display text-2xl tracking-wide">
                    {isGuest ? "Guest" : profile?.display_name ?? "Maryboys"}
                  </SheetTitle>
                  {isGuest ? (
                    <span className="text-xs text-muted-foreground">
                      Look around only — betting, chat and uploads are off.
                    </span>
                  ) : null}
                </SheetHeader>
                <nav className="mt-2 flex flex-col p-2">
                  {MENU.map(({ to, label, icon: Icon, hint }) => (
                    <Link
                      key={to}
                      to={to}
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted"
                    >
                      <Icon className="mt-0.5 size-4 text-primary" />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{label}</span>
                        <span className="block text-xs text-muted-foreground">{hint}</span>
                      </span>
                    </Link>
                  ))}
                  {isAdmin ? (
                    <Link
                      to="/admin"
                      onClick={() => setOpen(false)}
                      className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-muted"
                    >
                      <Shield className="mt-0.5 size-4 text-primary" />
                      <span>
                        <span className="block text-sm font-medium">Admin</span>
                        <span className="block text-xs text-muted-foreground">Settle bets and club settings</span>
                      </span>
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </button>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-5">{children}</main>
      <BetBeggarGate />

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl">
          {NAV.filter(({ to }) => !(isGuest && to === "/new-bet")).map(({ to, label, icon: Icon }) => (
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
