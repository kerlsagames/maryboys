import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Send } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useMemberMap } from "@/hooks/useClubData";
import { timeAgo } from "@/lib/club";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "Club chat — Maryboys Punters Club" },
      { name: "description", content: "The Maryboys club chat: live banter about every bet the boys have running." },
      { property: "og:title", content: "Club chat — Maryboys Punters Club" },
      { property: "og:description", content: "Live club banter, in everyone's name." },
    ],
  }),
  component: Chat,
});

function Chat() {
  const { userId } = useAuth();
  const { map } = useMemberMap();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const messages = useQuery({
    queryKey: ["chat"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(300);
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("club-chat")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages" }, () => {
        queryClient.invalidateQueries({ queryKey: ["chat"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.data]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text || !userId) return;
    setSending(true);
    try {
      const { error } = await supabase.from("chat_messages").insert({ user_id: userId, body: text });
      if (error) throw error;
      setBody("");
      await queryClient.invalidateQueries({ queryKey: ["chat"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Message didn't send.");
    } finally {
      setSending(false);
    }
  }

  return (
    <AppShell title="Club chat">
      <div className="space-y-3">
        {messages.data?.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Nothing said yet. Start the sledging.
          </p>
        ) : null}
        {messages.data?.map((message) => {
          const mine = message.user_id === userId;
          return (
            <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] rounded-xl border px-3 py-2 ${
                  mine ? "border-primary/30 bg-primary/15" : "border-border bg-card"
                }`}
              >
                <p className="text-xs font-semibold text-accent">
                  {mine ? "You" : (map.get(message.user_id)?.display_name ?? "Member")}
                </p>
                <p className="mt-0.5 whitespace-pre-wrap text-sm">{message.body}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{timeAgo(message.created_at)}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>

      <form
        onSubmit={send}
        className="fixed inset-x-0 bottom-[68px] z-10 border-t border-border bg-background/95 p-3 backdrop-blur"
      >
        <div className="mx-auto flex max-w-3xl gap-2">
          <Input
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Say something…"
            maxLength={2000}
          />
          <Button type="submit" size="icon" disabled={sending || !body.trim()} aria-label="Send">
            <Send className="size-4" />
          </Button>
        </div>
      </form>
      <div className="h-16" />
    </AppShell>
  );
}
