import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clock, Loader2, Minus, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { checkBetLegs, markBetLeg } from "@/lib/legs.functions";
import { formatKickoff } from "@/lib/club";
import { useAuth } from "@/hooks/useAuth";

/** Every leg of a multi, oldest event first, ticked off as results land. */
export function useBetLegs(betId: string, enabled = true) {
  return useQuery({
    queryKey: ["bet-legs", betId],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bet_legs")
        .select("*")
        .eq("bet_id", betId)
        .order("event_start", { ascending: true, nullsFirst: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

const LOOK = {
  won: { icon: Check, tone: "text-success", ring: "border-success/50 bg-success/10", label: "Up" },
  lost: { icon: X, tone: "text-destructive", ring: "border-destructive/50 bg-destructive/10", label: "Down" },
  void: { icon: Minus, tone: "text-muted-foreground", ring: "border-border bg-muted/40", label: "Void" },
  pending: { icon: Clock, tone: "text-muted-foreground", ring: "border-border bg-muted/20", label: "To come" },
} as const;

export function BetLegs({ betId }: { betId: string }) {
  const legs = useBetLegs(betId);
  const queryClient = useQueryClient();
  const { isGuest, isAdmin } = useAuth();

  const check = useMutation({
    mutationFn: () => checkBetLegs({ data: { betId } }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["bet-legs", betId] });
      queryClient.invalidateQueries({ queryKey: ["bets"] });
      if (result.betStatus !== "pending") {
        toast.success(result.betStatus === "won" ? "The lot got up!" : "That multi's gone.");
      } else if (result.graded > 0) {
        toast.success(`${result.graded} leg${result.graded === 1 ? "" : "s"} updated.`);
      } else {
        toast.info("No new leg results yet.");
      }
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not check the legs."),
  });

  // Esports, table tennis, player props: no feed grades them, so the commish can.
  const mark = useMutation({
    mutationFn: (input: { legId: string; status: "won" | "lost" | "void" | "pending" }) =>
      markBetLeg({ data: input }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["bet-legs", betId] });
      queryClient.invalidateQueries({ queryKey: ["bets"] });
      toast.success(
        result.betStatus === "won"
          ? "The lot got up!"
          : result.betStatus === "lost"
            ? "That multi's gone."
            : "Leg updated.",
      );
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not update that leg."),
  });

  const rows = legs.data ?? [];
  if (!rows.length) return null;

  const won = rows.filter((leg) => leg.status === "won").length;
  const done = rows.filter((leg) => leg.status !== "pending").length;

  return (
    <div className="border-t border-border/60 bg-muted/10 px-4 py-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-display text-xs uppercase tracking-widest text-muted-foreground">
          Legs · {won}/{rows.length} up
          {done < rows.length ? ` · ${rows.length - done} to come` : ""}
        </p>
        {isGuest ? null : (
          <button
            type="button"
            onClick={() => check.mutate()}
            disabled={check.isPending}
            className="flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted disabled:opacity-60"
          >
            {check.isPending ? (
              <Loader2 className="size-3 animate-spin" />
            ) : (
              <RefreshCw className="size-3" />
            )}
            Check legs
          </button>
        )}
      </div>

      <ul className="space-y-1.5">
        {rows.map((leg) => {
          const look = LOOK[(leg.status as keyof typeof LOOK) in LOOK ? (leg.status as keyof typeof LOOK) : "pending"];
          const Icon = look.icon;
          return (
            <li key={leg.id} className="flex items-start gap-2">
              <span
                className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border ${look.ring}`}
              >
                <Icon className={`size-3 ${look.tone}`} />
              </span>
              <div className="min-w-0">
                <p className={`truncate text-sm font-medium ${leg.status === "lost" ? "line-through opacity-70" : ""}`}>
                  {leg.selection}
                  {leg.odds ? <span className="text-muted-foreground"> @ {Number(leg.odds).toFixed(2)}</span> : null}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[leg.sport ?? leg.competition, leg.event_name, leg.event_start ? formatKickoff(leg.event_start) : null]
                    .filter(Boolean)
                    .join(" · ") || look.label}
                </p>
                {leg.settlement_note ? (
                  <p className="truncate text-[11px] text-muted-foreground">{leg.settlement_note}</p>
                ) : null}
                {isAdmin ? (
                  <div className="mt-1 flex items-center gap-1">
                    {(["won", "lost", "void", "pending"] as const)
                      .filter((status) => status !== leg.status)
                      .map((status) => (
                        <button
                          key={status}
                          type="button"
                          disabled={mark.isPending}
                          onClick={() => mark.mutate({ legId: leg.id, status })}
                          className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground transition-colors hover:bg-muted disabled:opacity-60"
                        >
                          {status === "pending" ? "reset" : status}
                        </button>
                      ))}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
