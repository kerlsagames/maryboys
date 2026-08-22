import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { usePushAlerts } from "@/hooks/usePushAlerts";
import { Button } from "@/components/ui/button";
import type { Database } from "@/integrations/supabase/types";

type PreferenceKey = "bet_placed" | "bet_won" | "monthly_reminders" | "club_updates";
type Preferences = Database["public"]["Tables"]["notification_preferences"]["Row"];

const OPTIONS: { key: PreferenceKey; label: string; detail: string }[] = [
  { key: "bet_placed", label: "New bets", detail: "When another Maryboy puts one on" },
  { key: "bet_won", label: "Winning bets", detail: "When a club bet gets up" },
  { key: "monthly_reminders", label: "Monthly reminders", detail: "Two days, one day and missed-bet warnings" },
  { key: "club_updates", label: "Club updates", detail: "Write-ups and other club news" },
];

export function NotificationSettings() {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const preferences = useQuery({
    queryKey: ["notification-preferences", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", userId ?? "")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  async function update(key: PreferenceKey, checked: boolean) {
    if (!userId) return;
    const current = preferences.data;
    const row: Database["public"]["Tables"]["notification_preferences"]["Insert"] = {
      user_id: userId,
      bet_placed: key === "bet_placed" ? checked : (current?.bet_placed ?? true),
      bet_won: key === "bet_won" ? checked : (current?.bet_won ?? true),
      monthly_reminders: key === "monthly_reminders" ? checked : (current?.monthly_reminders ?? true),
      club_updates: key === "club_updates" ? checked : (current?.club_updates ?? true),
    };
    queryClient.setQueryData(["notification-preferences", userId], { ...current, ...row });
    const { error } = await supabase.from("notification_preferences").upsert(row);
    if (error) {
      toast.error("Couldn't save that alert setting.");
      await queryClient.invalidateQueries({ queryKey: ["notification-preferences", userId] });
    }
  }

  if (preferences.isLoading) {
    return <Loader2 className="mx-auto my-6 size-5 animate-spin text-muted-foreground" />;
  }

  return (
    <div className="divide-y divide-border">
      <PhoneAlerts />
      {OPTIONS.map((option) => (
        <div key={option.key} className="flex items-center justify-between gap-4 px-3 py-3">
          <div>
            <p className="text-sm font-medium">{option.label}</p>
            <p className="text-xs text-muted-foreground">{option.detail}</p>
          </div>
          <Switch
            checked={preferences.data?.[option.key] ?? true}
            onCheckedChange={(checked) => void update(option.key, checked)}
            aria-label={`Turn ${option.label.toLowerCase()} alerts on or off`}
          />
        </div>
      ))}
    </div>
  );
}

/** Lock-screen alerts, so a new bet buzzes the phone without opening the app. */
function PhoneAlerts() {
  const { status, busy, enable, disable, test } = usePushAlerts();

  async function toggle(checked: boolean) {
    if (!checked) {
      await disable();
      toast.success("Phone alerts off.");
      return;
    }
    const result = await enable();
    if (result.ok) toast.success("Phone alerts on — you'll get them with the app closed.");
    else toast.error(result.reason ?? "Couldn't turn phone alerts on.");
  }

  const detail =
    status === "on"
      ? "On for this phone — bets and winners buzz you straight away"
      : status === "needs-install"
        ? "On iPhone: tap Share, then Add to Home Screen, open it from there and switch this on"
        : status === "blocked"
          ? "Blocked in your phone's settings — allow notifications for this app, then try again"
          : status === "unsupported"
            ? "This browser can't do lock-screen alerts"
            : "Get bets and winners on your lock screen with the app closed";

  return (
    <div className="px-3 py-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Alerts on my phone</p>
          <p className="text-xs text-muted-foreground">{detail}</p>
        </div>
        <Switch
          checked={status === "on"}
          disabled={busy || status === "unsupported" || status === "needs-install" || status === "blocked"}
          onCheckedChange={(checked) => void toggle(checked)}
          aria-label="Turn phone alerts on or off"
        />
      </div>
      {status === "on" ? (
        <Button
          size="sm"
          variant="outline"
          className="mt-2"
          onClick={async () => {
            const sent = await test();
            if (sent > 0) toast.success("Test alert sent — check your lock screen.");
            else toast.error("Couldn't reach this phone. Try switching alerts off and on.");
          }}
        >
          Send me a test alert
        </Button>
      ) : null}
    </div>
  );
}
