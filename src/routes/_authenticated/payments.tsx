import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, Eye, Loader2, Trash2, Wallet } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useMembers, useClubSettings } from "@/hooks/useClubData";
import { CURRENT_SEASON, useRoster, useSeasonTotals } from "@/hooks/useSeasonData";
import { usePayments } from "@/hooks/usePayments";
import { money, teamStyle } from "@/lib/club";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/payments")({
  head: () => ({
    meta: [
      { title: "Payments — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Who owes what in the Maryboys punters club: every punter's spend, what they've paid in and what's still outstanding.",
      },
      { property: "og:title", content: "Payments — Maryboys Punters Club" },
      { property: "og:description", content: "The club ledger. Who's square and who owes." },
    ],
  }),
  component: Payments,
});

const PRESETS = [20, 40, 80, 120, 160, 320] as const;

function Payments() {
  const { isAdmin, profile } = useAuth();
  const queryClient = useQueryClient();
  const roster = useRoster();
  const members = useMembers();
  const totals = useSeasonTotals();
  const payments = usePayments();
  const settings = useClubSettings();


  const [expanded, setExpanded] = useState<string | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showBankDetails, setShowBankDetails] = useState(false);
  const [target, setTarget] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [other, setOther] = useState(false);
  const [paidOn, setPaidOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  /** member_key -> profile id, so season spend and payments line up. */
  const profileByKey = useMemo(() => {
    const map = new Map<string, { id: string; display_name: string }>();
    for (const member of members.data ?? []) {
      if (member.member_key) map.set(member.member_key, { id: member.id, display_name: member.display_name });
    }
    return map;
  }, [members.data]);

  const stakedByKey = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of totals.data ?? []) map.set(row.member_key, Number(row.total_staked));
    return map;
  }, [totals.data]);

  const paymentsByUser = useMemo(() => {
    const map = new Map<string, typeof payments.data>();
    for (const payment of payments.data ?? []) {
      const list = map.get(payment.user_id) ?? [];
      list.push(payment);
      map.set(payment.user_id, list);
    }
    return map;
  }, [payments.data]);

  /**
   * Balances are admin-kept. Each member starts at their opening figure and the number only
   * moves when an admin records an adjustment — nothing about betting touches it.
   */
  const rows = useMemo(() => {
    return (roster.data ?? [])
      .filter((member) => member.team !== "Alumni")
      .map((member) => {
        const linked = profileByKey.get(member.member_key);
        const list = linked ? (paymentsByUser.get(linked.id) ?? []) : [];
        const paid = list.reduce((sum, payment) => sum + Number(payment.amount), 0);
        // The seeded "Opening balance" row is where everyone started, not a payment they made.
        const opening = list
          .filter((payment) => (payment.note ?? "").toLowerCase().includes("opening balance"))
          .reduce((sum, payment) => sum + Number(payment.amount), 0);
        const ledger = list.filter(
          (payment) => !(payment.note ?? "").toLowerCase().includes("opening balance"),
        );
        const staked = stakedByKey.get(member.member_key) ?? 0;
        return {
          ...member,
          profileId: linked?.id ?? null,
          payments: ledger,
          opening,
          paid,
          staked,
          owing: -paid,
        };
      })
      .sort((a, b) => b.owing - a.owing || a.display_name.localeCompare(b.display_name));
  }, [roster.data, profileByKey, paymentsByUser, stakedByKey]);


  const totalOwed = rows.reduce((sum, row) => sum + Math.max(row.owing, 0), 0);
  const square = rows.filter((row) => row.owing <= 0).length;
  const worst = rows[0];

  async function addMoney(profileId: string, value: number) {
    setBusy(profileId);
    try {
      const { error } = await supabase.from("club_payments").insert({
        user_id: profileId,
        amount: value,
        paid_on: paidOn,
        note: note.trim() || null,
        recorded_by: profile?.id ?? null,
      });
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["club-payments"] });
      setAmount("");
      setNote("");
      toast.success(`${money(value)} recorded.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't record that payment.");
    } finally {
      setBusy(null);
    }
  }

  async function removePayment(id: string) {
    setBusy(id);
    try {
      const { error } = await supabase.from("club_payments").delete().eq("id", id);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["club-payments"] });
      toast.success("Payment removed.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't remove that payment.");
    } finally {
      setBusy(null);
    }
  }

  const recent = (payments.data ?? []).slice(0, 12);

  return (
    <AppShell title="Payments">
      <h1 className="font-display text-3xl tracking-wide">Payments</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        The club ledger. Everyone starts on their opening balance and the number only moves when an admin
        records an adjustment — placing bets never changes it.
      </p>


      <div className="mt-4 grid grid-cols-3 gap-2">
        <Card label="Owed to club" value={money(totalOwed)} tone="destructive" />
        <Card label="Square" value={`${square}/${rows.length}`} tone="success" />
        <Card
          label="Owes most"
          value={worst && worst.owing > 0 ? worst.display_name : "Nobody"}
          tone="default"
        />
      </div>

      <section className="mt-5">
        {!showBankDetails ? (
          <Button
            variant="outline"
            className="w-full gap-2 border-dashed text-muted-foreground"
            onClick={() => setShowBankDetails(true)}
          >
            <Eye className="size-4" />
            Forgotten Aram’s bank details? Click to reveal
          </Button>
        ) : (
          <button
            type="button"
            onClick={() => setShowBankDetails(false)}
            className="w-full rounded-2xl border-2 border-dashed border-danger-ink/40 bg-destructive/10 p-4 text-center"
          >
            <p className="font-display text-lg tracking-wide text-danger-ink">
              Forgetting already? Here, write it down this time.
            </p>
            <div className="mt-3 space-y-1 font-mono text-foreground">
              <p>
                <span className="text-muted-foreground">BSB:</span>{" "}
                <span className="font-semibold tracking-wider">063097</span>
              </p>
              <p>
                <span className="text-muted-foreground">Account number:</span>{" "}
                <span className="font-semibold tracking-wider">22519176</span>
              </p>
            </div>
            <p className="mt-3 text-xs italic text-muted-foreground">
              Name: Aram B. · Don’t make him tell you again.
            </p>
            <p className="mt-2 text-[10px] uppercase tracking-wider text-muted-foreground">
              Tap to hide
            </p>
          </button>
        )}
      </section>

      <div className="mt-5 space-y-2">
        {rows.map((row) => {
          const style = teamStyle(row.team);
          const open = expanded === row.member_key;
          return (
            <article
              key={row.member_key}
              className={`rounded-xl border border-l-4 border-border bg-card ${style.edge}`}
            >
              <button
                type="button"
                onClick={() => setExpanded(open ? null : row.member_key)}
                className="flex w-full items-center justify-between gap-3 p-3 text-left"
              >
                <div className="min-w-0">
                  <p className={`font-display text-xl tracking-wide ${style.text}`}>{row.display_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-lg border px-3 py-1.5 font-display text-xl tracking-wide ${
                      row.owing > 0
                        ? "border-danger-ink/50 bg-destructive/20 text-danger-ink"
                        : "border-success/50 bg-success/15 text-success"
                    }`}
                  >
                    {row.owing > 0
                      ? `${money(row.owing)} owing`
                      : row.owing < 0
                        ? `${money(-row.owing)} credit`
                        : "Square"}
                  </span>
                  <ChevronDown
                    className={`size-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                  />
                </div>
              </button>

              {open ? (
                <div className="border-t border-border px-3 py-2">
                  <div className="flex items-center justify-between border-b border-border/60 pb-2 text-xs">
                    <span className="uppercase tracking-[0.16em] text-muted-foreground">Opening balance</span>
                    <span className={row.opening < 0 ? "font-semibold text-danger-ink" : "font-semibold text-success"}>
                      {row.opening < 0 ? `${money(-row.opening)} behind` : row.opening > 0 ? `${money(row.opening)} ahead` : "Square"}
                    </span>
                  </div>
                  {row.payments.length === 0 ? (
                    <p className="py-2 text-xs text-muted-foreground">
                      No payments recorded yet — everything from here on gets listed below.
                    </p>
                  ) : (
                    <ul className="divide-y divide-border/60">
                      {row.payments.map((payment) => (
                        <li key={payment.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                          <div className="min-w-0">
                            <p className="font-medium">{money(Number(payment.amount))}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {new Date(`${payment.paid_on}T00:00:00`).toLocaleDateString("en-AU", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                              {payment.note ? ` · ${payment.note}` : ""}
                            </p>
                          </div>
                          {isAdmin ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-muted-foreground"
                              disabled={busy === payment.id}
                              onClick={() => removePayment(payment.id)}
                              aria-label="Remove payment"
                            >
                              {busy === payment.id ? (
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
            </article>
          );
        })}
      </div>

      {isAdmin ? (
        <section className="mt-6">
          <Button
            variant={showAdmin ? "secondary" : "default"}
            className="w-full"
            onClick={() => setShowAdmin((value) => !value)}
          >
            <Wallet className="mr-2 size-4" />
            Admin — make adjustments
          </Button>

          {showAdmin ? (
            <div className="mt-3 rounded-2xl border border-border bg-card p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                Add money · takes it off their owing
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {rows.map((row) => (
                  <button
                    key={row.member_key}
                    type="button"
                    disabled={!row.profileId}
                    onClick={() => setTarget(row.profileId ?? "")}
                    className={`rounded-full border px-3 py-1.5 text-sm transition ${
                      target && target === row.profileId
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border bg-background text-foreground disabled:opacity-40"
                    }`}
                  >
                    {row.display_name}
                  </button>
                ))}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <label className="text-xs text-muted-foreground">
                  Amount
                  <Input
                    className="mt-1"
                    inputMode="decimal"
                    placeholder="40"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                  />
                </label>
                <label className="text-xs text-muted-foreground">
                  Date paid
                  <Input
                    className="mt-1"
                    type="date"
                    value={paidOn}
                    onChange={(event) => setPaidOn(event.target.value)}
                  />
                </label>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {PRESETS.map((preset) => (
                  <Button
                    key={preset}
                    variant={!other && amount === String(preset) ? "default" : "outline"}
                    size="sm"
                    onClick={() => {
                      setOther(false);
                      setAmount(String(preset));
                    }}
                  >
                    {money(preset)}
                  </Button>
                ))}
                <Button
                  variant={other ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setOther(true);
                    setAmount("");
                  }}
                >
                  Other
                </Button>
              </div>
              {other ? (
                <label className="mt-2 block text-xs text-muted-foreground">
                  Other amount
                  <Input
                    className="mt-1"
                    autoFocus
                    inputMode="decimal"
                    placeholder="Type any amount, e.g. 65"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                  />
                </label>
              ) : null}

              <label className="mt-2 block text-xs text-muted-foreground">
                Note (optional)
                <Input
                  className="mt-1"
                  placeholder="Bank transfer, cash at the pub…"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                />
              </label>

              <Button
                className="mt-3 w-full"
                disabled={!target || !Number(amount) || busy === target}
                onClick={() => addMoney(target, Number(amount))}
              >
                {busy === target ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                Add money
              </Button>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Use a negative amount to reverse something recorded by mistake.
              </p>

              {recent.length > 0 ? (
                <div className="mt-4 border-t border-border pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                    Recent adjustments
                  </p>
                  <ul className="mt-2 divide-y divide-border/60">
                    {recent.map((payment) => {
                      const who = (members.data ?? []).find((member) => member.id === payment.user_id);
                      return (
                        <li key={payment.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                          <div className="min-w-0">
                            <p className="font-medium">
                              {who?.display_name ?? "Member"} · {money(Number(payment.amount))}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {new Date(`${payment.paid_on}T00:00:00`).toLocaleDateString("en-AU", {
                                day: "numeric",
                                month: "short",
                              })}
                              {payment.note ? ` · ${payment.note}` : ""}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground"
                            disabled={busy === payment.id}
                            onClick={() => removePayment(payment.id)}
                            aria-label="Remove payment"
                          >
                            {busy === payment.id ? (
                              <Loader2 className="size-4 animate-spin" />
                            ) : (
                              <Trash2 className="size-4" />
                            )}
                          </Button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}

      <p className="mt-6 text-center text-[11px] text-muted-foreground">
        Season {CURRENT_SEASON} ledger
      </p>
    </AppShell>
  );
}

function Card({ label, value, tone }: { label: string; value: string; tone: "destructive" | "success" | "default" }) {
  const toneClass =
    tone === "destructive" ? "text-danger-ink" : tone === "success" ? "text-success" : "text-foreground";
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <p className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{label}</p>
      <p className={`mt-1 truncate font-display text-lg tracking-wide ${toneClass}`}>{value}</p>
    </div>
  );
}
