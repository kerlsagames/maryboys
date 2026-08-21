import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Bet, Profile } from "@/lib/club";

export function useMembers() {
  return useQuery({
    queryKey: ["members"],
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase.from("profiles").select("*").order("display_name");
      if (error) throw error;
      return data;
    },
  });
}

export function useMemberMap() {
  const members = useMembers();
  const map = new Map<string, Profile>();
  for (const member of members.data ?? []) map.set(member.id, member);
  return { map, ...members };
}

export function useBets(options?: { userId?: string | undefined }) {
  return useQuery({
    queryKey: ["bets", options?.userId ?? "all"],
    queryFn: async (): Promise<Bet[]> => {
      let query = supabase.from("bets").select("*").order("placed_at", { ascending: false });
      if (options?.userId) query = query.eq("user_id", options.userId);
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });
}

export function useClubSettings() {
  return useQuery({
    queryKey: ["club-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("club_settings").select("*").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

/** Bonus bet credits handed out by an admin; each one expires 30 days after it was given. */
export function useBonusCredits() {
  return useQuery({
    queryKey: ["bonus-credits"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bonus_credits")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

/** Total live bonus dollars for one member. */
export function bonusFor(
  credits: { user_id: string; amount: number; expires_at: string }[] | undefined,
  userId: string | null | undefined,
) {
  if (!credits || !userId) return 0;
  const now = new Date().toISOString();
  return credits
    .filter((credit) => credit.user_id === userId && credit.expires_at > now)
    .reduce((sum, credit) => sum + Number(credit.amount), 0);
}
