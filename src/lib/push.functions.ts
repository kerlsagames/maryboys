import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** The browser needs the club's public push key to register a device. */
export const getPushKey = createServerFn({ method: "GET" }).handler(async () => ({
  publicKey: process.env["VAPID_PUBLIC_KEY"] ?? "",
}));

/** Remember this phone/browser so we can buzz it when the app is closed. */
export const savePushDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { endpoint: string; p256dh: string; auth: string; userAgent?: string }) => input)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("push_subscriptions").upsert(
      {
        user_id: context.userId,
        endpoint: data.endpoint,
        p256dh: data.p256dh,
        auth: data.auth,
        user_agent: data.userAgent ?? null,
      },
      { onConflict: "endpoint" },
    );
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removePushDevice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { endpoint: string }) => input)
  .handler(async ({ data, context }) => {
    await context.supabase.from("push_subscriptions").delete().eq("endpoint", data.endpoint);
    return { ok: true };
  });

/** Send a test buzz to the caller's own devices. */
export const testPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { pushToUsers } = await import("./push.server");
    const sent = await pushToUsers([context.userId], {
      title: "Maryboys Punters Club",
      body: "Test alert — your phone's hooked up.",
      url: "/notifications",
      tag: "test",
    });
    return { sent };
  });

/** Called right after a bet goes on: buzz the rest of the club. */
export const pushBetPlaced = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { betId: string }) => input)
  .handler(async ({ data, context }) => {
    const { pushToUsers, clubAudience } = await import("./push.server");
    const { data: bet } = await context.supabase
      .from("bets")
      .select("user_id, selection, stake, odds")
      .eq("id", data.betId)
      .maybeSingle();
    if (!bet) return { sent: 0 };
    const { data: punter } = await context.supabase
      .from("profiles")
      .select("display_name")
      .eq("id", bet.user_id)
      .maybeSingle();
    const audience = await clubAudience("bet_placed", bet.user_id);
    const sent = await pushToUsers(audience, {
      title: `${punter?.display_name ?? "A Maryboy"} placed a bet`,
      body: `$${Number(bet.stake).toFixed(2)} on ${bet.selection} @ ${Number(bet.odds).toFixed(2)}`,
      url: "/feed",
      tag: `bet-${data.betId}`,
    });
    return { sent };
  });

/** Called when a bet is graded a winner: buzz the whole club, punter included. */
export const pushBetWon = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { betId: string }) => input)
  .handler(async ({ data, context }) => {
    const { pushToUsers, clubAudience } = await import("./push.server");
    const { data: bet } = await context.supabase
      .from("bets")
      .select("user_id, selection, actual_return")
      .eq("id", data.betId)
      .maybeSingle();
    if (!bet) return { sent: 0 };
    const { data: punter } = await context.supabase
      .from("profiles")
      .select("display_name")
      .eq("id", bet.user_id)
      .maybeSingle();
    const audience = await clubAudience("bet_won", null);
    const sent = await pushToUsers(audience, {
      title: `${punter?.display_name ?? "A Maryboy"} got up!`,
      body: `${bet.selection} paid $${Number(bet.actual_return ?? 0).toFixed(2)}`,
      url: "/feed",
      tag: `won-${data.betId}`,
    });
    return { sent };
  });
