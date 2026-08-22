import { buildPushPayload, type PushSubscription } from "@block65/webcrypto-web-push";

type Alert = { title: string; body: string; url?: string; tag?: string };

/**
 * Fan a club alert out to every device a set of members has registered.
 * Dead endpoints (410/404) are dropped so we stop pushing to old phones.
 */
export async function pushToUsers(userIds: string[], alert: Alert): Promise<number> {
  if (userIds.length === 0) return 0;

  const subject = process.env["VAPID_SUBJECT"];
  const publicKey = process.env["VAPID_PUBLIC_KEY"];
  const privateKey = process.env["VAPID_PRIVATE_KEY"];
  if (!subject || !publicKey || !privateKey) return 0;

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: devices } = await supabaseAdmin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .in("user_id", userIds);
  if (!devices || devices.length === 0) return 0;

  const message = {
    data: JSON.stringify(alert),
    options: { ttl: 60 * 60 * 12 },
  };

  let sent = 0;
  const dead: string[] = [];
  await Promise.all(
    devices.map(async (device) => {
      const subscription: PushSubscription = {
        endpoint: device.endpoint,
        expirationTime: null,
        keys: { p256dh: device.p256dh, auth: device.auth },
      };
      try {
        const payload = await buildPushPayload(message, subscription, { subject, publicKey, privateKey });
        const response = await fetch(device.endpoint, payload);
        if (response.status === 404 || response.status === 410) dead.push(device.id);
        else if (response.ok) sent += 1;
      } catch {
        // A single bad endpoint shouldn't stop the rest of the club getting the alert.
      }
    }),
  );

  if (dead.length) await supabaseAdmin.from("push_subscriptions").delete().in("id", dead);
  return sent;
}

/** Everyone in the club who wants this kind of alert, optionally skipping one person. */
export async function clubAudience(
  kind: "bet_placed" | "bet_won" | "monthly_reminders" | "club_updates",
  exclude?: string | null,
): Promise<string[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [{ data: profiles }, { data: preferences }] = await Promise.all([
    supabaseAdmin.from("profiles").select("id"),
    supabaseAdmin.from("notification_preferences").select("user_id, " + kind),
  ]);
  const off = new Set(
    (preferences ?? [])
      .filter((row) => (row as Record<string, unknown>)[kind] === false)
      .map((row) => (row as { user_id: string }).user_id),
  );
  return (profiles ?? [])
    .map((profile) => profile.id)
    .filter((id) => id !== exclude && !off.has(id));
}
