import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const CURRENT_SEASON = 2026;

export function useRoster() {
  return useQuery({
    queryKey: ["club-members"],
    queryFn: async () => {
      const { data, error } = await supabase.from("club_members").select("*").order("display_name");
      if (error) throw error;
      return data;
    },
  });
}

export function useSeasonTotals(season = CURRENT_SEASON) {
  return useQuery({
    queryKey: ["season-totals", season],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("season_totals")
        .select("*")
        .eq("season_year", season);
      if (error) throw error;
      return data;
    },
  });
}

export function useMonthlyChampions(season = CURRENT_SEASON) {
  return useQuery({
    queryKey: ["monthly-champions", season],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("monthly_champions")
        .select("*")
        .eq("season_year", season)
        .order("month");
      if (error) throw error;
      return data;
    },
  });
}

export function useWinningBets(season = CURRENT_SEASON) {
  return useQuery({
    queryKey: ["winning-bets", season],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("winning_bets")
        .select("*")
        .eq("season_year", season)
        .order("bet_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useOverallWinnings() {
  return useQuery({
    queryKey: ["overall-winnings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("overall_winnings")
        .select("*")
        .order("season_order");
      if (error) throw error;
      return data;
    },
  });
}

export function useOverallTotals() {
  return useQuery({
    queryKey: ["overall-totals"],
    queryFn: async () => {
      const { data, error } = await supabase.from("overall_totals").select("*");
      if (error) throw error;
      return data;
    },
  });
}
