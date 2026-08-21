import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Look up the result for one bet on demand — the search icon on a bet.
 * The punter who placed it or a commissioner can run it.
 */
export const checkBetResult = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ betId: z.string().uuid() }).parse(data))
  .handler(async ({ data, context }) => {
    const { checkSingleBet } = await import("./settlement.server");
    return checkSingleBet(data.betId, context.userId);
  });
