import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Crown, Gavel, Loader2, ScrollText, Trash2, TriangleAlert } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { useBets, useClubSettings, useMembers } from "@/hooks/useClubData";
import { useRoster, CURRENT_SEASON } from "@/hooks/useSeasonData";
import { PENALTY_STEWARD_ID, useSuperPenalties } from "@/hooks/useSuperPenalties";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { money, spendOf, teamStyle } from "@/lib/club";
import { ALL_PENALTY_SEASONS, ALL_TIME_PENALTIES } from "@/lib/historicalPenalties";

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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
  const [isSuper, setIsSuper] = useState(false);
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
      inner.set(slot, (inner.get(slot) ?? 0) + spendOf(bet));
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

  /** Super penalty ladder for the current season — worst offender up top. */
  const superRows = useMemo(() => {
    const byKey = new Map<string, typeof supers.data>();
    for (const penalty of supers.data ?? []) {
      const list = byKey.get(penalty.member_key) ?? [];
      list.push(penalty);
      byKey.set(penalty.member_key, list);
    }
    return (roster.data ?? [])
      .filter((member) => member.team !== "Alumni")
      .map((member) => {
        const list = byKey.get(member.member_key) ?? [];
        return { ...member, count: list.length, list };
      })
      .sort((a, b) => b.count - a.count || a.display_name.localeCompare(b.display_name));
  }, [roster.data, supers.data]);

  /** Flat, newest-first rundown of every penalty booked this season. */
  const penaltyLog = useMemo(() => {
    const nameByKey = new Map(
      (roster.data ?? []).map((member) => [member.member_key, member] as const),
    );
    return (supers.data ?? []).map((penalty) => {
      const member = nameByKey.get(penalty.member_key);
      return {
        ...penalty,
        display_name: member?.display_name ?? penalty.member_key,
        team: member?.team ?? "",
      };
    });
  }, [roster.data, supers.data]);

  const superTotal = superRows.reduce((sum, row) => sum + row.count, 0);
  const worst = superRows[0];
  const clean = superRows.filter((row) => row.count === 0).length;
  const maxCount = Math.max(1, worst?.count ?? 1);

  /** History leaderboard = 2013–2023 records plus everything logged live this season. */
  const allTimeRows = useMemo(() => {
    const live = new Map<string, number>();
    for (const member of roster.data ?? []) {
      const booked = (supers.data ?? []).filter((p) => p.member_key === member.member_key).length;
      const missed = rows.find((row) => row.member_key === member.member_key)?.penalties ?? 0;
      const total = booked + missed;
      if (total > 0) live.set(member.display_name, total);
    }
    const merged = new Map<string, { member: string; count: number; live: number }>();
    for (const row of ALL_TIME_PENALTIES) {
      merged.set(row.member, { member: row.member, count: row.count, live: 0 });
    }
    for (const [name, count] of live) {
      const existing = merged.get(name);
      if (existing) {
        existing.count += count;
        existing.live = count;
      } else {
        merged.set(name, { member: name, count, live: count });
      }
    }
    return [...merged.values()].sort((a, b) => b.count - a.count || a.member.localeCompare(b.member));
  }, [roster.data, supers.data, rows]);


  async function addPenalty() {
    if (!target) return;
    setBusy("add");
    try {
      const { error } = await supabase.from("club_penalties").insert({
        member_key: target,
        season_year: CURRENT_SEASON,
        reason: reason.trim() || null,
        is_super: isSuper,
        created_by: userId,
      });
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["club-penalties"] });
      setReason("");
      setIsSuper(false);
      toast.success(isSuper ? "Super penalty recorded." : "Penalty recorded.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't record that penalty.");
    } finally {
      setBusy(null);
    }
  }

  async function removePenalty(id: string) {
    setBusy(id);
    try {
      const { error } = await supabase.from("club_penalties").delete().eq("id", id);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["club-penalties"] });
      toast.success("Penalty wiped.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove that penalty.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell title="Penalties">
      <h1 className="font-display text-3xl tracking-wide">Penalties</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Everyone has to put {money(allowance)} through each month. Don't get it on and the month closes as a penalty.
      </p>

      <Tabs defaultValue="current" className="mt-5">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="current">Current</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        <TabsContent value="current" className="mt-4">
      <section className="overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-primary/10 via-card to-card">
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
          <div>
            <p className="flex items-center gap-1.5 font-display text-2xl tracking-wide">
              <Gavel className="size-5 text-primary" />
              Penalties leaderboard
            </p>
            <p className="text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
              Season {CURRENT_SEASON} · {superTotal} handed out
            </p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Squeaky clean</p>
            <p className="font-display text-xl tracking-wide text-success">
              {clean}/{superRows.length}
            </p>
          </div>
        </div>

        <ol className="divide-y divide-border/60">
          {superRows.map((row, index) => {
            const style = teamStyle(row.team);
            const open = expanded === row.member_key;
            const leader = row.count > 0 && row.count === maxCount;
            const supersCount = row.list.filter((penalty) => penalty.is_super).length;
            return (
              <li key={row.member_key}>
                <button
                  type="button"
                  onClick={() => setExpanded(open ? null : row.member_key)}
                  className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition ${
                    leader ? "bg-destructive/10" : ""
                  }`}
                >
                  <span
                    className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      leader
                        ? "bg-danger-ink text-background"
                        : "bg-muted text-foreground"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`flex flex-wrap items-center gap-1.5 font-display text-lg tracking-wide ${style.text}`}>
                      {row.display_name}
                      {leader ? <Crown className="size-4 text-danger-ink" /> : null}
                      {supersCount > 0 ? (
                        <span className="rounded-full border border-danger-ink/60 bg-destructive/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-danger-ink">
                          ⚡ Super ×{supersCount}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <span
                        className={`block h-full rounded-full ${row.count > 0 ? "bg-danger-ink" : "bg-success/60"}`}
                        style={{ width: `${Math.max((row.count / maxCount) * 100, row.count > 0 ? 12 : 4)}%` }}
                      />
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-lg border px-3 py-1 font-display text-xl tracking-wide ${
                      row.count > 0
                        ? "border-danger-ink/50 bg-destructive/20 text-danger-ink"
                        : "border-success/50 bg-success/15 text-success"
                    }`}
                  >
                    {row.count}
                  </span>
                </button>

                {open ? (
                  <div className="border-t border-border/60 bg-background/40 px-4 py-2">
                    {row.list.length === 0 ? (
                      <p className="py-1 text-xs text-muted-foreground">Clean sheet. For now.</p>
                    ) : (
                      <ul className="divide-y divide-border/50">
                         {row.list.map((penalty) => (
                          <li key={penalty.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                            <div className="min-w-0">
                              <p className="truncate">
                                {penalty.is_super ? (
                                  <span className="mr-1.5 font-bold text-danger-ink">⚡ SUPER</span>
                                ) : null}
                                {penalty.reason ?? "No reason given"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(`${penalty.occurred_on}T00:00:00`).toLocaleDateString("en-AU", {
                                  day: "numeric",
                                  month: "short",
                                })}
                              </p>
                            </div>
                            {canSteward ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 text-muted-foreground"
                                disabled={busy === penalty.id}
                                onClick={() => removePenalty(penalty.id)}
                                aria-label="Remove penalty"
                              >
                                {busy === penalty.id ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <Trash2 className="size-4" />
                                )}
                              </Button>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mt-4 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
          <p className="flex items-center gap-1.5 font-display text-xl tracking-wide">
            <ScrollText className="size-4 text-primary" />
            The rundown
          </p>
          <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Season {CURRENT_SEASON}
          </p>
        </div>
        {penaltyLog.length === 0 ? (
          <p className="px-4 py-4 text-sm text-muted-foreground">
            Nothing on the book yet. Enjoy it while it lasts.
          </p>
        ) : (
          <ul className="divide-y divide-border/60">
            {penaltyLog.map((penalty) => {
              const style = teamStyle(penalty.team);
              return (
                <li key={penalty.id} className="flex items-start gap-3 px-4 py-3">
                  <span className="w-14 shrink-0 pt-0.5 text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
                    {new Date(`${penalty.occurred_on}T00:00:00`).toLocaleDateString("en-AU", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`font-display text-lg tracking-wide ${style.text}`}>
                      {penalty.display_name}
                    </span>
                    {penalty.is_super ? (
                      <span className="ml-1.5 rounded-full border border-danger-ink/60 bg-destructive/25 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-danger-ink">
                        ⚡ Super
                      </span>
                    ) : null}
                    <span className="block text-sm text-muted-foreground">
                      {penalty.reason ?? "No reason given"}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>


      {canSteward ? (
        <section className="mt-4">
          <Button
            variant={openBook ? "secondary" : "default"}
            className="w-full"
            onClick={() => setOpenBook((value) => !value)}
          >
            <Gavel className="mr-2 size-4" />
            Add penalty
          </Button>

          {openBook ? (
            <div className="mt-3 rounded-2xl border border-border bg-card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Who's copping it
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {superRows.map((row) => (
                  <button
                    key={row.member_key}
                    type="button"
                    onClick={() => setTarget(row.member_key)}
                    className={`rounded-full border px-3 py-1.5 text-sm transition ${
                      target === row.member_key
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-background text-foreground"
                    }`}
                  >
                    {row.display_name}
                  </button>
                ))}
              </div>

              <label className="mt-3 block text-xs text-muted-foreground">
                Reason
                 <Textarea
                  className="mt-1"
                  rows={3}
                  placeholder="What did they do?"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              </label>

              <button
                type="button"
                onClick={() => setIsSuper((value) => !value)}
                aria-pressed={isSuper}
                className={`mt-3 w-full rounded-lg border px-3 py-2 text-sm font-semibold transition ${
                  isSuper
                    ? "border-danger-ink/60 bg-destructive/20 text-danger-ink"
                    : "border-border bg-background text-muted-foreground"
                }`}
              >
                ⚡ {isSuper ? "Super penalty" : "Mark as a super penalty"}
              </button>

              <Button className="mt-3 w-full" disabled={!target || busy === "add"} onClick={addPenalty}>
                {busy === "add" ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                Give penalty
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}


      {currentMonth ? (
        <section className="mt-4 rounded-2xl border border-danger-ink/40 bg-destructive/10 p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-danger-ink">
            <TriangleAlert className="size-4" />
            {currentMonth.label} · still short
          </p>
          {atRisk.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Everyone's kitty is through. No penalties coming.</p>
          ) : (
            <ul className="mt-2 space-y-1">
              {atRisk.map((row) => (
                <li key={row.member_key} className="flex items-center justify-between text-sm">
                  <span className="font-medium">{row.display_name}</span>
                  <span className="font-semibold text-danger-ink">{money(row.perMonth[0]!.short)} to go</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

        </TabsContent>
        <TabsContent value="history" className="mt-4 space-y-5">
          <section>
            <h2 className="font-display text-2xl tracking-wide">All-time penalty leaderboard</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Every recorded penalty from 2013–14 to 2023, plus this season's live tally.
            </p>
            <ol className="mt-3 overflow-hidden rounded-xl border border-border bg-card">
              {allTimeRows.map((row, index) => {
                const top = allTimeRows[0]?.count ?? 1;
                return (
                  <li
                    key={row.member}
                    className={`relative flex items-center gap-3 border-b border-border/60 px-3 py-2.5 last:border-b-0 ${
                      index === 0 ? "bg-destructive/10" : ""
                    }`}
                  >
                    <span
                      className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                        index === 0 ? "bg-danger-ink text-background" : "bg-muted text-foreground"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 font-display text-lg tracking-wide">
                        {row.member}
                        {index === 0 ? <Crown className="size-4 text-danger-ink" /> : null}
                      </span>
                      <span className="mt-1 block h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-danger-ink"
                          style={{ width: `${Math.max((row.count / Math.max(top, 1)) * 100, row.count > 0 ? 8 : 2)}%` }}
                        />
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <strong className="font-display text-xl tracking-wide text-danger-ink">{row.count}</strong>
                      {row.live > 0 ? (
                        <span className="block text-[10px] uppercase tracking-[0.14em] text-primary">
                          +{row.live} in 2026
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
          <section>
            <h2 className="font-display text-2xl tracking-wide">Season tallies</h2>
            <p className="mt-1 text-xs text-muted-foreground">Recorded penalties from 2013–14 through to 2023.</p>

            <div className="mt-3 space-y-3">
              {ALL_PENALTY_SEASONS.map((season) => {
                const ranked = Object.entries(season.counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
                const total = ranked.reduce((sum, [, count]) => sum + count, 0);
                return (
                  <article key={season.season} className="overflow-hidden rounded-xl border border-border bg-card">
                    <div className="flex items-center justify-between border-b border-border px-3 py-2">
                      <h3 className="font-display text-xl tracking-wide">{season.season}</h3>
                      <span className="text-xs text-muted-foreground">{total} total</span>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 px-3 py-2 sm:grid-cols-4">
                      {ranked.map(([member, count]) => (
                        <div key={member} className="flex items-center justify-between border-b border-border/50 py-1.5 text-sm">
                          <span>{member}</span><strong className={count > 0 ? "text-danger-ink" : "text-muted-foreground"}>{count}</strong>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </TabsContent>
      </Tabs>
    </AppShell>
  );
}
