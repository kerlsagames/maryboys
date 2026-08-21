import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type ClubPayment = Tables<"club_payments">;

/** Every credit an admin has recorded against a member's betting spend. */
export function usePayments() {
  return useQuery({
    queryKey: ["club-payments"],
    queryFn: async (): Promise<ClubPayment[]> => {
      const { data, error } = await supabase
        .from("club_payments")
        .select("*")
        .order("paid_on", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}
