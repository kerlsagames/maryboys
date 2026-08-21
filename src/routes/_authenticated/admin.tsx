import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, RefreshCw, BellRing } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useBets, useMemberMap, useMembers } from "@/hooks/useClubData";
import { useRoster } from "@/hooks/useSeasonData";
import { formatKickoff, money, odds } from "@/lib/club";
import { settleNow, sendBudgetReminders } from "@/lib/admin.functions";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Maryboys Punters Club" },
      { name: "description", content: "Club admin tools: settle bets that need a manual result, run reminders and link member accounts to the ladder." },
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
  const roster = useRoster();
  const runSettle = useServerFn(settleNow);
  const runReminders = useServerFn(sendBudgetReminders);
  const [busy, setBusy] = useState<string | null>(null);

  if (!isAdmin) {
    return (
      <AppShell title="Admin">
        <p className="py-16 text-center text-sm text-muted-foreground">
          This area is for club admins only.
        </p>
      </AppShell>
    );
  }

  const queue = (bets.data ?? []).filter((bet) => bet.status === "pending");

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

  async function linkMember(profileId: string, memberKey: string) {
    const member = (roster.data ?? []).find((row) => row.member_key === memberKey);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ member_key: memberKey, team: member?.team ?? null })
        .eq("id", profileId);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["members"] });
      toast.success("Account linked to the ladder.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't link that account.");
    }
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
        <h2 className="mb-3 font-display text-2xl tracking-wide">Bets to settle ({queue.length})</h2>
        {queue.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing waiting on a result.</p>
        ) : null}
        <div className="space-y-2">
          {queue.map((bet) => (
            <div key={bet.id} className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">
                {map.get(bet.user_id)?.display_name ?? "Member"} · {formatKickoff(bet.event_start)}
              </p>
              <p className="mt-0.5 font-medium">{bet.selection}</p>
              <p className="text-xs text-muted-foreground">
                {money(Number(bet.stake))} @ {odds(Number(bet.odds))}
                {bet.needs_admin ? " · needs a manual result" : ""}
                {bet.settlement_note ? ` · ${bet.settlement_note}` : ""}
              </p>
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

      <section>
        <h2 className="mb-1 font-display text-2xl tracking-wide">Link accounts to the ladder</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Match each sign-up to their club nickname so their new bets roll into the season stats.
        </p>
        <div className="space-y-2">
          {(members.data ?? []).map((profile) => (
            <div
              key={profile.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
            >
              <div className="min-w-0">
                <p className="truncate font-medium">{profile.display_name}</p>
                <p className="text-xs text-muted-foreground">{profile.team ?? "No team yet"}</p>
              </div>
              <Select
                {...(profile.member_key ? { value: profile.member_key } : {})}
                onValueChange={(value) => linkMember(profile.id, value)}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Pick nickname" />
                </SelectTrigger>
                <SelectContent>
                  {(roster.data ?? []).map((member) => (
                    <SelectItem key={member.member_key} value={member.member_key}>
                      {member.display_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      </section>
    </AppShell>
  );
}
