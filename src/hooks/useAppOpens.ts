import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

/** Only count one open per browser page load, no matter how many pages get visited. */
let recordedThisLoad = false;

/**
 * Bumps the signed-in member's app-open counter once per page load. The database
 * function is locked to the caller's own row, so nobody can pad someone else's count.
 */
export function useRecordAppOpen(userId: string | null) {
  useEffect(() => {
    if (!userId || recordedThisLoad) return;
    recordedThisLoad = true;
    void supabase.rpc("record_app_open");
  }, [userId]);
}

export type AppOpenRow = {
  user_id: string;
  opens: number;
  first_open_at: string;
  last_open_at: string;
};

/** Admin-only: every member's open count. RLS blocks this for ordinary members. */
export function useAppOpens(enabled: boolean) {
  return useQuery({
    queryKey: ["app-opens"],
    enabled,
    queryFn: async (): Promise<AppOpenRow[]> => {
      const { data, error } = await supabase
        .from("app_opens")
        .select("user_id, opens, first_open_at, last_open_at")
        .order("opens", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}
