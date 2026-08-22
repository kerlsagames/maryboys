import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Props = {
  betId: string;
  ownerId: string;
};

type Form = {
  selection: string;
  sport: string;
  competition: string;
  event_name: string;
  home_team: string;
  away_team: string;
  market_type: string;
  event_start: string;
};

const EMPTY: Form = {
  selection: "",
  sport: "",
  competition: "",
  event_name: "",
  home_team: "",
  away_team: "",
  market_type: "",
  event_start: "",
};

/**
 * Pencil on a running bet: the punter who put it on (or a commissioner) can fix
 * the details that got read wrong off the slip — sport, event, settle time.
 * Deliberately never touches the stake, the odds or the payout.
 */
export function EditBetDetails({ betId, ownerId }: Props) {
  const { userId, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const allowed = Boolean(userId) && (userId === ownerId || isAdmin);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    (async () => {
      const { data, error } = await supabase
        .from("bets")
        .select("selection, sport, competition, event_name, home_team, away_team, market_type, event_start")
        .eq("id", betId)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        toast.error("Couldn't load that bet.");
        setOpen(false);
        setLoading(false);
        return;
      }
      setForm({
        selection: data.selection ?? "",
        sport: data.sport ?? "",
        competition: data.competition ?? "",
        event_name: data.event_name ?? "",
        home_team: data.home_team ?? "",
        away_team: data.away_team ?? "",
        market_type: data.market_type ?? "",
        event_start: toLocalInput(data.event_start),
      });
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [open, betId]);

  function set(key: keyof Form, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("bets")
        .update({
          selection: form.selection.trim() || "Bet slip",
          sport: form.sport.trim() || null,
          competition: form.competition.trim() || null,
          event_name: form.event_name.trim() || null,
          home_team: form.home_team.trim() || null,
          away_team: form.away_team.trim() || null,
          market_type: form.market_type.trim() || "unknown",
          event_start: form.event_start ? new Date(form.event_start).toISOString() : null,
        })
        .eq("id", betId);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["bets"] });
      toast.success("Bet details updated.");
      setOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save those details.");
    } finally {
      setSaving(false);
    }
  }

  if (!allowed) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Edit bet details"
        title="Edit bet details"
        className="flex size-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Pencil className="size-4" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Fix the bet details</DialogTitle>
            <DialogDescription>
              Tidy up the sport, event or settle time. The stake, odds and payout stay locked.
            </DialogDescription>
          </DialogHeader>

          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading bet…</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Selection" value={form.selection} onChange={(v) => set("selection", v)} full />
              <Field label="Sport" placeholder="AFL" value={form.sport} onChange={(v) => set("sport", v)} />
              <Field label="Competition" value={form.competition} onChange={(v) => set("competition", v)} />
              <Field label="Event" value={form.event_name} onChange={(v) => set("event_name", v)} full />
              <Field label="Home team" value={form.home_team} onChange={(v) => set("home_team", v)} />
              <Field label="Away team" value={form.away_team} onChange={(v) => set("away_team", v)} />
              <Field label="Market" value={form.market_type} onChange={(v) => set("market_type", v)} />
              <Field
                label="Settles"
                type="datetime-local"
                value={form.event_start}
                onChange={(v) => set("event_start", v)}
              />
            </div>
          )}

          <DialogFooter className="grid grid-cols-2 gap-2 sm:grid-cols-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button disabled={saving || loading} onClick={() => void save()}>
              {saving ? "Saving…" : "Save details"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  full,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  full?: boolean;
}) {
  return (
    <label className={`space-y-1 text-xs ${full ? "sm:col-span-2" : ""}`}>
      <span className="text-muted-foreground">{label}</span>
      <Input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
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
