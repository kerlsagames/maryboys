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

export function useAllMonthlyChampions() {
  return useQuery({
    queryKey: ["monthly-champions-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("monthly_champions")
        .select("*")
        .order("season_year", { ascending: false })
        .order("month");
      if (error) throw error;
      return data;
    },
  });
}

export type SeasonWin = {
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
 * Winning bets for a season: the recorded history plus anything settled as a
 * win in the app itself, so a fresh win shows up straight away.
 */
export function useWinningBets(season = CURRENT_SEASON) {
  return useQuery({
    queryKey: ["winning-bets", season],
    queryFn: async (): Promise<SeasonWin[]> => {
      const seasonStart = `${season}-01-01T00:00:00.000Z`;
      const seasonEnd = `${season + 1}-01-01T00:00:00.000Z`;

      const [history, live, profiles] = await Promise.all([
        supabase.from("winning_bets").select("*").eq("season_year", season).order("bet_date", { ascending: true }),
        supabase
          .from("bets")
          .select("id, user_id, selection, event_name, sport, competition, bet_type, actual_return, stake, settled_at, placed_at")
          .eq("status", "won")
          .gte("placed_at", seasonStart)
          .lt("placed_at", seasonEnd),
        supabase.from("profiles").select("id, member_key"),
      ]);

      if (history.error) throw history.error;
      if (live.error) throw live.error;
      if (profiles.error) throw profiles.error;

      const keyFor = new Map((profiles.data ?? []).map((row) => [row.id, row.member_key]));

      const recorded: SeasonWin[] = (history.data ?? []).map((row) => ({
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
        .map((bet): SeasonWin | null => {
          const memberKey = keyFor.get(bet.user_id);
          if (!memberKey) return null;
          const when = bet.settled_at ?? bet.placed_at;
          return {
            id: bet.id,
            member_key: memberKey,
            season_year: season,
            bet_date: when ? String(when).slice(0, 10) : null,
            description: bet.selection || bet.event_name || "Winning bet",
            amount: Number(bet.actual_return ?? 0),
            sport: bet.sport ?? bet.competition ?? (bet.bet_type === "multi" ? "Multi" : null),
            source: "live",
          };
        })
        .filter((row): row is SeasonWin => row !== null);


      return [...recorded, ...settled].sort((a, b) => (a.bet_date ?? "").localeCompare(b.bet_date ?? ""));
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

export type MonthlyWin = { year: number; month: number; member_key: string; amount: number };

/**
 * Every monthly champion the club has ever had, worked out from the recorded
 * winning bets (back to the 13/14 season) and merged with any month explicitly
 * recorded in monthly_champions (which wins on conflict).
 */
export function useMonthlyWinsHistory() {
  return useQuery({
    queryKey: ["monthly-wins-history"],
    queryFn: async (): Promise<MonthlyWin[]> => {
      const [wins, recorded] = await Promise.all([
        supabase
          .from("winning_bets")
          .select("member_key, bet_date, amount")
          .not("bet_date", "is", null)
          .order("bet_date")
          .limit(5000),
        supabase.from("monthly_champions").select("*"),
      ]);
      if (wins.error) throw wins.error;
      if (recorded.error) throw recorded.error;

      // month key -> member -> total won
      const months = new Map<string, Map<string, number>>();
      for (const row of wins.data ?? []) {
        const date = String(row.bet_date);
        const key = date.slice(0, 7);
        const tally = months.get(key) ?? new Map<string, number>();
        tally.set(row.member_key, (tally.get(row.member_key) ?? 0) + Number(row.amount ?? 0));
        months.set(key, tally);
      }

      const derived = new Map<string, MonthlyWin>();
      for (const [key, tally] of months) {
        const best = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
        if (!best) continue;
        const [year, month] = key.split("-");
        derived.set(key, {
          year: Number(year),
          month: Number(month),
          member_key: best[0],
          amount: best[1],
        });
      }

      for (const row of recorded.data ?? []) {
        if (!row.member_key) continue;
        const key = `${row.season_year}-${String(row.month).padStart(2, "0")}`;
        derived.set(key, {
          year: row.season_year,
          month: row.month,
          member_key: row.member_key,
          amount: Number(row.percentage ?? 0),
        });
      }

      return [...derived.values()].sort((a, b) => b.year - a.year || b.month - a.month);
    },
  });
}
