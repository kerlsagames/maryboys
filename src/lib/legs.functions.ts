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

/**
 * Admin-only leg override, for the obscure stuff no feed or model can grade —
 * esports, table tennis, player props, racing.
 */
export const markBetLeg = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z
      .object({
        legId: z.string().uuid(),
        status: z.enum(["won", "lost", "void", "pending"]),
      })
      .parse(data),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Only the commish can settle legs by hand.");

    const { data: profile } = await context.supabase
      .from("profiles")
      .select("display_name")
      .eq("id", context.userId)
      .maybeSingle();

    const { setLegStatusManually } = await import("./legs.server");
    return setLegStatusManually(data.legId, data.status, profile?.display_name ?? "the commish");
  });
