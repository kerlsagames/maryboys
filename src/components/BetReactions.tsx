import { useState } from "react";
import { SmilePlus } from "lucide-react";

import { useBetReactions } from "@/hooks/useBetReactions";
import { useMemberMap } from "@/hooks/useClubData";
import { useAuth } from "@/hooks/useAuth";

const EMOJIS = ["🔥", "😂", "💸", "😭", "🐐", "🤝", "🍺", "💀", "💩", "🍆", "🤡"] as const;

/** Emoji reactions for a single bet — tap the face to open the picker. */
export function BetReactions({ betId }: { betId: string }) {
  const { reactions, toggle, userId } = useBetReactions();
  const { map: memberMap } = useMemberMap();
  const { isGuest } = useAuth();
  const [open, setOpen] = useState(false);

  const grouped = new Map<string, { count: number; mine: boolean; names: string[] }>();
  for (const row of reactions) {
    if (row.bet_id !== betId) continue;
    const entry = grouped.get(row.emoji) ?? { count: 0, mine: false, names: [] };
    entry.count += 1;
    if (row.user_id === userId) entry.mine = true;
    entry.names.push(
      row.user_id === userId ? "You" : (memberMap.get(row.user_id)?.display_name ?? "A Maryboy"),
    );
    grouped.set(row.emoji, entry);
  }

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      {[...grouped.entries()].map(([emoji, { count, mine, names }]) => (
        <button
          key={emoji}
          type="button"
          onClick={() => { if (!isGuest) void toggle(betId, emoji); }}
          className={`rounded-full border px-2 py-0.5 text-sm transition-colors ${
            mine ? "border-primary/60 bg-primary/20 text-primary" : "border-border bg-background"
          }`}
          title={`${emoji} ${names.join(", ")}`}
          aria-label={`${emoji} ${count}: ${names.join(", ")}`}
        >
          {emoji} <span className="text-xs tabular-nums">{count}</span>
        </button>
      ))}


      {isGuest ? null : (
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex size-7 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        aria-label="Add a reaction"
        aria-expanded={open}
      >
        <SmilePlus className="size-4" />
      </button>
      )}

      {open ? (
        <div className="flex flex-wrap gap-1 rounded-full border border-border bg-card px-2 py-1">
          {EMOJIS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => {
                setOpen(false);
                void toggle(betId, emoji);
              }}
              className="text-lg leading-none transition-transform hover:scale-125"
              aria-label={`React ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : null}

      {grouped.size ? (
        <p className="w-full text-[11px] leading-4 text-muted-foreground">
          {[...grouped.entries()]
            .map(([emoji, { names }]) => `${emoji} ${names.join(", ")}`)
            .join("  ·  ")}
        </p>
      ) : null}
    </div>

  );
}
