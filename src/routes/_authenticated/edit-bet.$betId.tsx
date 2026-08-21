import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/edit-bet/$betId")({
  head: () => ({
    meta: [
      { title: "Edit bet — Maryboys Punters Club" },
      { name: "description", content: "Commish tools to correct a settled bet's details, result and payout." },
      { property: "og:title", content: "Edit bet — Maryboys Punters Club" },
      { property: "og:description", content: "Correct a bet's details, result and payout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EditBet,
});

type Form = {
  selection: string;
  sport: string;
  competition: string;
  event_name: string;
  stake: string;
  odds: string;
  event_start: string;
  status: string;
  actual_return: string;
};

const EMPTY: Form = {
  selection: "",
  sport: "",
  competition: "",
  event_name: "",
  stake: "",
  odds: "",
  event_start: "",
  status: "pending",
  actual_return: "",
};

function EditBet() {
  const { betId } = Route.useParams();
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Form>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("bets")
        .select("selection, sport, competition, event_name, stake, odds, event_start, status, actual_return")
        .eq("id", betId)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        toast.error("Couldn't load that bet.");
        setLoading(false);
        return;
      }
      setForm({
        selection: data.selection ?? "",
        sport: data.sport ?? "",
        competition: data.competition ?? "",
        event_name: data.event_name ?? "",
        stake: data.stake == null ? "" : String(data.stake),
        odds: data.odds == null ? "" : String(data.odds),
        event_start: toLocalInput(data.event_start),
        status: data.status ?? "pending",
        actual_return: data.actual_return == null ? "" : String(data.actual_return),
      });
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [betId]);

  function set(key: keyof Form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    const stake = Number(form.stake);
    const odds = Number(form.odds);
    const payout = form.status === "won" ? Number(form.actual_return || 0) : 0;
    setSaving(true);
    try {
      const { error } = await supabase
        .from("bets")
        .update({
          selection: form.selection.trim() || "Bet slip",
          sport: form.sport.trim() || null,
          competition: form.competition.trim() || null,
          event_name: form.event_name.trim() || null,
          ...(stake > 0 ? { stake } : {}),
          ...(odds > 0 ? { odds } : {}),
          ...(stake > 0 && odds > 0 ? { potential_return: Number((stake * odds).toFixed(2)) } : {}),
          event_start: form.event_start ? new Date(form.event_start).toISOString() : null,
          status: form.status,
          actual_return: form.status === "pending" ? null : Number(payout.toFixed(2)),
          settled_at: form.status === "pending" ? null : new Date().toISOString(),
          settlement_source: "admin",
          needs_admin: false,
        })
        .eq("id", betId);
      if (error) throw error;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["bets"] }),
        queryClient.invalidateQueries({ queryKey: ["winning-bets"] }),
        queryClient.invalidateQueries({ queryKey: ["season-totals"] }),
      ]);
      toast.success("Bet updated.");
      router.history.back();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save that bet.");
    } finally {
      setSaving(false);
    }
  }

  if (!isAdmin) {
    return (
      <AppShell title="Edit bet">
        <p className="py-12 text-center text-sm text-muted-foreground">Commish only.</p>
      </AppShell>
    );
  }

  return (
    <AppShell title="Edit bet">
      <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => router.history.back()}>
        <ArrowLeft className="size-4" />
        Back
      </Button>

      {loading ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Loading bet…</p>
      ) : (
        <div className="mt-3 space-y-3 rounded-xl border border-border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Selection" value={form.selection} onChange={(v) => set("selection", v)} />
            <Field label="Sport" value={form.sport} placeholder="AFL" onChange={(v) => set("sport", v)} />
            <Field label="Competition" value={form.competition} onChange={(v) => set("competition", v)} />
            <Field label="Event" value={form.event_name} onChange={(v) => set("event_name", v)} />
            <Field label="Stake ($)" type="number" value={form.stake} onChange={(v) => set("stake", v)} />
            <Field label="Odds" type="number" value={form.odds} onChange={(v) => set("odds", v)} />
            <Field
              label="Settles"
              type="datetime-local"
              value={form.event_start}
              onChange={(v) => set("event_start", v)}
            />
            <label className="space-y-1 text-xs">
              <span className="text-muted-foreground">Result</span>
              <select
                value={form.status}
                onChange={(event) => set("status", event.target.value)}
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="pending">Pending</option>
                <option value="won">Won</option>
                <option value="lost">Lost</option>
              </select>
            </label>
            {form.status === "won" ? (
              <Field
                label="Collected ($)"
                type="number"
                value={form.actual_return}
                onChange={(v) => set("actual_return", v)}
              />
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => router.history.back()}>
              Cancel
            </Button>
            <Button disabled={saving} onClick={save}>
              {saving ? "Saving…" : "Save bet"}
            </Button>
          </div>
        </div>
      )}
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
