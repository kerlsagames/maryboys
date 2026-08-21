import { useState } from "react";
import { Bell, Settings, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { useNotifications } from "@/hooks/useClubNotifications";
import { timeAgo } from "@/lib/club";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { NotificationSettings } from "@/components/NotificationSettings";

export function NotificationBell() {
  const { data } = useNotifications();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const rows = data ?? [];
  const unread = rows.filter((row) => !row.read_at).length;

  async function markRead() {
    if (unread === 0) return;
    const ids = rows.filter((row) => !row.read_at).map((row) => row.id);
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).in("id", ids);
    await queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSettingsOpen(false);
        if (next) void markRead();
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" className="relative shrink-0" aria-label="Club alerts">
          <Bell className="size-4" />
          {unread > 0 ? (
            <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[320px] p-0">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {settingsOpen ? "Alert settings" : "Club alerts"}
          </p>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => setSettingsOpen((value) => !value)}
            aria-label={settingsOpen ? "Close alert settings" : "Open alert settings"}
          >
            {settingsOpen ? <X className="size-4" /> : <Settings className="size-4" />}
          </Button>
        </div>
        {settingsOpen ? (
          <NotificationSettings />
        ) : (
          <div className="max-h-[320px] overflow-y-auto">
            {rows.length === 0 ? (
              <p className="px-3 py-4 text-sm text-muted-foreground">Nothing yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {rows.map((row) => (
                  <li key={row.id} className={`px-3 py-2 ${row.read_at ? "" : "bg-primary/5"}`}>
                    <p className="text-sm font-medium">{row.title}</p>
                    {row.body ? <p className="text-xs text-muted-foreground">{row.body}</p> : null}
                    <p className="mt-0.5 text-[10px] text-muted-foreground">{timeAgo(row.created_at)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

