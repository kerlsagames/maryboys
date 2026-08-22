import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

/** Only count one open per browser page load, no matter how many pages get visited. */
let recordedThisLoad = false;

const HEARTBEAT_SECONDS = 30;

/**
 * Bumps the signed-in member's app-open counter once per page load and keeps a
 * running tally of time spent in the app. Both database functions are locked to
 * the caller's own row, so nobody can pad someone else's numbers.
 */
export function useRecordAppOpen(userId: string | null) {
  useEffect(() => {
    if (!userId) return;

    if (!recordedThisLoad) {
      recordedThisLoad = true;
      void supabase.rpc("record_app_open");
    }

    let pending = 0;

    async function flush() {
      if (pending <= 0) return;
      const seconds = pending;
      pending = 0;
      await supabase.rpc("record_app_time", { _seconds: seconds });
    }

    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      pending += HEARTBEAT_SECONDS;
      void flush();
    }, HEARTBEAT_SECONDS * 1000);

    function onHide() {
      if (document.visibilityState === "hidden") void flush();
    }
    document.addEventListener("visibilitychange", onHide);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      void flush();
    };
  }, [userId]);
}

export type AppOpenRow = {
  user_id: string;
  opens: number;
  total_seconds: number;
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
        .select("user_id, opens, total_seconds, first_open_at, last_open_at")
        .order("opens", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** "2h 14m" / "6m" / "40s" */
export function formatTimeSpent(totalSeconds: number): string {
  if (!totalSeconds) return "0m";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${totalSeconds}s`;
}
