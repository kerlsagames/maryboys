import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Pencil, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type Props = {
  betId: string;
  status: "won" | "lost";
  amount: number;
};

/**
 * Commish-only controls on a settled bet: correct the amount collected, or
 * flip the result the other way (win -> loss and back).
 */
export function BetResultControls({ betId, status, amount }: Props) {
  const { isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(amount));
  const [busy, setBusy] = useState(false);

  if (!isAdmin) return null;

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["bets"] }),
      queryClient.invalidateQueries({ queryKey: ["winning-bets"] }),
      queryClient.invalidateQueries({ queryKey: ["season-totals"] }),
    ]);
  }

  async function saveAmount() {
    const next = Number(value);
    if (!Number.isFinite(next) || next < 0) {
      toast.error("Enter a dollar amount.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase
        .from("bets")
        .update({ actual_return: Number(next.toFixed(2)), settlement_source: "admin" })
        .eq("id", betId);
      if (error) throw error;
      await refresh();
      setEditing(false);
      toast.success("Amount updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't update that bet.");
    } finally {
      setBusy(false);
    }
  }

  async function reverse() {
    const next = status === "won" ? "lost" : "won";
    setBusy(true);
    try {
      const { data: bet, error: readError } = await supabase
        .from("bets")
        .select("stake, odds")
        .eq("id", betId)
        .single();
      if (readError) throw readError;
      const payout = next === "won" ? Number((Number(bet.stake) * Number(bet.odds)).toFixed(2)) : 0;
      const { error } = await supabase
        .from("bets")
        .update({
          status: next,
          actual_return: payout,
          settled_at: new Date().toISOString(),
          settlement_source: "admin",
          needs_admin: false,
        })
        .eq("id", betId);
      if (error) throw error;
      await refresh();
      toast.success(next === "won" ? "Flipped to a win." : "Flipped to a loss.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't reverse that bet.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
      {editing ? (
        <>
          <Input
            value={value}
            onChange={(event) => setValue(event.target.value)}
            inputMode="decimal"
            aria-label="Amount collected"
            className="h-8 w-24 text-right"
          />
          <Button size="sm" className="h-8" disabled={busy} onClick={saveAmount}>
            Save
          </Button>
          <Button size="sm" variant="ghost" className="h-8" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </>
      ) : (
        <>
          {status === "won" ? (
            <Button size="sm" variant="outline" className="h-8 gap-1.5" onClick={() => setEditing(true)}>
              <Pencil className="size-3.5" />
              Amount
            </Button>
          ) : null}
          <Button size="sm" variant="outline" className="h-8 gap-1.5" disabled={busy} onClick={reverse}>
            <RotateCcw className="size-3.5" />
            {status === "won" ? "Mark as loss" : "Mark as win"}
          </Button>
        </>
      )}
    </div>
  );
}
