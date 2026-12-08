import { useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import {
  BET_BEGGAR_LOCKS_KEY,
  BET_BEGGAR_QUERY_KEY,
  useBetBeggarLocks,
  useBetBeggarTasks,
} from "@/hooks/useBetBeggar";
import { useMembers } from "@/hooks/useClubData";
import { supabase } from "@/integrations/supabase/client";
import { drawChallenge } from "@/lib/betBeggar";
import { money } from "@/lib/club";

const BUCKET = "bet-beggar";
const MAX_PHOTO_BYTES = 12 * 1024 * 1024;

function errorText(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (
    error &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}

export const Route = createFileRoute("/_authenticated/bet-beggar")({
  head: () => ({
    meta: [
      { title: "Bet beggar — Maryboys Punters Club" },
      {
        name: "description",
        content: "Get your bet beggar challenge and upload the photo.",
      },
      { property: "og:title", content: "Bet beggar — Maryboys Punters Club" },
      { property: "og:description", content: "Get your challenge and upload the photo." },
      { property: "og:type", content: "website" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BetBeggarPage,
});

function BetBeggarPage() {
  const { userId, isAdmin, isGuest } = useAuth();
  const tasks = useBetBeggarTasks(Boolean(userId) && !isGuest);

  if (isGuest) {
    return (
      <AppShell title="Bet beggar">
        <p className="text-sm text-muted-foreground">
          Have a look around the rest of the app. Bet beggar is for the boys who've been handed a
          job.
        </p>
      </AppShell>
    );
  }

  if (!tasks.data && !tasks.isError) {
    return (
      <AppShell title="Bet beggar">
        <p className="text-sm text-muted-foreground">Loading the jobs…</p>
      </AppShell>
    );
  }

  if (tasks.isError || !tasks.data) {
    return (
      <AppShell title="Bet beggar">
        <p className="text-sm text-muted-foreground">
          Can't load the bet beggar list right now. Give it another go in a minute.
        </p>
      </AppShell>
    );
  }

  return <BetBeggarBoard tasks={tasks.data} userId={userId} isAdmin={isAdmin} />;
}

type Task = NonNullable<ReturnType<typeof useBetBeggarTasks>["data"]>[number];

function BetBeggarBoard({
  tasks,
  userId,
  isAdmin,
}: {
  tasks: Task[];
  userId: string | null;
  isAdmin: boolean;
}) {
  const members = useMembers();
  const locks = useBetBeggarLocks(true);
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [showJob, setShowJob] = useState(false);
  const [receiving, setReceiving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const nameOf = (id: string) =>
    members.data?.find((member) => member.id === id)?.display_name ?? "Someone";

  const mineOpen = tasks.filter((task) => task.user_id === userId && task.submitted_at == null);
  const mineDone = tasks.filter((task) => task.user_id === userId && task.submitted_at != null);
  const mine = mineOpen[0] ?? null;
  const myLock = (locks.data ?? []).find((lock) => lock.user_id === userId) ?? null;
  const lockedAmount = myLock && myLock.released_at == null ? Number(myLock.amount) : 0;
  const openTasks = tasks.filter((task) => task.submitted_at == null);
  const doneTasks = tasks.filter((task) => task.submitted_at != null);
  const jobOpen = Boolean(mine && (showJob || mine.revealed_at));
  const photosLeft = mineOpen.length;
  const photoLabel = photosLeft === 1 ? "1 photo" : `${photosLeft} photos`;

  async function receive() {
    if (!mine) return;
    setShowJob(true);
    if (mine.revealed_at && mine.challenge) {
      document
        .getElementById("bet-beggar-job")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    setReceiving(true);
    try {
      const challenge = mine.challenge ?? drawChallenge(tasks.map((task) => task.challenge));
      const { error } = await supabase
        .from("bet_beggar_tasks")
        .update({ challenge, revealed_at: new Date().toISOString() })
        .eq("id", mine.id)
        .is("revealed_at", null);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: BET_BEGGAR_QUERY_KEY });
    } catch (error) {
      toast.error(errorText(error, "Couldn't get your challenge."));
    } finally {
      setReceiving(false);
    }
  }

  async function upload(file: File | undefined) {
    if (!file || !mine || !userId) return;
    if (!file.type.startsWith("image/")) {
      toast.error("That needs to be a photo.");
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      toast.error("That photo's too big. Keep it under 12MB.");
      return;
    }
    setUploading(true);
    try {
      const ext =
        (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
      const path = `${userId}/${mine.id}-${Date.now()}.${ext}`;
      const stored = await supabase.storage.from(BUCKET).upload(path, file, {
        contentType: file.type || "image/jpeg",
      });
      if (stored.error) throw stored.error;
      const { error } = await supabase
        .from("bet_beggar_tasks")
        .update({ photo_path: path, submitted_at: new Date().toISOString() })
        .eq("id", mine.id);
      if (error) throw error;
      const remaining = mineOpen.length - 1;
      toast.success(
        remaining > 0
          ? `Photo's in. ${remaining} to go before the ${money(lockedAmount)} opens.`
          : `Photo's in. ${money(lockedAmount)} is back in the kitty.`,
      );
      await queryClient.invalidateQueries({ queryKey: BET_BEGGAR_QUERY_KEY });
      await queryClient.invalidateQueries({ queryKey: BET_BEGGAR_LOCKS_KEY });
      await queryClient.invalidateQueries({ queryKey: ["bonus-credits"] });
    } catch (error) {
      toast.error(errorText(error, "Couldn't upload that photo."));
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <AppShell title="Bet beggar">
      <div className="space-y-6">
        {mine ? (
          <section className="space-y-3">
            <button
              type="button"
              onClick={() => void receive()}
              disabled={receiving}
              className="w-full rounded-2xl bg-primary px-5 py-7 text-center text-xl font-black leading-tight text-primary-foreground shadow-lg transition active:scale-[0.99] disabled:opacity-70"
            >
              {receiving ? "Getting your challenge…" : "Complete your bet beggar photo"}
            </button>
            <p className="text-center text-sm text-muted-foreground">
              {lockedAmount > 0
                ? `${money(lockedAmount)} from the months you didn't bet is locked. ${photoLabel} to unlock it.`
                : `Hit that. ${photoLabel} still to send.`}
            </p>
            {jobOpen ? (
              <div
                id="bet-beggar-job"
                className="scroll-mt-24 space-y-4 rounded-2xl border border-border bg-card p-4"
              >
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                  Your challenge
                </p>
                <p className="font-display text-3xl leading-tight tracking-wide">
                  {mine.challenge ??
                    (receiving ? "Drawing it now…" : "Hit the button again and it'll come up.")}
                </p>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  aria-label="Upload the bet beggar photo"
                  onChange={(event) => void upload(event.target.files?.[0])}
                />
                <Button
                  type="button"
                  size="lg"
                  className="h-12 w-full text-base font-bold"
                  disabled={uploading || receiving || !mine.challenge}
                  onClick={() => fileInput.current?.click()}
                >
                  {uploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Camera className="size-4" />
                  )}
                  Upload the photo
                </Button>
                <p className="text-xs text-muted-foreground">
                  {photosLeft > 1
                    ? `Photo 1 of ${photosLeft}. The ${money(lockedAmount)} stays locked until they're all in.`
                    : `That's the last one. The ${money(lockedAmount)} opens when this photo is in.`}
                </p>
              </div>
            ) : null}
          </section>
        ) : mineDone.length > 0 ? (
          <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <h2 className="font-display text-3xl tracking-wide">Photos are in.</h2>
            <p className="text-sm text-muted-foreground">
              {myLock?.released_at
                ? `${money(Number(myLock.amount))} is back in the kitty.`
                : "The money's unlocked."}
            </p>
          </section>
        ) : (
          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-display text-3xl tracking-wide">You're sweet.</h2>
            <p className="mt-1 text-sm text-muted-foreground">No bet beggar hanging over you.</p>
          </section>
        )}

        {isAdmin ? (
          <HandOut
            members={(members.data ?? []).filter(
              (member) => member.member_key?.toUpperCase() !== "GUEST",
            )}
            openUserIds={new Set(openTasks.map((task) => task.user_id))}
            userId={userId}
          />
        ) : null}

        <section className="space-y-2">
          <h2 className="font-display text-2xl tracking-wide">Still to do</h2>
          {openTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody's holding a job right now.</p>
          ) : (
            <ul className="space-y-1.5">
              {[...new Set(openTasks.map((task) => task.user_id))].map((id) => {
                const count = openTasks.filter((task) => task.user_id === id).length;
                const lock = (locks.data ?? []).find(
                  (row) => row.user_id === id && row.released_at == null,
                );
                return (
                  <li
                    key={id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-2"
                  >
                    <span className="text-sm font-semibold">{nameOf(id)}</span>
                    <span className="text-xs text-muted-foreground">
                      {count === 1 ? "1 photo" : `${count} photos`}
                      {lock ? ` · ${money(Number(lock.amount))} locked` : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {doneTasks.length > 0 ? (
          <section className="space-y-3">
            <h2 className="font-display text-2xl tracking-wide">Photos in</h2>
            <ul className="space-y-3">
              {doneTasks.map((task) => (
                <li
                  key={task.id}
                  className="space-y-2 rounded-2xl border border-border bg-card p-3"
                >
                  <p className="text-sm font-semibold">{nameOf(task.user_id)}</p>
                  {task.challenge ? (
                    <p className="text-sm text-muted-foreground">{task.challenge}</p>
                  ) : null}
                  {task.photo_path ? <BeggarPhoto path={task.photo_path} /> : null}
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </AppShell>
  );
}

function HandOut({
  members,
  openUserIds,
  userId,
}: {
  members: { id: string; display_name: string }[];
  openUserIds: Set<string>;
  userId: string | null;
}) {
  const queryClient = useQueryClient();
  const tasks = useBetBeggarTasks(true);
  const [who, setWho] = useState("");
  const [giving, setGiving] = useState(false);
  const available = members.filter((member) => !openUserIds.has(member.id));
  const openTasks = (tasks.data ?? []).filter((task) => task.submitted_at == null);

  async function give() {
    if (!who) {
      toast.error("Pick who it's for.");
      return;
    }
    setGiving(true);
    try {
      const challenge = drawChallenge((tasks.data ?? []).map((task) => task.challenge));
      const { error } = await supabase.from("bet_beggar_tasks").insert({
        user_id: who,
        challenge,
        created_by: userId,
      });
      if (error) throw error;
      setWho("");
      toast.success("Drawn. Their spending stays shut until the photo's in.");
      await queryClient.invalidateQueries({ queryKey: BET_BEGGAR_QUERY_KEY });
    } catch (error) {
      const message = errorText(error, "Couldn't hand that out.");
      toast.error(
        message.toLowerCase().includes("duplicate") ? "They've already got one open." : message,
      );
    } finally {
      setGiving(false);
    }
  }

  async function takeBack(id: string) {
    const { error } = await supabase.from("bet_beggar_tasks").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Taken back.");
    await queryClient.invalidateQueries({ queryKey: BET_BEGGAR_QUERY_KEY });
  }

  return (
    <section className="space-y-3 rounded-2xl border border-dashed border-border p-4">
      <h2 className="font-display text-2xl tracking-wide">Draw another</h2>
      <p className="text-sm text-muted-foreground">
        Pulls a job they haven't been given from the bank of 200. Spending stays shut until the
        photo's in.
      </p>
      <select
        value={who}
        onChange={(event) => setWho(event.target.value)}
        aria-label="Who the bet beggar is for"
        className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
      >
        <option value="">Who's it for?</option>
        {available.map((member) => (
          <option key={member.id} value={member.id}>
            {member.display_name}
          </option>
        ))}
      </select>
      <Button type="button" onClick={() => void give()} disabled={giving || available.length === 0}>
        {giving ? <Loader2 className="size-4 animate-spin" /> : null}
        Draw them a job
      </Button>
      {openTasks.length > 0 ? (
        <ul className="space-y-1.5 pt-2">
          {openTasks.map((task) => (
            <li key={task.id} className="flex items-center justify-between gap-2 text-sm">
              <span className="min-w-0 truncate">
                {members.find((member) => member.id === task.user_id)?.display_name ?? "Someone"}
                {task.challenge ? ` — ${task.challenge}` : " — draws one when they open it"}
              </span>
              <button
                type="button"
                onClick={() => void takeBack(task.id)}
                className="shrink-0 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Take this bet beggar back"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function BeggarPhoto({ path }: { path: string }) {
  const photo = useQuery({
    queryKey: ["bet-beggar-photo", path],
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });

  if (!photo.data) return null;
  return (
    <img
      src={photo.data}
      alt="Bet beggar photo"
      className="max-h-96 w-full rounded-xl object-contain"
    />
  );
}
