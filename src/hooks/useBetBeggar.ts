import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export const BET_BEGGAR_QUERY_KEY = ["bet-beggar-tasks"] as const;
export const BET_BEGGAR_LOCKS_KEY = ["bet-beggar-locks"] as const;

export function useBetBeggarTasks(enabled: boolean) {
  return useQuery({
    queryKey: BET_BEGGAR_QUERY_KEY,
    enabled,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bet_beggar_tasks")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

export function useBetBeggarLocks(enabled: boolean) {
  return useQuery({
    queryKey: BET_BEGGAR_LOCKS_KEY,
    enabled,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase.from("bet_beggar_locks").select("*");
      if (error) throw error;
      return data;
    },
  });
}
