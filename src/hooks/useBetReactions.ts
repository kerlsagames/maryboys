import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import type { Tables } from "@/integrations/supabase/types";

export type BetReaction = Tables<"bet_reactions">;

/** Every emoji reaction left on a bet, wherever bets are listed. */
export function useBetReactions() {
  const queryClient = useQueryClient();
  const { userId } = useAuth();

  const query = useQuery({
    queryKey: ["bet-reactions"],
    queryFn: async (): Promise<BetReaction[]> => {
      const { data, error } = await supabase.from("bet_reactions").select("*");
      if (error) throw error;
      return data;
    },
  });

  async function toggle(betId: string, emoji: string) {
    if (!userId) return;
    const existing = (query.data ?? []).find(
      (row) => row.bet_id === betId && row.user_id === userId && row.emoji === emoji,
    );
    try {
      if (existing) {
        const { error } = await supabase.from("bet_reactions").delete().eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("bet_reactions")
          .insert({ bet_id: betId, user_id: userId, emoji });
        if (error) throw error;
      }
      await queryClient.invalidateQueries({ queryKey: ["bet-reactions"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Reaction didn't save.");
    }
  }

  return { reactions: query.data ?? [], toggle, userId };
}
