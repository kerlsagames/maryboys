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
