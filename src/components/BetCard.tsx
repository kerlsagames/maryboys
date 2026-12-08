import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import type { Bet, Profile } from "@/lib/club";
import { collectOf, formatKickoff, money, odds, profitOf, statusTone, timeAgo } from "@/lib/club";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function BetCard({ bet, member }: { bet: Bet; member: Profile | null }) {
  const [slipUrl, setSlipUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  async function viewSlip() {
    if (!bet.slip_path) return;
    const { data } = await supabase.storage.from("bet-slips").createSignedUrl(bet.slip_path, 300);
    setSlipUrl(data?.signedUrl ?? null);
    setOpen(true);
  }

  const profit = profitOf(bet);

  return (
    <article className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-accent">{member?.display_name ?? "Member"}</p>
          <h3 className="mt-0.5 text-base font-semibold leading-snug">
            {bet.selection}
            {bet.is_bonus ? (
              <Badge variant="outline" className="ml-2 align-middle">
                Bonus
              </Badge>
            ) : null}
          </h3>
          <p className="text-sm text-muted-foreground">
            {bet.event_name ?? ([bet.home_team, bet.away_team].filter(Boolean).join(" v ") || "Event TBC")}
          </p>
        </div>
        <Badge variant="outline" className={statusTone(bet.status)}>
          {bet.status}
        </Badge>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span>
          <span className="text-muted-foreground">Stake </span>
          {money(bet.stake)}
          {bet.is_bonus ? <span className="text-muted-foreground"> (not counted)</span> : null}
        </span>
        <span>
          <span className="text-muted-foreground">Odds </span>${odds(bet.odds)}
        </span>
        <span>
          <span className="text-muted-foreground">
            {bet.status === "pending" ? "To collect " : "Returned "}
          </span>
          {money(bet.status === "pending" ? collectOf(bet) : bet.actual_return)}
        </span>
        {bet.status !== "pending" ? (
          bet.is_bonus && bet.status === "lost" ? (
            <span className="text-muted-foreground">Bonus · nothing spent</span>
          ) : (
            <span className={profit >= 0 ? "text-success" : "text-destructive"}>
              {profit >= 0 ? "+" : "-"}
              {money(Math.abs(profit))}
            </span>
          )
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-xs text-muted-foreground">
        <span>
          {bet.sport ? `${bet.sport} · ` : ""}
          {formatKickoff(bet.event_start)} · placed {timeAgo(bet.placed_at)}
        </span>
        {bet.slip_path ? (
          <Button variant="ghost" size="sm" onClick={viewSlip}>
            <ImageIcon className="mr-1 size-3.5" /> Slip
          </Button>
        ) : null}
      </div>

      {bet.settlement_note ? (
        <p className="mt-2 text-xs text-muted-foreground">{bet.settlement_note}</p>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bet slip</DialogTitle>
          </DialogHeader>
          {slipUrl ? (
            <img src={slipUrl} alt={`Bet slip for ${bet.selection}`} className="w-full rounded-md" />
          ) : (
            <p className="text-sm text-muted-foreground">Slip unavailable.</p>
          )}
        </DialogContent>
      </Dialog>
    </article>
  );
}
