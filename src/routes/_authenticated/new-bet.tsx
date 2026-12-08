import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ExternalLink, Upload, Loader2, ShieldAlert } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { SlipScanner } from "@/components/SlipScanner";

import { supabase } from "@/integrations/supabase/client";
import { extractBetSlip, type ExtractedBet } from "@/lib/slips.functions";
import { pushBetPlaced } from "@/lib/push.functions";
import { useAuth } from "@/hooks/useAuth";
import { useBetBeggarTasks } from "@/hooks/useBetBeggar";
import {
  useBets,
  useClubSettings,
  useMembers,
  useBonusCredits,
  bonusFor,
} from "@/hooks/useClubData";
import { money, monthRange, spendOf } from "@/lib/club";
import { payoutFor } from "@/lib/grading";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/new-bet")({
  validateSearch: (search: Record<string, unknown>): { for?: string } =>
    typeof search["for"] === "string" && search["for"] ? { for: search["for"] as string } : {},
  head: () => ({
    meta: [
      { title: "Add a bet — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "Place a bet with Ladbrokes then upload the slip screenshot to log it in your name.",
      },
      { property: "og:title", content: "Add a bet — Maryboys Punters Club" },
      {
        property: "og:description",
        content: "Upload your bet slip and the club app logs the bet for you.",
      },
    ],
  }),
  component: NewBet,
});

