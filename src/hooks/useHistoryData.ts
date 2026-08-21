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

export type MemberWin = {
  id: string;
  member_key: string;
  season_year: number;
  bet_date: string | null;
  description: string;
  amount: number;
  sport: string | null;
  source: "historical" | "live";
};

/**
 * Every winning bet for a punter (or the whole club), combining the recorded
 * history with bets settled as wins inside the app so new wins count straight
 * away towards career stats.
 */
export function useMemberWinningBets(memberKey: string | undefined) {
  return useQuery({
    queryKey: ["winning-bets", memberKey ?? "all"],
    queryFn: async (): Promise<MemberWin[]> => {
      // The API caps a single read at 1000 rows, so page through the full
      // history — otherwise the oldest seasons silently vanish from stats.
      const PAGE = 1000;
      const rows: NonNullable<Awaited<ReturnType<typeof fetchPage>>["data"]> = [];
      async function fetchPage(from: number) {
        let query = supabase.from("winning_bets").select("*");
        if (memberKey) query = query.eq("member_key", memberKey);
        return query.order("bet_date", { ascending: false }).range(from, from + PAGE - 1);
      }
      for (let from = 0; ; from += PAGE) {
        const page = await fetchPage(from);
        if (page.error) throw page.error;
        const batch = page.data ?? [];
        rows.push(...batch);
        if (batch.length < PAGE) break;
      }
      const history = { data: rows };

      const [live, profiles] = await Promise.all([
        supabase
          .from("bets")
          .select("id, user_id, selection, event_name, sport, competition, actual_return, settled_at, placed_at")
          .eq("status", "won"),
        supabase.from("profiles").select("id, member_key"),
      ]);
      if (live.error) throw live.error;
      if (profiles.error) throw profiles.error;

      const keyFor = new Map((profiles.data ?? []).map((row) => [row.id, row.member_key]));

      const recorded: MemberWin[] = (history.data ?? []).map((row) => ({
        id: row.id,
        member_key: row.member_key,
        season_year: row.season_year,
        bet_date: row.bet_date,
        description: row.description,
        amount: Number(row.amount),
        sport: null,
        source: "historical",
      }));

      const settled = (live.data ?? [])
        .map((bet): MemberWin | null => {
          const key = keyFor.get(bet.user_id);
          if (!key || (memberKey && key !== memberKey)) return null;
          const when = bet.settled_at ?? bet.placed_at;
          return {
            id: bet.id,
            member_key: key,
            season_year: when ? new Date(when).getFullYear() : new Date().getFullYear(),
            bet_date: when ? String(when).slice(0, 10) : null,
            description: bet.selection || bet.event_name || "Winning bet",
            amount: Number(bet.actual_return ?? 0),
            sport: bet.sport ?? bet.competition ?? bet.event_name ?? null,
            source: "live",
          };
        })
        .filter((row): row is MemberWin => row !== null);

      return [...recorded, ...settled].sort((a, b) => (b.bet_date ?? "").localeCompare(a.bet_date ?? ""));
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
