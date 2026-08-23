import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Check the individual legs of a multi on demand — the search icon on a multi.
 * Any member of the club can run it; nothing is written that a leg result
 * doesn't justify.
 */
export const checkBetLegs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ betId: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { settleLegsForBet } = await import("./legs.server");
    return settleLegsForBet(data.betId);
  });
