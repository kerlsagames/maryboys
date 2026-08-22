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
  const { isAdmin, userId, isGuest } = useAuth();
  const { map } = useMemberMap();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [weekOf, setWeekOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const isGuestBlocked = (item: { week_of: string }) =>
    isGuest && item.week_of === "2026-02-15";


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
      <div className="extras-skin skin-newsprint -mx-4 -my-5 px-4 py-5">
        <header className="border-y-4 border-double border-current/40 py-3 text-center">
          <p className="skin-sub text-[10px] font-bold uppercase tracking-[0.35em] opacity-70">
            Est. 2013 · Maryboys, Victoria · Price: one rice wine
          </p>
          <h1 className="skin-title mt-1 text-4xl leading-none sm:text-5xl">The Maryboys Gazette</h1>
          <p className="skin-sub mt-1 text-[10px] font-bold uppercase tracking-[0.28em] opacity-70">
            Weekly write-ups · form, results and mail
          </p>
        </header>

        {isAdmin ? (
          <div className="my-5">
            {open ? (
              <form onSubmit={post} className="paper space-y-3 rounded-none border p-4">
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

        <div className="mt-5 space-y-5">
          {writeups.data?.length === 0 ? (
            <p className="py-12 text-center text-sm opacity-70">
              No editions in print yet. The desk is working on the first one.
            </p>
          ) : null}
          {writeups.data?.map((item) => {
            const isOpen = openId === item.id;
            const blocked = isGuestBlocked(item);
            return (
              <article key={item.id} className={`border-t-2 border-current/40 pt-4 ${blocked ? "opacity-80" : ""}`}>
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    className="flex-1 text-left"
                    aria-expanded={isOpen}
                    onClick={() => !blocked && setOpenId(isOpen ? null : item.id)}
                  >
                    <p className="skin-sub text-[10px] font-bold uppercase tracking-[0.28em] opacity-70">
                      {new Date(item.week_of).toLocaleDateString("en-AU", {
                        weekday: "long",
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                      {item.author_id ? ` · by ${map.get(item.author_id)?.display_name ?? "Our correspondent"}` : ""}
                    </p>
                    <h2 className="skin-title mt-1 text-2xl leading-tight sm:text-3xl">{item.title}</h2>
                    <p className="skin-sub mt-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.22em] opacity-70">
                      {blocked ? (
                        <>Members only</>
                      ) : isOpen ? (
                        "Tap to close"
                      ) : (
                        "Tap to read"
                      )}
                      <ChevronDown className={`size-3 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </p>
                  </button>
                  {isAdmin ? (
                    <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => remove(item.id)}>
                      <Trash2 className="size-4" />
                    </Button>
                  ) : null}
                </div>
                {isOpen ? (
                  <div className="mt-3 border-t border-current/25 pt-3 text-sm leading-relaxed opacity-90 sm:columns-2 sm:gap-6">
                    {blocked ? (
                      <p className="py-4 text-center font-display text-lg">Guests can't read this edition. Sign in as a member.</p>
                    ) : (
                      <p className="whitespace-pre-wrap first-letter:float-left first-letter:mr-1.5 first-letter:font-display first-letter:text-5xl first-letter:leading-[0.85]">
                        {item.body}
                      </p>
                    )}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      </div>
    </AppShell>
  );
}

