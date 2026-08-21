import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Crown, Gavel, Loader2, Trash2, TriangleAlert } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { useBets, useClubSettings, useMembers } from "@/hooks/useClubData";
import { useRoster, CURRENT_SEASON } from "@/hooks/useSeasonData";
import { PENALTY_STEWARD_ID, useSuperPenalties } from "@/hooks/useSuperPenalties";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { money, teamStyle } from "@/lib/club";

/** The month the club started logging bets in the app — penalties count from here. */
const TRACKING_FROM = { year: 2026, month: 8 };


export const Route = createFileRoute("/_authenticated/penalties")({
  head: () => ({
    meta: [
      { title: "Penalties — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Who hasn't put their $40 through for the month. Maryboys penalty tracker, month by month, with the shortfall for each punter.",
      },
      { property: "og:title", content: "Penalties — Maryboys Punters Club" },
      { property: "og:description", content: "Miss your $40 for the month and it lands here." },
    ],
  }),
  component: Penalties,
});

function Penalties() {
  const roster = useRoster();
  const members = useMembers();
  const bets = useBets();
  const settings = useClubSettings();
  const { userId, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const supers = useSuperPenalties(CURRENT_SEASON);

  const canSteward = isAdmin || userId === PENALTY_STEWARD_ID;
  const [openBook, setOpenBook] = useState(false);
  const [target, setTarget] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  const allowance = Number(settings.data?.monthly_allowance ?? 40);


  const months = useMemo(() => {
    const now = new Date();
    const list: { year: number; month: number; label: string; closed: boolean }[] = [];
    let year = TRACKING_FROM.year;
    let month = TRACKING_FROM.month;
    while (year < now.getFullYear() || (year === now.getFullYear() && month <= now.getMonth() + 1)) {
      list.push({
        year,
        month,
        label: new Date(year, month - 1, 1).toLocaleDateString("en-AU", { month: "long", year: "numeric" }),
        closed: !(year === now.getFullYear() && month === now.getMonth() + 1),
      });
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
    return list.reverse();
  }, []);

  const keyByUser = useMemo(() => {
    const map = new Map<string, string>();
    for (const profile of members.data ?? []) {
      if (profile.member_key) map.set(profile.id, profile.member_key);
    }
    return map;
  }, [members.data]);

  /** member_key -> "YYYY-M" -> stake spent */
  const spend = useMemo(() => {
    const map = new Map<string, Map<string, number>>();
    for (const bet of bets.data ?? []) {
      const key = keyByUser.get(bet.user_id);
      if (!key) continue;
      const placed = new Date(bet.placed_at);
      const slot = `${placed.getFullYear()}-${placed.getMonth() + 1}`;
      const inner = map.get(key) ?? new Map<string, number>();
      inner.set(slot, (inner.get(slot) ?? 0) + Number(bet.stake));
      map.set(key, inner);
    }
    return map;
  }, [bets.data, keyByUser]);

  const rows = useMemo(() => {
    return (roster.data ?? [])
      .filter((member) => member.team !== "Alumni")
      .map((member) => {
        const perMonth = months.map((month) => {
          const spent = spend.get(member.member_key)?.get(`${month.year}-${month.month}`) ?? 0;
          const short = Math.max(allowance - spent, 0);
          return { ...month, spent, short, penalty: month.closed && short > 0 };
        });
        return {
          ...member,
          perMonth,
          penalties: perMonth.filter((month) => month.penalty).length,
          owing: perMonth.reduce((sum, month) => sum + (month.penalty ? month.short : 0), 0),
        };
      })
      .sort((a, b) => b.penalties - a.penalties || a.display_name.localeCompare(b.display_name));
  }, [roster.data, months, spend, allowance]);

  const currentMonth = months[0];
  const atRisk = rows.filter((row) => row.perMonth[0] && row.perMonth[0].short > 0);

  return (
    <AppShell title="Penalties">
      <h1 className="font-display text-3xl tracking-wide">Penalties</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Everyone has to put {money(allowance)} through each month. Don't get it on and the month closes as a penalty.
      </p>

      {currentMonth ? (
        <section className="mt-4 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-destructive">
            <TriangleAlert className="size-3.5" />
            {currentMonth.label} · still short
          </p>
          {atRisk.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Everyone's kitty is through. No penalties coming.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {atRisk.map((row) => (
                <li key={row.member_key} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{row.display_name}</span>
                  <span className="text-destructive">{money(row.perMonth[0]!.short)} to go</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <div className="mt-5 space-y-2">
        {rows.map((row) => (
          <article key={row.member_key} className="rounded-xl border border-border bg-card p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="font-display text-xl tracking-wide">{row.display_name}</p>
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-medium ${
                  row.penalties > 0
                    ? "border-destructive/40 bg-destructive/15 text-destructive"
                    : "border-success/40 bg-success/10 text-success"
                }`}
              >
                {row.penalties} {row.penalties === 1 ? "penalty" : "penalties"}
                {row.owing > 0 ? ` · ${money(row.owing)} short` : ""}
              </span>
            </div>
            <div className="mt-3 flex gap-1 overflow-x-auto pb-1">
              {[...row.perMonth].reverse().map((month) => (
                <div
                  key={`${month.year}-${month.month}`}
                  className={`min-w-[64px] shrink-0 rounded-md border px-1.5 py-1 text-center ${
                    month.penalty
                      ? "border-destructive/40 bg-destructive/10"
                      : month.closed
                        ? "border-success/30 bg-success/5"
                        : "border-border bg-background"
                  }`}
                >
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(month.year, month.month - 1, 1).toLocaleDateString("en-AU", { month: "short" })}
                  </p>
                  <p className="text-[11px] font-medium">{money(month.spent)}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}
