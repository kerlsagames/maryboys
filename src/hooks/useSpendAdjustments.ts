import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

/**
 * Manual spend corrections set by an admin. They sit on top of what the bets
 * table adds up to, so a punter's season spend can be nudged without editing
 * or deleting any actual slips.
 */
export function useSpendAdjustments(season: number) {
  return useQuery({
    queryKey: ["spend-adjustments", season],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("spend_adjustments")
        .select("*")
        .eq("season_year", season);
      if (error) throw error;
      return data;
    },
  });
}

/** The adjustment (may be negative) that applies to one member. */
export function adjustmentFor(
  rows: { user_id: string; amount: number }[] | undefined,
  userId: string | undefined,
) {
  if (!rows || !userId) return 0;
  return rows
    .filter((row) => row.user_id === userId)
    .reduce((sum, row) => sum + Number(row.amount), 0);
}
