/**
 * The club smile bank. Every asset pointer dropped into
 * src/assets/extras/smiles/ is picked up automatically, so new pics only need
 * an upload — no code change.
 */
type Pointer = { url: string; original_filename?: string; content_type?: string };

const modules = import.meta.glob<{ default: Pointer }>("../assets/extras/smiles/*.asset.json", {
  eager: true,
});

export type SmilePic = {
  url: string;
  name: string;
  kind: "image" | "video";
};

export const SMILE_BANK: SmilePic[] = Object.entries(modules)
  .map(([path, mod]) => {
    const pointer = mod.default;
    const name = pointer.original_filename ?? path.split("/").pop() ?? "smile";
    const isVideo = /\.(mp4|webm|mov)$/i.test(name) || (pointer.content_type ?? "").startsWith("video");
    return { url: pointer.url, name, kind: isVideo ? ("video" as const) : ("image" as const) };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

/** Pick a random pic that isn't the one already on screen. */
export function nextSmile(pics: SmilePic[], currentUrl?: string): SmilePic | null {
  if (pics.length === 0) return null;
  if (pics.length === 1) return pics[0]!;
  let pick = pics[Math.floor(Math.random() * pics.length)]!;
  let guard = 0;
  while (pick.url === currentUrl && guard < 12) {
    pick = pics[Math.floor(Math.random() * pics.length)]!;
    guard += 1;
  }
  return pick;
}
