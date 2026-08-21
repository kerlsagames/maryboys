import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ExternalLink, Upload, Loader2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { extractBetSlip, type ExtractedBet } from "@/lib/slips.functions";
import { useAuth } from "@/hooks/useAuth";
import { useBets, useClubSettings } from "@/hooks/useClubData";
import { MARKET_TYPES, SPORTS, money, monthRange } from "@/lib/club";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/new-bet")({
  head: () => ({
    meta: [
      { title: "Add a bet — Maryboys Punters Club" },
      { name: "description", content: "Place a bet with Ladbrokes then upload the slip screenshot to log it in your name." },
      { property: "og:title", content: "Add a bet — Maryboys Punters Club" },
      { property: "og:description", content: "Upload your bet slip and the club app logs the bet for you." },
    ],
  }),
  component: NewBet,
});

type Form = {
  sport: string;
  competition: string;
  home_team: string;
  away_team: string;
  selection: string;
  market_type: string;
  line: string;
  stake: string;
  odds: string;
  event_start: string;
};

const EMPTY: Form = {
  sport: "",
  competition: "",
  home_team: "",
  away_team: "",
  selection: "",
  market_type: "h2h",
  line: "",
  stake: "",
  odds: "",
  event_start: "",
};

function toLocalInput(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function NewBet() {
  const { userId } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const settings = useClubSettings();
  const bets = useBets({ userId: userId ?? undefined });
  const readSlip = useServerFn(extractBetSlip);
  const fileInput = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<Form>(EMPTY);
  const [slipPath, setSlipPath] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);

  const allowance = Number(settings.data?.monthly_allowance ?? 40);
  const { start, end } = monthRange();
  const spent = (bets.data ?? [])
    .filter((bet) => bet.placed_at >= start && bet.placed_at < end)
    .reduce((sum, bet) => sum + Number(bet.stake), 0);
  const left = Math.max(allowance - spent, 0);
  const ladbrokes = settings.data?.ladbrokes_url ?? "https://www.ladbrokes.com.au/";

  function set<K extends keyof Form>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function applyExtracted(result: ExtractedBet) {
    setForm({
      sport: result.sport ?? "",
      competition: result.competition ?? "",
      home_team: result.home_team ?? "",
      away_team: result.away_team ?? "",
      selection: result.selection ?? "",
      market_type: result.market_type,
      line: result.line === null ? "" : String(result.line),
      stake: result.stake === null ? "" : String(result.stake),
      odds: result.odds === null ? "" : String(result.odds),
      event_start: toLocalInput(result.event_start),
    });
    setWarnings(result.warnings);
  }

  async function onFile(file: File) {
    if (!userId) return;
    setReading(true);
    setWarnings([]);
    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `${userId}/${Date.now()}.${extension}`;
      const upload = await supabase.storage.from("bet-slips").upload(path, file, {
        contentType: file.type || "image/png",
      });
      if (upload.error) throw upload.error;
      setSlipPath(path);
      setPreview(URL.createObjectURL(file));

      const result = await readSlip({ data: { slipPath: path } });
      applyExtracted(result);
      toast.success(
        result.confidence === "high"
          ? "Slip read — check it over and save."
          : "Slip read, but double-check the details.",
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read that slip.");
    } finally {
      setReading(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!userId) return;
    const stake = Number(form.stake);
    const oddsValue = Number(form.odds);
    if (!form.selection.trim() || !stake || !oddsValue) {
      toast.error("Selection, stake and odds are all needed.");
      return;
    }
    if (stake > left) {
      toast.error(`That's over your monthly kitty — ${money(left)} left.`);
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("bets").insert({
        user_id: userId,
        sport: form.sport || null,
        competition: form.competition || null,
        event_name:
          form.home_team && form.away_team ? `${form.home_team} v ${form.away_team}` : null,
        home_team: form.home_team || null,
        away_team: form.away_team || null,
        selection: form.selection.trim(),
        market_type: form.market_type,
        line: form.line === "" ? null : Number(form.line),
        stake,
        odds: oddsValue,
        potential_return: Number((stake * oddsValue).toFixed(2)),
        event_start: form.event_start ? new Date(form.event_start).toISOString() : null,
        slip_path: slipPath,
      });
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["bets"] });
      toast.success("Bet logged. Good luck.");
      router.navigate({ to: "/feed" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save that bet.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="Add a bet">
      <section className="rounded-xl border border-border bg-card p-5">
        <h2 className="font-display text-2xl tracking-wide">1. Place it with Ladbrokes</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Opens the club's Ladbrokes account in your browser — stay signed in there and it'll be ready
          next time.
        </p>
        <Button asChild className="mt-4">
          <a href={ladbrokes} target="_blank" rel="noreferrer">
            Open Ladbrokes <ExternalLink className="ml-2 size-4" />
          </a>
        </Button>
        <p className="mt-3 text-sm text-muted-foreground">{money(left)} left in your kitty this month</p>
      </section>

      <section className="mt-5 rounded-xl border border-border bg-card p-5">
        <h2 className="font-display text-2xl tracking-wide">2. Upload the slip</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Screenshot the confirmed bet slip and the app fills in the details.
        </p>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onFile(file);
          }}
        />
        <Button
          variant="outline"
          className="mt-4"
          disabled={reading}
          onClick={() => fileInput.current?.click()}
        >
          {reading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Upload className="mr-2 size-4" />}
          {reading ? "Reading slip…" : "Choose screenshot"}
        </Button>
        {preview ? (
          <img src={preview} alt="Uploaded bet slip" className="mt-4 max-h-64 rounded-md border border-border" />
        ) : null}
        {warnings.length ? (
          <ul className="mt-3 list-inside list-disc text-xs text-warning">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        ) : null}
      </section>

      <form onSubmit={save} className="mt-5 space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="font-display text-2xl tracking-wide">3. Check and save</h2>

        <div className="space-y-2">
          <Label htmlFor="selection">What did you back?</Label>
          <Input
            id="selection"
            value={form.selection}
            onChange={(event) => set("selection", event.target.value)}
            placeholder="Richmond Tigers"
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Sport</Label>
            <Select value={form.sport} onValueChange={(value) => set("sport", value)}>
              <SelectTrigger>
                <SelectValue placeholder="Pick a sport" />
              </SelectTrigger>
              <SelectContent>
                {SPORTS.map((sport) => (
                  <SelectItem key={sport} value={sport}>
                    {sport}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Market</Label>
            <Select value={form.market_type} onValueChange={(value) => set("market_type", value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MARKET_TYPES.map((market) => (
                  <SelectItem key={market.value} value={market.value}>
                    {market.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="home">Home team</Label>
            <Input id="home" value={form.home_team} onChange={(event) => set("home_team", event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="away">Away team</Label>
            <Input id="away" value={form.away_team} onChange={(event) => set("away_team", event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stake">Stake ($)</Label>
            <Input
              id="stake"
              type="number"
              step="0.01"
              min="0.01"
              value={form.stake}
              onChange={(event) => set("stake", event.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="odds">Odds</Label>
            <Input
              id="odds"
              type="number"
              step="0.01"
              min="1.01"
              value={form.odds}
              onChange={(event) => set("odds", event.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="line">Line / total (optional)</Label>
            <Input
              id="line"
              type="number"
              step="0.5"
              value={form.line}
              onChange={(event) => set("line", event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="start">Kick-off</Label>
            <Input
              id="start"
              type="datetime-local"
              value={form.event_start}
              onChange={(event) => set("event_start", event.target.value)}
            />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Match-winner, line and total bets settle themselves once results come in. Props and racing go to
          the club admin to mark off.
        </p>

        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? "Saving…" : "Log this bet"}
        </Button>
      </form>
    </AppShell>
  );
}