function NewBet() {
  const { userId: myUserId, isAdmin, isGuest } = useAuth();
  const search = Route.useSearch();
  const members = useMembers();
  /** Admins can log a bet on another Maryboy's behalf via ?for=<profile id>. */
  const onBehalfId = isAdmin && search.for ? search.for : null;
  const onBehalf = (members.data ?? []).find((member) => member.id === onBehalfId) ?? null;
  const userId = onBehalfId ?? myUserId;
  const router = useRouter();
  const queryClient = useQueryClient();
  const settings = useClubSettings();
  const bets = useBets({ userId: userId ?? undefined });
  const readSlip = useServerFn(extractBetSlip);
  const notifyClub = useServerFn(pushBetPlaced);
  const fileInput = useRef<HTMLInputElement>(null);

  const [slip, setSlip] = useState<ExtractedBet | null>(null);
  const [slipPaths, setSlipPaths] = useState<string[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [flagging, setFlagging] = useState(false);
  const [issue, setIssue] = useState("");
  /** Defaults to today; change it for an old slip so it hits the right month. */
  const [placedOn, setPlacedOn] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  /** Admin escape hatch for slips that were legitimately on before the kitty was tracked. */
  const [overrideKitty, setOverrideKitty] = useState(false);

  const beggarTasks = useBetBeggarTasks(Boolean(userId) && !isGuest);
  const spendingLocked = (beggarTasks.data ?? []).some(
    (task) => task.user_id === userId && task.submitted_at == null,
  );
  const bonuses = useBonusCredits();
  const monthly = Number(settings.data?.monthly_allowance ?? 40);
  /** This page is about the current month only — no season rollover. */
  const { start, end } = monthRange();
  const placedAtIso = placedOn ? new Date(`${placedOn}T12:00:00`).toISOString() : null;
  /** A slip dated outside this month doesn't eat this month's allowance. */
  const countsThisMonth = !placedAtIso || (placedAtIso >= start && placedAtIso < end);
  const thisMonthBets = (bets.data ?? []).filter(
    (bet) => bet.placed_at >= start && bet.placed_at < end,
  );
  const spentThisMonth = thisMonthBets.reduce((sum, bet) => sum + spendOf(bet), 0);
  const bonusStaked = thisMonthBets.some((bet) => bet.is_bonus);
  const left = Math.max(monthly + bonusFor(bonuses.data, userId) - spentThisMonth, 0);

  const ladbrokes = settings.data?.ladbrokes_url ?? "https://www.ladbrokes.com.au/";

  async function upload(files: File[]) {
    const paths: string[] = [];
    for (const file of files) {
      const extension = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${myUserId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
      const result = await supabase.storage.from("bet-slips").upload(path, file, {
        contentType: file.type || "image/png",
      });
      if (result.error) throw result.error;
      paths.push(path);
    }
    return paths;
  }

  async function onFiles(files: File[], append: boolean) {
    if (!userId || !files.length) return;
    setReading(true);
    setSlip(null);
    setFlagging(false);
    setIssue("");
    try {
      const uploaded = await upload(files.slice(0, 6));
      const allPaths = append ? [...slipPaths, ...uploaded].slice(0, 6) : uploaded;
      const allPreviews = append
        ? [...previews, ...files.map((file) => URL.createObjectURL(file))].slice(0, 6)
        : files.map((file) => URL.createObjectURL(file));
      setSlipPaths(allPaths);
      setPreviews(allPreviews);

      const result = await readSlip({ data: { slipPaths: allPaths } });
      setSlip(result);
      toast.success(
        allPaths.length > 1
          ? `Read ${allPaths.length} screenshots as one bet — have a look and confirm it.`
          : "Slip read — have a look and confirm it.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read that screenshot.");
    } finally {
      setReading(false);
    }
  }

  /** Admin-only tweak of the extracted slip before it's logged. */
  function patch(changes: Partial<ExtractedBet>) {
    setSlip((current) => (current ? { ...current, ...changes } : current));
  }

  async function insertBet(needsAdmin: boolean, note: string | null) {
    if (!userId || !slip) return;
    const stake = Number(slip.stake ?? 0);
    const odds = Number(slip.odds ?? 0);
    const { data, error } = await supabase
      .from("bets")
      .insert({
        user_id: userId,
        sport: slip.sport,
        competition: slip.competition,
        event_name:
          slip.event_name ??
          (slip.home_team && slip.away_team ? `${slip.home_team} v ${slip.away_team}` : null),
        home_team: slip.home_team,
        away_team: slip.away_team,
        selection: slip.selection ?? "Bet slip",
        market_type: slip.market_type,
        line: slip.line,
        bet_type: slip.bet_type,
        stake,
        odds,
        is_bonus: slip.is_bonus,
        potential_return: payoutFor("won", stake, odds, slip.is_bonus),
        event_start: slip.event_start,
        ...(placedAtIso ? { placed_at: placedAtIso } : {}),
        slip_path: slipPaths[0] ?? null,
        needs_admin: needsAdmin,
        settlement_note: note,
      })
      .select("id")
      .maybeSingle();
    if (error) throw error;
    // Store each leg of a multi so the live tracker can tick them off one by one.
    if (data?.id && slip.legs.length > 1) {
      await supabase.from("bet_legs").insert(
        slip.legs.map((leg) => ({
          bet_id: data.id,
          sport: leg.sport,
          competition: leg.competition,
          event_name:
            leg.event_name ?? ([leg.home_team, leg.away_team].filter(Boolean).join(" v ") || null),
          home_team: leg.home_team,
          away_team: leg.away_team,
          selection: leg.selection,
          market_type: leg.market_type,
          line: leg.line,
          odds: leg.odds,
          event_start: leg.event_start,
        })),
      );
    }
    await queryClient.invalidateQueries({ queryKey: ["bets"] });

    // Buzz the rest of the club's phones, even with the app shut.
    if (data?.id && !needsAdmin) {
      try {
        await notifyClub({ data: { betId: data.id } });
      } catch {
        // A push failure must never lose the bet.
      }
    }
  }

  async function confirm() {
    if (!slip) return;
    if (spendingLocked) {
      toast.error("Spending's locked until the bet beggar photo is in.");
      return;
    }
    const stake = Number(slip.stake ?? 0);
    const odds = Number(slip.odds ?? 0);
    if (!stake || !odds || !slip.selection) {
      toast.error(
        "The slip is missing the stake, odds or selection — send it to the admin instead.",
      );
      return;
    }
    if (countsThisMonth && !slip.is_bonus && stake > left && !(isAdmin && overrideKitty)) {
      toast.error(`That's more than the ${money(left)} left to bet.`);
      return;
    }

    setSaving(true);
    try {
      await insertBet(false, null);
      toast.success("Bet logged. Good luck.");
      router.navigate({ to: "/feed" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save that bet.");
    } finally {
      setSaving(false);
    }
  }

  async function sendToAdmin() {
    if (!slip) return;
    if (!issue.trim()) {
      toast.error("Tell the admin what doesn't look right.");
      return;
    }
    setSaving(true);
    try {
      await insertBet(true, `Member flagged on upload: ${issue.trim().slice(0, 500)}`);
      toast.success("Sent to the admin — they'll sort it out.");
      router.navigate({ to: "/feed" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send that to the admin.");
    } finally {
      setSaving(false);
    }
  }

  if (isGuest) {
    return (
      <AppShell title="Add a bet">
        <div className="rounded-xl border border-border bg-card p-5">
          <h1 className="font-display text-2xl tracking-wide">Guests can't bet</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You're signed in as a guest, so betting and uploads are switched off. Have a look around
            the ladder, history and extras instead.
          </p>
        </div>
      </AppShell>
    );
  }

  if (spendingLocked) {
    const who = onBehalf ? onBehalf.display_name : "You";
    return (
      <AppShell title="Add a bet">
        <div className="rounded-xl border border-border bg-card p-5">
          <h1 className="font-display text-3xl tracking-wide">Spending's locked</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {who} {onBehalf ? "has" : "have"} a bet beggar photo to do first. That's what opens the
            kitty back up.
          </p>
          <Button asChild className="mt-4 h-12 w-full text-base font-bold">
            <Link to="/bet-beggar">Complete your bet beggar photo</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={onBehalf ? `Add a bet for ${onBehalf.display_name}` : "Add a bet"}>
      {onBehalf ? (
        <div className="mb-4 rounded-xl border border-primary/40 bg-primary/10 p-3 text-sm">
          Admin mode — this bet will be logged as{" "}
          <span className="font-semibold">{onBehalf.display_name}</span>'s and counts against their
          kitty.
        </div>
      ) : null}
      <section className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl tracking-wide">Upload your slip</h2>
          <a
            href={ladbrokes}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-2 hover:underline"
          >
            Ladbrokes <ExternalLink className="size-3" />
          </a>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Screenshot the confirmed bet slip — the app reads the details and works out when it
          settles. Big multi? Add as many screenshots as you need and they'll be read as the one
          bet.
        </p>
        <div className="mt-3 rounded-xl border border-primary/30 bg-primary/10 p-4 text-center">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">
            {onBehalf ? `${onBehalf.display_name} has` : "You have"} left to bet
          </p>
          <p className="text-4xl font-bold tabular-nums text-primary">{money(left)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {money(spentThisMonth)} of {money(monthly)} used this month
          </p>
          {bonusStaked ? (
            <p className="mt-1 text-xs text-muted-foreground">Bonus bets aren't counted in that.</p>
          ) : null}
        </div>

        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            if (files.length) void onFiles(files, false);
          }}
        />
        <Button
          variant="outline"
          className="mt-4 w-full"
          disabled={reading}
          onClick={() => fileInput.current?.click()}
        >
          {reading ? (
            <Loader2 className="mr-2 size-4 animate-spin" />
          ) : (
            <Upload className="mr-2 size-4" />
          )}
          {reading
            ? "Reading slip…"
            : previews.length
              ? "Start again with new screenshots"
              : "Choose screenshot(s)"}
        </Button>
        {reading || slip ? (
          <SlipScanner
            phase={reading ? "reading" : "done"}
            count={slipPaths.length}
            odds={slip?.odds ?? null}
          />
        ) : null}
        {previews.length ? (
          <>
            <div className="mt-4 flex gap-2 overflow-x-auto">
              {previews.map((src, index) => (
                <img
                  key={src}
                  src={src}
                  alt={`Bet slip screenshot ${index + 1}`}
                  className="h-40 w-auto rounded-md border border-border"
                />
              ))}
            </div>
            <Button
              variant="ghost"
              className="mt-2 w-full"
              disabled={reading || previews.length >= 6}
              onClick={() => {
                const extra = document.createElement("input");
                extra.type = "file";
                extra.accept = "image/*";
                extra.multiple = true;
                extra.onchange = () => {
                  const files = Array.from(extra.files ?? []);
                  if (files.length) void onFiles(files, true);
                };
                extra.click();
              }}
            >
              <Upload className="mr-2 size-4" />
              Add another screenshot of this bet
            </Button>
          </>
        ) : null}
      </section>

      {slip ? (
        <section className="mt-5 rounded-xl border border-border bg-card p-5">
          <h2 className="font-display text-2xl tracking-wide">Confirm the bet</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Read off your slip — fix anything that doesn't look right before you log it.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field
              label="Selection"
              value={slip.selection ?? ""}
              onChange={(v) => patch({ selection: v || null })}
            />
            <Field
              label="Sport"
              value={slip.sport ?? ""}
              placeholder="AFL"
              onChange={(v) => patch({ sport: v || null })}
            />
            <Field
              label="Competition"
              value={slip.competition ?? ""}
              onChange={(v) => patch({ competition: v || null })}
            />

            <Field
              label="Event"
              value={slip.event_name ?? ""}
              placeholder="Tigers v Eagles"
              onChange={(v) => patch({ event_name: v || null })}
            />
            <Field
              label="Stake ($)"
              type="number"
              value={slip.stake === null ? "" : String(slip.stake)}
              onChange={(v) => patch({ stake: v === "" ? null : Number(v) })}
            />
            <Field
              label="Odds"
              type="number"
              value={slip.odds === null ? "" : String(slip.odds)}
              onChange={(v) => patch({ odds: v === "" ? null : Number(v) })}
            />
            <Field
              label="Settles (date & time)"
              type="datetime-local"
              value={toLocalInput(slip.event_start)}
              onChange={(v) => patch({ event_start: v ? new Date(v).toISOString() : null })}
            />
            <Field
              label="Date the bet went on"
              type="date"
              value={placedOn}
              onChange={setPlacedOn}
            />
            {placedOn && !countsThisMonth ? (
              <p className="text-xs text-muted-foreground sm:col-span-2">
                Old slip — this stake is dated to that month, so it doesn't come out of this month's
                allowance.
              </p>
            ) : (
              <p className="text-xs text-muted-foreground sm:col-span-2">
                Set to today automatically — only change it for an old slip.
              </p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="bet-type">Bet type</Label>
              <select
                id="bet-type"
                value={slip.bet_type}
                onChange={(event) =>
                  patch({ bet_type: event.target.value as ExtractedBet["bet_type"] })
                }
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="single">Single</option>
                <option value="multi">Multi</option>
              </select>
            </div>
            <label className="flex items-start gap-2 rounded-lg border border-border p-3 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={slip.is_bonus}
                onChange={(event) => patch({ is_bonus: event.target.checked })}
                className="mt-0.5 size-4 accent-current"
              />
              <span>
                <span className="font-medium">Bonus bet</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  The bookie's money. It doesn't come out of the kitty, and a win pays the profit
                  only.
                </span>
              </span>
            </label>
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Potential return{" "}
              {slip.stake && slip.odds
                ? money(payoutFor("won", Number(slip.stake), Number(slip.odds), slip.is_bonus))
                : "—"}
              {slip.is_bonus ? " (profit only)" : ""}
            </p>
          </div>

          {slip.warnings.length ? (
            <ul className="mt-3 list-inside list-disc text-xs text-warning">
              {slip.warnings.map((warning) => (
                <li key={warning}>{warning}</li>
              ))}
            </ul>
          ) : null}

          {isAdmin && countsThisMonth && Number(slip.stake ?? 0) > left ? (
            <label className="mt-4 flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm">
              <input
                type="checkbox"
                checked={overrideKitty}
                onChange={(event) => setOverrideKitty(event.target.checked)}
                className="mt-0.5 size-4 accent-current"
              />
              <span>
                Admin override — log it even though it's over{" "}
                {onBehalf ? `${onBehalf.display_name}'s` : "the"} {money(left)} left this month.
              </span>
            </label>
          ) : null}

          <Button className="mt-4 w-full" disabled={saving} onClick={() => void confirm()}>
            {saving ? "Saving…" : "That's right — log this bet"}
          </Button>

          {flagging ? (
            <div className="mt-4 space-y-2 rounded-lg border border-warning/40 bg-warning/10 p-4">
              <Label htmlFor="issue">What doesn't look right? Admin will try fix</Label>
              <Textarea
                id="issue"
                value={issue}
                maxLength={500}
                onChange={(event) => setIssue(event.target.value)}
                placeholder="e.g. the odds should be 4.75, not 4.15"
              />
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => setFlagging(false)} disabled={saving}>
                  Cancel
                </Button>
                <Button variant="secondary" onClick={() => void sendToAdmin()} disabled={saving}>
                  {saving ? "Sending…" : "Send to admin"}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="ghost"
              className="mt-2 w-full text-warning"
              onClick={() => setFlagging(true)}
            >
              <ShieldAlert className="mr-2 size-4" />
              Doesn't look right — send to admin
            </Button>
          )}
        </section>
      ) : null}
    </AppShell>
  );
}

function Field({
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
  const id = label.replace(/[^a-z]/gi, "-").toLowerCase();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

/** ISO timestamp -> value a datetime-local input accepts, in local time. */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
