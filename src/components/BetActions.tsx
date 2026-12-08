import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, Loader2, Search, X } from "lucide-react";

import { useAuth } from "@/hooks/useAuth";
import { payoutFor } from "@/lib/grading";
import { supabase } from "@/integrations/supabase/client";
import { pushBetWon } from "@/lib/push.functions";
import { checkBetResult } from "@/lib/bets.functions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";


type Props = {
  betId: string;
  ownerId: string;
  stake: number;
  odds: number;
  bonus?: boolean;
};

/**
 * Controls on a running bet for the punter who placed it (or a commissioner):
 * search for the result, or push it through as a win or a loss.
 */
export function BetActions({ betId, ownerId, stake, odds, bonus = false }: Props) {
  const { userId, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const runCheck = useServerFn(checkBetResult);
  const notifyWin = useServerFn(pushBetWon);
  const [busy, setBusy] = useState<"check" | "won" | "lost" | null>(null);
  const [confirmWin, setConfirmWin] = useState(false);


  if (!userId || (userId !== ownerId && !isAdmin)) return null;

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["bets"] }),
      queryClient.invalidateQueries({ queryKey: ["winning-bets"] }),
      queryClient.invalidateQueries({ queryKey: ["season-totals"] }),
    ]);
  }

  async function search() {
    setBusy("check");
    try {
      const result = await runCheck({ data: { betId } });
      await refresh();
      if (result.settled) {
        toast.success(`Result found — bet ${result.status}.`, { description: result.note });
      } else {
        toast.info(result.note || "No result found yet.");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't check that bet.");
    } finally {
      setBusy(null);
    }
  }

  async function push(status: "won" | "lost") {
    setBusy(status);
    try {
      const { error } = await supabase
        .from("bets")
        .update({
          status,
          actual_return: payoutFor(status, stake, odds, bonus),
          settled_at: new Date().toISOString(),
          settlement_source: userId === ownerId && !isAdmin ? "punter" : "admin",
          settlement_note: "Pushed through manually",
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
      await refresh();
      toast.success(status === "won" ? "Pushed through as a win." : "Pushed through as a loss.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't settle that bet.");
    } finally {
      setBusy(null);
    }
  }

  const base =
    "flex size-8 items-center justify-center rounded-full border transition-colors disabled:opacity-50";

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => void search()}
        disabled={busy !== null}
        className={`${base} border-border text-muted-foreground hover:border-primary/60 hover:text-primary`}
        aria-label="Search for this bet's result"
        title="Search for the result"
      >
        {busy === "check" ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
      </button>
      <AlertDialog open={confirmWin} onOpenChange={setConfirmWin}>
        <button
          type="button"
          onClick={() => setConfirmWin(true)}
          disabled={busy !== null}
          className={`${base} border-success/50 bg-success/10 text-success hover:bg-success/20`}
          aria-label="Push through as a win"
          title="Push through as a win"
        >
          {busy === "won" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        </button>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure it's a win?</AlertDialogTitle>
            <AlertDialogDescription>
              This goes straight through to the commish as a winning bet. If it turns out it wasn't a
              win, that's a penalty.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No</AlertDialogCancel>
            <AlertDialogAction
              className="bg-success text-success-foreground hover:bg-success/90"
              onClick={() => void push("won")}
            >
              Yes, it's a win
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <button
        type="button"
        onClick={() => void push("lost")}
        disabled={busy !== null}
        className={`${base} border-danger-ink/50 bg-destructive/15 text-danger-ink hover:bg-destructive/25`}
        aria-label="Push through as a loss"
        title="Push through as a loss"
      >
        {busy === "lost" ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
      </button>
    </div>

  );
}
