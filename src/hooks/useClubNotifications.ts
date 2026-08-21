import { useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

/** The club's notification feed: new bets and winners, newest first. */
export function useNotifications() {
  const { userId } = useAuth();
  return useQuery({
    queryKey: ["notifications", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(40);
      if (error) throw error;
      return data;
    },
  });
}

/**
 * Watches the bets table live so every member gets told when a bet goes on
 * or when one gets up, and keeps the club stats fresh at the same time.
 */
export function useClubNotifications() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const seen = useRef(new Set<string>());

  useEffect(() => {
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["season-totals"] });
      queryClient.invalidateQueries({ queryKey: ["bets"] });
      queryClient.invalidateQueries({ queryKey: ["live-bets"] });
    };

    const channel = supabase
      .channel("club-bet-alerts")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "bets" }, (payload) => {
        const row = payload.new as { id: string; user_id: string; stake: number; selection: string };
        if (seen.current.has(`new-${row.id}`)) return;
        seen.current.add(`new-${row.id}`);
        if (row.user_id !== userId) {
          toast("New bet on the board", { description: `$${Number(row.stake).toFixed(2)} — ${row.selection}` });
        }
        refresh();
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "bets" }, (payload) => {
        const row = payload.new as { id: string; status: string; selection: string; actual_return: number | null };
        const before = payload.old as { status?: string };
        if (row.status === "won" && before?.status !== "won" && !seen.current.has(`won-${row.id}`)) {
          seen.current.add(`won-${row.id}`);
          toast.success("A Maryboy got up!", {
            description: `${row.selection} paid $${Number(row.actual_return ?? 0).toFixed(2)}`,
          });
        }
        refresh();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, userId]);
}
