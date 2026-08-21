import { createFileRoute } from "@tanstack/react-router";
import { Droplet } from "lucide-react";

import { ExtrasPage } from "@/components/ExtrasPage";
import ripAsset from "@/assets/extras/smiles/Screenshot_20260822-082915.png.asset.json";

export const Route = createFileRoute("/_authenticated/extras/cry")({
  head: () => ({
    meta: [
      { title: "Pics to make you cry — Maryboys Punters Club" },
      {
        name: "description",
        content: "One photo. One loss. R.I.P Kerlsisgay 2026 — the saddest page in the club.",
      },
      { property: "og:title", content: "Pics to make you cry — Maryboys" },
      { property: "og:description", content: "R.I.P Kerlsisgay 2026." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CryPage,
});

function CryPage() {
  return (
    <ExtrasPage
      skin="mourning"
      shellTitle="Pics to make you cry"
      title="In loving memory"
      kicker="Lest we forget"
      decoration={
        <>
          <Droplet className="extras-weep pointer-events-none absolute left-10 top-6 size-5 opacity-30" />
          <Droplet className="extras-weep pointer-events-none absolute right-16 top-2 size-4 opacity-20 [animation-delay:1.6s]" />
          <Droplet className="extras-weep pointer-events-none absolute left-1/2 top-4 size-3 opacity-20 [animation-delay:3.1s]" />
        </>
      }
    >
      <figure className="mx-auto max-w-md">
        <div className="extras-breathe rounded-sm border-8 border-black/70 bg-black/60 p-2 shadow-2xl">
          <img
            src={ripAsset.url}
            alt="Memorial photo — Kerlsisgay, 2026"
            className="w-full grayscale"
          />
        </div>
        <figcaption className="mt-6 text-center">
          <p className="skin-title text-3xl">R. I. P</p>
          <p className="skin-title mt-1 text-4xl">Kerlsisgay</p>
          <p className="skin-sub mt-2 text-sm tracking-[0.4em]">2026</p>
          <p className="skin-sub mx-auto mt-6 max-w-xs text-xs leading-relaxed opacity-70">
            Taken from us too soon. No spin, no shuffle, no next photo. Just this one, forever.
          </p>
        </figcaption>
      </figure>

      <div className="mx-auto mt-10 h-px w-24 bg-current/20" />
      <p className="mt-6 text-center text-[10px] uppercase tracking-[0.4em] opacity-40">
        Please leave quietly
      </p>
    </ExtrasPage>
  );
}
