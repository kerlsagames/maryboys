import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type HonourWinner = { member: string; pct: number | null };

/** Parse the jsonb winners / losers column into a typed list. */
export function honourMembers(value: unknown): HonourWinner[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const record = entry as Record<string, unknown>;
    const member = record["member"];
    if (typeof member !== "string") return [];
    const raw = record["pct"];
    return [{ member, pct: typeof raw === "number" ? raw : null }];
  });
}

export function useSeasonHonours() {
  return useQuery({
    queryKey: ["season-honours"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("season_honours")
        .select("*")
        .order("season_order", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useSideBetGames() {
  return useQuery({
    queryKey: ["side-bet-games"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("side_bet_games")
        .select("*")
        .order("season_order", { ascending: false })
        .order("title");
      if (error) throw error;
      return data;
    },
  });
}

export function useSideBetResults(gameId: string | null) {
  return useQuery({
    queryKey: ["side-bet-results", gameId],
    enabled: Boolean(gameId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("side_bet_results")
        .select("*")
        .eq("game_id", gameId!)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });
}

/** Every side-bet entry for one punter, with the game it belongs to. */
export function useMemberSideBets(memberName: string | undefined) {
  return useQuery({
    queryKey: ["member-side-bets", memberName],
    enabled: Boolean(memberName),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("side_bet_results")
        .select("*, side_bet_games(title, season_label, season_order, category)")
        .eq("member_name", memberName!);
      if (error) throw error;
      return data;
    },
  });
}

/** Every winning bet for a single punter, or every winning bet ever when no member is given. */
export function useMemberWinningBets(memberName: string | undefined) {
  return useQuery({
    queryKey: ["winning-bets", memberName ?? "all"],
    queryFn: async () => {
      let query = supabase.from("winning_bets").select("*");
      if (memberName) query = query.eq("member_name", memberName);
      const { data, error } = await query.order("bet_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

/** Full ladders for each season: the teams in finishing order with their members. */
export function useSeasonLadders() {
  return useQuery({
    queryKey: ["season-ladders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("season_ladder_teams")
        .select("*, season_ladder_members(member_name, member_pct, sort_order)")
        .order("season_order", { ascending: false })
        .order("position");
      if (error) throw error;
      return data;
    },
  });
}
