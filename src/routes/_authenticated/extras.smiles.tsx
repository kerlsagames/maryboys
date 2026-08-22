import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Shuffle, Smile, Upload } from "lucide-react";
import { toast } from "sonner";

import { ExtrasPage } from "@/components/ExtrasPage";
import { supabase } from "@/integrations/supabase/client";
import { SMILE_BANK, type SmilePic } from "@/lib/smiles";

export const Route = createFileRoute("/_authenticated/extras/smiles")({
  head: () => ({
    meta: [
      { title: "Pics to make you smile — Maryboys Punters Club" },
      {
        name: "description",
        content:
          "A random Maryboys photo every time you hit the button, plus an open upload so any member can add to the bank.",
      },
      { property: "og:title", content: "Pics to make you smile — Maryboys" },
      { property: "og:description", content: "Hit more smiles. The moderator is on holiday." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SmilesPage,
});

const BUCKET = "smile-pics";

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function SmilesPage() {
  const [current, setCurrent] = useState<SmilePic | null>(null);
  const [pool, setPool] = useState<SmilePic[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  /** Draw the next pic without repeating any until every pic has been shown. */
  function showNext() {
    setCurrent((prev) => {
      const next = drawNext(prev ?? undefined);
      stage.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return next;
    });
  }

  function drawNext(prev?: SmilePic): SmilePic | null {
    if (pics.length === 0) return null;
    if (pics.length === 1) return pics[0]!;

    let nextPool = pool.filter((p) => p.url !== prev?.url);
    if (nextPool.length === 0) {
      nextPool = shuffle(pics).filter((p) => p.url !== prev?.url);
    }
    const pick = nextPool[0]!;
    setPool(nextPool.slice(1));
    return pick;
  }

  // Member-uploaded pics live in storage; signed URLs keep the bucket private.
  const uploads = useQuery({
    queryKey: ["smile-uploads"],
    queryFn: async (): Promise<SmilePic[]> => {
      const { data, error } = await supabase.storage.from(BUCKET).list("", {
        limit: 500,
        sortBy: { column: "created_at", order: "desc" },
      });
      if (error || !data) return [];
      const files = data.filter((f) => f.id !== null);
      if (files.length === 0) return [];
      const signed = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(files.map((f) => f.name), 60 * 60);
      const out: SmilePic[] = [];
      for (const item of signed.data ?? []) {
        if (!item.signedUrl) continue;
        const name = item.path ?? "upload";
        out.push({
          url: item.signedUrl,
          name,
          kind: /\.(mp4|webm|mov)$/i.test(name) ? "video" : "image",
        });
      }
      return out;
    },
  });

  const pics = [...SMILE_BANK, ...(uploads.data ?? [])];

  useEffect(() => {
    if (!current && pics.length > 0) {
      const first = pics[Math.floor(Math.random() * pics.length)]!;
      setCurrent(first);
      setPool(shuffle(pics).filter((p) => p.url !== first.url));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pics.length]);

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    let added = 0;
    for (const file of Array.from(files)) {
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, file.type ? { contentType: file.type } : undefined);
      if (error) {
        toast.error(`Couldn't add ${file.name}`);
      } else {
        added += 1;
      }
    }
    setUploading(false);
    if (added > 0) {
      toast.success(added === 1 ? "Added to the bank" : `${added} pics added to the bank`);
      await uploads.refetch();
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  return (
    <ExtrasPage
      skin="funhouse"
      shellTitle="Pics to make you smile"
      title=""
      decoration={
        <Smile className="extras-bob pointer-events-none absolute -right-6 top-2 size-36 opacity-10" />
      }
    >
      <div ref={stage} className="scroll-mt-8 rounded-3xl border-4 border-current/25 bg-black/25 p-2">
        {current ? (
          current.kind === "video" ? (
            <video
              key={current.url}
              src={current.url}
              controls
              playsInline
              className="max-h-[72vh] w-full rounded-xl bg-black object-contain"
            />
          ) : (
            <img
              key={current.url}
              src={current.url}
              alt="A Maryboys pic to make you smile"
              className="max-h-[72vh] w-full rounded-xl object-contain"
            />
          )
        ) : (
          <div className="grid h-56 place-items-center text-sm opacity-70">
            {uploads.isLoading ? "Loading the bank…" : "Nothing in the bank yet."}
          </div>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={showNext}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-party-3 px-5 py-3 text-base font-black uppercase tracking-[0.14em] text-black transition active:scale-95"
        >
          <Shuffle className="size-5" /> More smiles
        </button>
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          disabled={uploading}
          className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-current/40 px-5 py-3 text-base font-black uppercase tracking-[0.14em] transition active:scale-95 disabled:opacity-60"
        >
          {uploading ? <Loader2 className="size-5 animate-spin" /> : <Upload className="size-5" />}
          Upload your own
        </button>
      </div>

      <input
        ref={fileInput}
        type="file"
        accept="image/*,video/*"
        multiple
        hidden
        onChange={(event) => handleFiles(event.target.files)}
      />

      <p className="mt-3 text-center text-[11px] uppercase tracking-[0.2em] opacity-60">
        {pics.length} in the bank · the moderator is on holiday
      </p>
    </ExtrasPage>
  );
}
