import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, Newspaper, Send, X } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ChatImage } from "@/components/ChatImage";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useMemberMap } from "@/hooks/useClubData";
import { timeAgo } from "@/lib/club";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";

const EMOJIS = ["👍", "😂", "🔥", "💰", "😭", "🐐", "🤡", "🍆", "💩"] as const;
const LONG_PRESS_MS = 400;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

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
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [pending, setPending] = useState<{ file: File; preview: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);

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

  const reactions = useQuery({
    queryKey: ["chat-reactions"],
    queryFn: async () => {
      const { data, error } = await supabase.from("chat_reactions").select("*");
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
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_reactions" }, () => {
        queryClient.invalidateQueries({ queryKey: ["chat-reactions"] });
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.data]);

  useEffect(() => {
    return () => {
      if (pending) URL.revokeObjectURL(pending.preview);
    };
  }, [pending]);

  function pickFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Images and GIFs only.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("That one's too big — keep it under 8MB.");
      return;
    }
    setPending({ file, preview: URL.createObjectURL(file) });
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if ((!text && !pending) || !userId) return;
    setSending(true);
    try {
      let imagePath: string | null = null;
      if (pending) {
        const ext = pending.file.name.split(".").pop()?.toLowerCase() ?? "png";
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("chat-media")
          .upload(path, pending.file, { contentType: pending.file.type });
        if (uploadError) throw uploadError;
        imagePath = path;
      }
      const { error } = await supabase
        .from("chat_messages")
        .insert({ user_id: userId, body: text || null, image_url: imagePath });
      if (error) throw error;
      setBody("");
      setPending(null);
      if (fileInput.current) fileInput.current.value = "";
      await queryClient.invalidateQueries({ queryKey: ["chat"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Message didn't send.");
    } finally {
      setSending(false);
    }
  }

  async function toggleReaction(messageId: string, emoji: string) {
    if (!userId) return;
    setPickerFor(null);
    const existing = (reactions.data ?? []).find(
      (row) => row.message_id === messageId && row.user_id === userId && row.emoji === emoji,
    );
    try {
      if (existing) {
        const { error } = await supabase.from("chat_reactions").delete().eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("chat_reactions")
          .insert({ message_id: messageId, user_id: userId, emoji });
        if (error) throw error;
      }
      await queryClient.invalidateQueries({ queryKey: ["chat-reactions"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Reaction didn't save.");
    }
  }

  function startPress(messageId: string) {
    longPressed.current = false;
    pressTimer.current = setTimeout(() => {
      longPressed.current = true;
      setPickerFor(messageId);
    }, LONG_PRESS_MS);
  }

  function endPress() {
    if (pressTimer.current) clearTimeout(pressTimer.current);
    pressTimer.current = null;
  }

  return (
    <AppShell title="Club chat">
      <div className="sticky top-[60px] z-10 -mx-4 mb-3 flex items-center justify-between gap-2 border-b border-border bg-background/95 px-4 py-2 backdrop-blur">
        <p className="text-[11px] text-muted-foreground">Hold a message to react.</p>
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link to="/writeups">
            <Newspaper className="size-4" />
            Weekly write-ups
          </Link>
        </Button>
      </div>
      <div className="space-y-3">
        {messages.data?.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Nothing said yet. Start the sledging.
          </p>
        ) : null}
        {messages.data?.map((message) => {
          const mine = message.user_id === userId;
          const mineReactions = (reactions.data ?? []).filter((row) => row.message_id === message.id);
          const grouped = new Map<string, { count: number; byMe: boolean; names: string[] }>();
          for (const row of mineReactions) {
            const entry = grouped.get(row.emoji) ?? { count: 0, byMe: false, names: [] };
            entry.count += 1;
            if (row.user_id === userId) entry.byMe = true;
            entry.names.push(
              row.user_id === userId ? "You" : (map.get(row.user_id)?.display_name ?? "Member"),
            );
            grouped.set(row.emoji, entry);
          }
          return (
            <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className="max-w-[80%]">
                <div
                  role="button"
                  tabIndex={0}
                  onPointerDown={() => startPress(message.id)}
                  onPointerUp={endPress}
                  onPointerLeave={endPress}
                  onPointerCancel={endPress}
                  onContextMenu={(event) => {
                    event.preventDefault();
                    setPickerFor(message.id);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setPickerFor(pickerFor === message.id ? null : message.id);
                    }
                  }}
                  className={`select-none rounded-xl border px-3 py-2 ${
                    mine ? "border-primary/30 bg-primary/15" : "border-border bg-card"
                  }`}
                >
                  <p className="text-xs font-semibold text-accent">
                    {mine ? "You" : (map.get(message.user_id)?.display_name ?? "Member")}
                  </p>
                  {message.body ? (
                    <p className="mt-0.5 whitespace-pre-wrap text-sm">{message.body}</p>
                  ) : null}
                  {message.image_url ? <ChatImage path={message.image_url} /> : null}
                  <p className="mt-1 text-[10px] text-muted-foreground">{timeAgo(message.created_at)}</p>
                </div>

                {grouped.size > 0 ? (
                  <div className={`mt-1 flex flex-wrap gap-1 ${mine ? "justify-end" : ""}`}>
                    {[...grouped.entries()].map(([emoji, { count, byMe, names }]) => (
                      <Popover key={emoji}>
                        <PopoverTrigger asChild>
                          <button
                            type="button"
                            className={`rounded-full border px-2 py-0.5 text-xs transition-colors ${
                              byMe ? "border-primary/50 bg-primary/20 text-primary" : "border-border bg-card"
                            }`}
                            aria-label={`${emoji} ${count} — see who reacted`}
                          >
                            {emoji} <span className="tabular-nums">{count}</span>
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-52 p-3" align={mine ? "end" : "start"}>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {emoji} reacted
                          </p>
                          <ul className="mt-1.5 space-y-0.5 text-sm">
                            {names.map((name, index) => (
                              <li key={`${name}-${index}`}>{name}</li>
                            ))}
                          </ul>
                          <Button
                            size="sm"
                            variant={byMe ? "secondary" : "outline"}
                            className="mt-2 w-full"
                            onClick={() => void toggleReaction(message.id, emoji)}
                          >
                            {byMe ? `Take my ${emoji} back` : `Add my ${emoji}`}
                          </Button>
                        </PopoverContent>
                      </Popover>
                    ))}
                  </div>
                ) : null}

                {pickerFor === message.id ? (
                  <div
                    className={`mt-1 flex flex-wrap gap-1 rounded-full border border-border bg-card p-1 ${
                      mine ? "justify-end" : ""
                    }`}
                  >
                    {EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => toggleReaction(message.id, emoji)}
                        className="rounded-full px-1.5 py-0.5 text-lg transition-transform hover:scale-125"
                        aria-label={`React ${emoji}`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                ) : null}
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
        <div className="mx-auto max-w-3xl space-y-2">
          {pending ? (
            <div className="relative inline-block">
              <img
                src={pending.preview}
                alt="Attachment preview"
                className="h-20 w-auto rounded-lg border border-border"
              />
              <button
                type="button"
                onClick={() => setPending(null)}
                className="absolute -right-2 -top-2 rounded-full border border-border bg-card p-1"
                aria-label="Remove attachment"
              >
                <X className="size-3" />
              </button>
            </div>
          ) : null}
          <div className="flex gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="image/*,image/gif"
              className="hidden"
              onChange={(event) => pickFile(event.target.files?.[0])}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => fileInput.current?.click()}
              aria-label="Add image or GIF"
            >
              <ImagePlus className="size-4" />
            </Button>
            <Input
              value={body}
              onChange={(event) => setBody(event.target.value)}
              placeholder="Say something…"
              maxLength={2000}
            />
            <Button
              type="submit"
              size="icon"
              disabled={sending || (!body.trim() && !pending)}
              aria-label="Send"
            >
              <Send className="size-4" />
            </Button>
          </div>
        </div>
      </form>
      <div className="h-16" />
    </AppShell>
  );
}
