import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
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
