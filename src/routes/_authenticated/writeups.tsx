import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, Plus, Trash2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useMemberMap } from "@/hooks/useClubData";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/writeups")({
  head: () => ({
    meta: [
      { title: "Weekly write-ups — Maryboys Punters Club" },
      { name: "description", content: "The Maryboys weekly write-up: form, results, mail and who's carrying the club this week." },
      { property: "og:title", content: "Weekly write-ups — Maryboys Punters Club" },
      { property: "og:description", content: "The week that was in the punters club." },
    ],
  }),
  component: Writeups,
});

function Writeups() {
  const { isAdmin, userId } = useAuth();
  const { map } = useMemberMap();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [weekOf, setWeekOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const writeups = useQuery({
    queryKey: ["writeups"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("weekly_writeups")
        .select("*")
        .order("week_of", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function post(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const { error } = await supabase.from("weekly_writeups").insert({
        title: title.trim(),
        week_of: weekOf,
        body: body.trim(),
        author_id: userId,
      });
      if (error) throw error;
      setTitle("");
      setBody("");
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["writeups"] });
      toast.success("Write-up posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't post that.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    const { error } = await supabase.from("weekly_writeups").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["writeups"] });
  }

  return (
    <AppShell title="Weekly write-ups">
      {isAdmin ? (
        <div className="mb-5">
          {open ? (
            <form onSubmit={post} className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="space-y-2">
                <Label htmlFor="title">Headline</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Round 23: Tucka's multi mayhem"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="weekOf">Week of</Label>
                <Input
                  id="weekOf"
                  type="date"
                  value={weekOf}
                  onChange={(event) => setWeekOf(event.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="body">The write-up</Label>
                <Textarea
                  id="body"
                  rows={8}
                  value={body}
                  onChange={(event) => setBody(event.target.value)}
                  placeholder="Who's flying, who's spiralling, and who backed the wrong dog…"
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1" disabled={busy}>
                  {busy ? "Posting…" : "Post write-up"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          ) : (
            <Button className="w-full" onClick={() => setOpen(true)}>
              <Plus className="size-4" />
              New write-up
            </Button>
          )}
        </div>
      ) : null}

      <div className="space-y-3">
        {writeups.data?.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No write-ups yet. The admins will get the first one up soon.
          </p>
        ) : null}
        {writeups.data?.map((item) => {
          const isOpen = openId === item.id;
          return (
            <article key={item.id} className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="flex items-start justify-between gap-3 p-4">
                <button
                  type="button"
                  className="flex-1 text-left"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                >
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary">
                    {new Date(item.week_of).toLocaleDateString("en-AU", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  <h2 className="font-display text-2xl tracking-wide">{item.title}</h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    {isOpen ? "Tap to close" : "Tap to read"}
                    <ChevronDown className={`size-3 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    {item.author_id ? `· ${map.get(item.author_id)?.display_name ?? "Admin"}` : ""}
                  </p>
                </button>
                {isAdmin ? (
                  <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => remove(item.id)}>
                    <Trash2 className="size-4" />
                  </Button>
                ) : null}
              </div>
              {isOpen ? (
                <p className="whitespace-pre-wrap border-t border-border px-4 py-4 text-sm leading-relaxed">
                  {item.body}
                </p>
              ) : null}
            </article>
          );
        })}

      </div>
    </AppShell>
  );
}
