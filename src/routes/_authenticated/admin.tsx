import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, RefreshCw, BellRing, Upload, Gift } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useBets, useMemberMap, useMembers, useBonusCredits, bonusFor } from "@/hooks/useClubData";
import { formatKickoff, money, odds } from "@/lib/club";
import { settleNow, sendBudgetReminders } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Maryboys Punters Club" },
      { name: "description", content: "Club admin tools: settle bets that need a manual result, run reminders and log bets for members." },
      { property: "og:title", content: "Admin — Maryboys Punters Club" },
      { property: "og:description", content: "Settle bets and manage the club roster." },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const bets = useBets();
  const { map } = useMemberMap();
  const members = useMembers();
  const runSettle = useServerFn(settleNow);
  const runReminders = useServerFn(sendBudgetReminders);
  const [busy, setBusy] = useState<string | null>(null);
  const bonuses = useBonusCredits();
  const [bonusFor_, setBonusFor] = useState<string | null>(null);

  if (!isAdmin) {
    return (
      <AppShell title="Admin">
        <p className="py-16 text-center text-sm text-muted-foreground">
          This area is for club admins only.
        </p>
      </AppShell>
    );
  }

  const pending = (bets.data ?? []).filter((bet) => bet.status === "pending");
  /** Anything a member flagged, or the auto-settler couldn't grade, jumps the queue. */
  const queue = [...pending].sort(
    (a, b) => Number(b.needs_admin) - Number(a.needs_admin),
  );
  const flaggedCount = pending.filter((bet) => bet.needs_admin).length;

  async function saveDetails(
    betId: string,
    changes: {
      sport?: string | null;
      competition?: string | null;
      event_name?: string | null;
      selection?: string;
      stake?: number;
      odds?: number;
      potential_return?: number | null;
      event_start?: string | null;
      bet_type?: string;
      needs_admin?: boolean;
      settlement_note?: string | null;
    },
  ) {
    setBusy(`edit-${betId}`);
    try {
      const { error } = await supabase.from("bets").update(changes).eq("id", betId);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["bets"] });
      toast.success("Bet details updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update that bet.");
    } finally {
      setBusy(null);
    }
  }


  async function settle(betId: string, status: "won" | "lost" | "void", stake: number, price: number) {
    setBusy(betId + status);
    try {
      const actual = status === "won" ? Number((stake * price).toFixed(2)) : status === "void" ? stake : 0;
      const { error } = await supabase
        .from("bets")
        .update({
          status,
          actual_return: actual,
          settled_at: new Date().toISOString(),
          settlement_source: "admin",
          needs_admin: false,
        })
        .eq("id", betId);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["bets"] });
      toast.success(`Marked ${status}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't settle that bet.");
    } finally {
      setBusy(null);
    }
  }

  /** Hand a member extra dollars on top of their $40, good for 30 days. */
  async function giveBonus(profileId: string, amount: number) {
    setBusy(`bonus-${profileId}`);
    try {
      const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const { error } = await supabase
        .from("bonus_credits")
        .insert({ user_id: profileId, amount, expires_at: expires, note: `${money(amount)} bonus bet` });
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["bonus-credits"] });
      setBonusFor(null);
      toast.success(`${money(amount)} bonus added — 30 days to use it.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't add that bonus.");
    } finally {
      setBusy(null);
    }
  }

  async function removeBonus(id: string) {
    const { error } = await supabase.from("bonus_credits").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["bonus-credits"] });
    toast.success("Bonus removed.");
  }

  async function runJob(kind: "settle" | "reminders") {
    setBusy(kind);
    try {
      if (kind === "settle") {
        const summary = await runSettle({ data: undefined });
        await queryClient.invalidateQueries({ queryKey: ["bets"] });
        toast.success(`Checked ${summary.checked}, settled ${summary.settled}, flagged ${summary.flagged}.`);
      } else {
        const summary = await runReminders({ data: undefined });
        toast.success(`Sent ${summary.reminders} reminders.`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That job didn't run.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell title="Admin">
      <div className="mb-6 grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={() => runJob("settle")} disabled={busy === "settle"}>
          {busy === "settle" ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
          Auto-settle
        </Button>
        <Button variant="outline" onClick={() => runJob("reminders")} disabled={busy === "reminders"}>
          {busy === "reminders" ? <Loader2 className="size-4 animate-spin" /> : <BellRing className="size-4" />}
          Send reminders
        </Button>
      </div>

      <section className="mb-8">
        <h2 className="mb-1 font-display text-2xl tracking-wide">Bets to settle ({queue.length})</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          {flaggedCount
            ? `${flaggedCount} flagged as needing a look — they're at the top.`
            : "Nothing flagged. Tap a bet to fix its details."}
        </p>
        {queue.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing waiting on a result.</p>
        ) : null}
        <div className="space-y-2">
          {queue.map((bet) => (
            <div
              key={bet.id}
              className={`rounded-xl border bg-card p-3 ${bet.needs_admin ? "border-warning/60" : "border-border"}`}
            >
              <p className="text-xs text-muted-foreground">
                {map.get(bet.user_id)?.display_name ?? "Member"} · {formatKickoff(bet.event_start)}
              </p>
              <p className="mt-0.5 font-medium">{bet.selection}</p>
              <p className="text-xs text-muted-foreground">
                {money(Number(bet.stake))} @ {odds(Number(bet.odds))}
                {" · "}
                {[bet.sport, bet.competition, bet.event_name].filter(Boolean).join(" · ") || "no sport or event"}
              </p>
              {bet.needs_admin ? (
                <p className="mt-1 rounded-md bg-warning/10 px-2 py-1 text-xs text-warning">
                  Flagged{bet.settlement_note ? ` — ${bet.settlement_note}` : ""}
                </p>
              ) : bet.settlement_note ? (
                <p className="mt-1 text-xs text-muted-foreground">{bet.settlement_note}</p>
              ) : null}
              <BetFixer
                bet={bet}
                saving={busy === `edit-${bet.id}`}
                onSave={(changes) => void saveDetails(bet.id, changes)}
              />
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  disabled={busy === bet.id + "won"}
                  onClick={() => settle(bet.id, "won", Number(bet.stake), Number(bet.odds))}
                >
                  Won
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="flex-1"
                  disabled={busy === bet.id + "lost"}
                  onClick={() => settle(bet.id, "lost", Number(bet.stake), Number(bet.odds))}
                >
                  Lost
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  disabled={busy === bet.id + "void"}
                  onClick={() => settle(bet.id, "void", Number(bet.stake), Number(bet.odds))}
                >
                  Void
                </Button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-1 font-display text-2xl tracking-wide">Give a bonus bet</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Pick a Maryboy, pick an amount — it sits on top of their usual $40 and lasts 30 days.
        </p>
        <div className="space-y-2">
          {(members.data ?? []).map((profile) => {
            const live = bonusFor(bonuses.data, profile.id);
            const open = bonusFor_ === profile.id;
            return (
              <div key={profile.id} className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{profile.display_name}</p>
                    {live > 0 ? (
                      <p className="text-xs text-primary">{money(live)} bonus live</p>
                    ) : (
                      <p className="text-xs text-muted-foreground">No bonus running</p>
                    )}
                  </div>
                  <Button size="sm" variant={open ? "secondary" : "outline"} onClick={() => setBonusFor(open ? null : profile.id)}>
                    <Gift className="mr-1 size-4" />
                    {open ? "Close" : "Give bonus"}
                  </Button>
                </div>
                {open ? (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {[5, 10, 20, 30, 40, 50].map((amount) => (
                      <Button
                        key={amount}
                        size="sm"
                        variant="outline"
                        disabled={busy === `bonus-${profile.id}`}
                        onClick={() => void giveBonus(profile.id, amount)}
                      >
                        ${amount}
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>

        {(bonuses.data ?? []).filter((credit) => credit.expires_at > new Date().toISOString()).length ? (
          <div className="mt-3 rounded-xl border border-border bg-card p-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
              Live bonuses
            </p>
            <ul className="space-y-1.5 text-sm">
              {(bonuses.data ?? [])
                .filter((credit) => credit.expires_at > new Date().toISOString())
                .map((credit) => (
                  <li key={credit.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">
                      {map.get(credit.user_id)?.display_name ?? "Member"} · {money(Number(credit.amount))} ·
                      expires {new Date(credit.expires_at).toLocaleDateString("en-AU")}
                    </span>
                    <Button size="sm" variant="ghost" onClick={() => void removeBonus(credit.id)}>
                      Remove
                    </Button>
                  </li>
                ))}
            </ul>
          </div>
        ) : null}
      </section>

      <section>
        <h2 className="mb-1 font-display text-2xl tracking-wide">Log a bet for a Maryboy</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Pick a punter and upload their slip — it goes on in their name and against their kitty.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(members.data ?? []).map((profile) => (
            <Link
              key={profile.id}
              to="/new-bet"
              search={{ for: profile.id }}
              className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3 text-sm font-medium hover:border-primary/50"
            >
              <span className="truncate">{profile.display_name}</span>
              <Upload className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
