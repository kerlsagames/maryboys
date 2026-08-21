import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type ClubPenalty = Tables<"club_penalties">;

/** Ash keeps the penalty book alongside the commissioners. */
export const PENALTY_STEWARD_ID = "5077acb1-5ec1-49d4-b7c9-2532834c7e90";

/** Every super penalty handed out, newest first. */
export function useSuperPenalties(seasonYear?: number) {
  return useQuery({
    queryKey: ["club-penalties", seasonYear ?? "all"],
    queryFn: async (): Promise<ClubPenalty[]> => {
      let query = supabase
        .from("club_penalties")
        .select("*")
        .order("occurred_on", { ascending: false })
        .order("created_at", { ascending: false });
      if (seasonYear) query = query.eq("season_year", seasonYear);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}
