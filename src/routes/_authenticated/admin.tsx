import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, RefreshCw, BellRing, Upload, Gift, Pencil, Trash2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useBets, useMemberMap, useMembers, useBonusCredits, bonusFor } from "@/hooks/useClubData";
import { useAppOpens, formatTimeSpent } from "@/hooks/useAppOpens";
import { formatKickoff, money, odds } from "@/lib/club";
import { settleNow, sendBudgetReminders } from "@/lib/admin.functions";
import { pushBetWon } from "@/lib/push.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
  const notifyWin = useServerFn(pushBetWon);
  const [busy, setBusy] = useState<string | null>(null);
  const bonuses = useBonusCredits();
  const opens = useAppOpens(isAdmin);
  const [bonusFor_, setBonusFor] = useState<string | null>(null);
  const [spendFor, setSpendFor] = useState<string | null>(null);
  const season = new Date().getFullYear();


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
  const seasonStart = new Date(season, 0, 1).toISOString();
  const seasonEnd = new Date(season + 1, 0, 1).toISOString();
  const seasonBets = (bets.data ?? []).filter(
    (bet) => bet.placed_at >= seasonStart && bet.placed_at < seasonEnd,
  );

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
      if (status === "won") {
        try {
          await notifyWin({ data: { betId } });
        } catch {
          // Alert failures shouldn't block the settlement.
        }
      }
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

  /** Manual override: fix or wipe a stake so a member's season spend is right. */
  async function setStake(betId: string, stake: number, price: number) {
    setBusy(`stake-${betId}`);
    try {
      const { error } = await supabase
        .from("bets")
        .update({
          stake,
          ...(price > 0 ? { potential_return: Number((stake * price).toFixed(2)) } : {}),
        })
        .eq("id", betId);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["bets"] });
      toast.success("Stake updated — their spend has moved.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't change that stake.");
    } finally {
      setBusy(null);
    }
  }

  async function deleteBet(betId: string) {
    setBusy(`delete-${betId}`);
    try {
      const { error } = await supabase.from("bets").delete().eq("id", betId);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["bets"] });
      toast.success("Bet deleted — it's off their spend.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't delete that bet.");
    } finally {
      setBusy(null);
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

      <section className="mb-8">
        <h2 className="mb-1 font-display text-2xl tracking-wide">Season spend — manual override</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          What each Maryboy has staked in {season}. Open one to change a stake or delete a bet that shouldn't
          count — their spend, kitty and season totals all move with it.
        </p>
        <div className="space-y-2">
          {(members.data ?? []).map((profile) => {
            const theirs = seasonBets.filter((bet) => bet.user_id === profile.id);
            const total = theirs.reduce((sum, bet) => sum + Number(bet.stake), 0);
            const open = spendFor === profile.id;
            return (
              <div key={profile.id} className="rounded-xl border border-border bg-card p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{profile.display_name}</p>
                    <p className="text-xs text-muted-foreground">
                      {money(total)} staked · {theirs.length} bet{theirs.length === 1 ? "" : "s"}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={open ? "secondary" : "outline"}
                    onClick={() => setSpendFor(open ? null : profile.id)}
                  >
                    <Pencil className="mr-1 size-4" />
                    {open ? "Close" : "Adjust"}
                  </Button>
                </div>
                {open ? (
                  theirs.length === 0 ? (
                    <p className="mt-3 text-xs text-muted-foreground">No bets this season.</p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {theirs.map((bet) => (
                        <SpendRow
                          key={bet.id}
                          selection={bet.selection}
                          placedAt={bet.placed_at}
                          stake={Number(bet.stake)}
                          savingStake={busy === `stake-${bet.id}`}
                          deleting={busy === `delete-${bet.id}`}
                          onSave={(value) => void setStake(bet.id, value, Number(bet.odds))}
                          onDelete={() => void deleteBet(bet.id)}
                        />
                      ))}
                    </ul>
                  )
                ) : null}
              </div>
            );
          })}
        </div>
      </section>



      <section className="mb-8">
        <h2 className="mb-1 font-display text-2xl tracking-wide">App usage</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Times logged in, total time spent and last login for each Maryboy. Admins only — nobody else can see this.
        </p>
        {opens.isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (opens.data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground">No opens counted yet.</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
            {(opens.data ?? []).map((row, index) => (
              <li key={row.user_id} className="flex items-center gap-3 px-3 py-2.5">
                <span className="w-5 font-display text-lg leading-none text-muted-foreground">{index + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{map.get(row.user_id)?.display_name ?? "Member"}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatTimeSpent(row.total_seconds)} in the app · last login{" "}
                    {new Date(row.last_open_at).toLocaleString("en-AU", {
                      day: "numeric",
                      month: "short",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
                <span className="w-16 text-right font-display text-xl leading-none text-primary">
                  {row.opens}
                  <span className="block text-[10px] font-sans tracking-wide text-muted-foreground">logins</span>
                </span>
              </li>
            ))}
          </ul>
        )}

        {(members.data ?? []).some((profile) => !(opens.data ?? []).some((row) => row.user_id === profile.id)) ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Not opened since tracking started:{" "}
            {(members.data ?? [])
              .filter((profile) => !(opens.data ?? []).some((row) => row.user_id === profile.id))
              .map((profile) => profile.display_name)
              .join(", ")}
          </p>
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

type BetRow = { id: string } & Record<string, unknown>;
type BetChanges = {
  sport?: string | null;
  competition?: string | null;
  event_name?: string | null;
  selection?: string;
  stake?: number;
  odds?: number;
  potential_return?: number | null;
  event_start?: string | null;
  needs_admin?: boolean;
  settlement_note?: string | null;
};

/** Admin editor for a pending bet — fills in whatever the slip reader missed. */
function BetFixer({
  bet,
  saving,
  onSave,
}: {
  bet: BetRow;
  saving: boolean;
  onSave: (changes: BetChanges) => void;
}) {
  const [open, setOpen] = useState(false);
  const str = (key: string) => (bet[key] == null ? "" : String(bet[key]));
  const [form, setForm] = useState({
    selection: str("selection"),
    sport: str("sport"),
    competition: str("competition"),
    event_name: str("event_name"),
    stake: str("stake"),
    odds: str("odds"),
    event_start: toLocalInput(bet["event_start"] as string | null),
  });

  if (!open) {
    return (
      <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => setOpen(true)}>
        <Pencil className="mr-2 size-4" />
        Fix details
      </Button>
    );
  }

  function set(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function save() {
    const stake = Number(form.stake);
    const odds = Number(form.odds);
    onSave({
      selection: form.selection.trim() || "Bet slip",
      sport: form.sport.trim() || null,
      competition: form.competition.trim() || null,
      event_name: form.event_name.trim() || null,
      ...(stake > 0 ? { stake } : {}),
      ...(odds > 0 ? { odds } : {}),
      ...(stake > 0 && odds > 0 ? { potential_return: Number((stake * odds).toFixed(2)) } : {}),
      event_start: form.event_start ? new Date(form.event_start).toISOString() : null,
      needs_admin: false,
      settlement_note: null,
    });
    setOpen(false);
  }

  return (
    <div className="mt-3 space-y-2 rounded-lg border border-border p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <AdminField label="Selection" value={form.selection} onChange={(v) => set("selection", v)} />
        <AdminField label="Sport" value={form.sport} placeholder="AFL" onChange={(v) => set("sport", v)} />
        <AdminField
          label="Competition"
          value={form.competition}
          placeholder="AFL Brownlow 2026"
          onChange={(v) => set("competition", v)}
        />
        <AdminField label="Event" value={form.event_name} onChange={(v) => set("event_name", v)} />
        <AdminField label="Stake ($)" type="number" value={form.stake} onChange={(v) => set("stake", v)} />
        <AdminField label="Odds" type="number" value={form.odds} onChange={(v) => set("odds", v)} />
        <AdminField
          label="Settles"
          type="datetime-local"
          value={form.event_start}
          onChange={(v) => set("event_start", v)}
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button size="sm" disabled={saving} onClick={save}>
          {saving ? "Saving…" : "Save details"}
        </Button>
      </div>
    </div>
  );
}

function AdminField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="space-y-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Input type={type} value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** One bet in the manual-override list: edit the stake or bin the bet. */
function SpendRow({
  selection,
  placedAt,
  stake,
  savingStake,
  deleting,
  onSave,
  onDelete,
}: {
  selection: string;
  placedAt: string;
  stake: number;
  savingStake: boolean;
  deleting: boolean;
  onSave: (stake: number) => void;
  onDelete: () => void;
}) {
  const [value, setValue] = useState(String(stake));
  const changed = Number(value) !== stake && Number(value) >= 0 && value.trim() !== "";

  return (
    <li className="rounded-lg border border-border/70 bg-background p-2.5">
      <p className="truncate text-sm font-medium">{selection}</p>
      <p className="text-xs text-muted-foreground">
        {new Date(placedAt).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" })} ·{" "}
        {money(stake)} staked
      </p>
      <div className="mt-2 flex items-end gap-2">
        <div className="flex-1">
          <AdminField label="Stake ($)" type="number" value={value} onChange={setValue} />
        </div>
        <Button size="sm" disabled={!changed || savingStake} onClick={() => onSave(Number(value))}>
          {savingStake ? <Loader2 className="size-4 animate-spin" /> : "Save"}
        </Button>
        <Button size="sm" variant="destructive" disabled={deleting} onClick={onDelete}>
          {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
        </Button>
      </div>
    </li>
  );
}
