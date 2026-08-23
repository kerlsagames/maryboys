import { useMemo } from "react";
import { Crown, Flame } from "lucide-react";

import { useMonthlyChampions, useRoster } from "@/hooks/useSeasonData";
import { useBets, useMemberMap } from "@/hooks/useClubData";
import { money, monthRange } from "@/lib/club";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Who won each month of the current season, and how much they collected. */
export function MonthlyChamps() {
  const roster = useRoster();
  const champions = useMonthlyChampions();
  const bets = useBets();
  const { map: profiles } = useMemberMap();
  const thisMonth = new Date().getMonth() + 1;

  const nameFor = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of roster.data ?? []) map.set(member.member_key, member.display_name);
    return map;
  }, [roster.data]);

  /** Who is in front for the month still being played, off settled winnings. */
  const leader = useMemo(() => {
    const { start, end } = monthRange();
    const tally = new Map<string, number>();
    for (const bet of bets.data ?? []) {
      if (bet.status !== "won") continue;
      const when = String(bet.settled_at ?? bet.placed_at);
      if (when < start || when >= end) continue;
      const key = profiles.get(bet.user_id)?.member_key;
      if (!key) continue;
      tally.set(key, (tally.get(key) ?? 0) + Number(bet.actual_return ?? 0));
    }
    const best = [...tally.entries()].sort((a, b) => b[1] - a[1])[0];
    return best ? { key: best[0], amount: best[1] } : null;
  }, [bets.data, profiles]);

  return (
    <div className="grid grid-cols-2 gap-2">
      {MONTHS.map((label, index) => {
        const champ = (champions.data ?? []).find((row) => row.month === index + 1);
        const current = index + 1 === thisMonth;
        return (
          <div
            key={label}
            className={`rounded-xl border p-3 ${current ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}
          >
            <p className={`text-xs uppercase tracking-wider ${current ? "text-primary-foreground/80" : "text-muted-foreground"}`}>
              {label}
              {current ? <span className="ml-1 font-semibold text-primary-foreground">· live</span> : null}
            </p>
            {current && !champ?.member_key ? (
              leader ? (
                <>
                  <p className="mt-1 flex items-center gap-1 font-display text-xl tracking-wide text-primary-foreground">
                    <Flame className="size-4" />
                    {nameFor.get(leader.key) ?? leader.key}
                  </p>
                  <p className="text-xs text-primary-foreground/80">
                    Leading with {money(leader.amount)}
                  </p>
                </>
              ) : (
                <p className="mt-1 text-sm text-primary-foreground/80">No winners yet</p>
              )
            ) : champ?.member_key ? (
              <>
                <p className={`mt-1 flex items-center gap-1 font-display text-xl tracking-wide ${current ? "text-primary-foreground" : "text-foreground"}`}>
                  <Crown className="size-4" />
                  {nameFor.get(champ.member_key) ?? champ.member_key}
                </p>
                <p className={`text-xs ${current ? "text-primary-foreground/80" : "text-muted-foreground"}`}>{money(Number(champ.percentage ?? 0))} won</p>
              </>
            ) : (
              <p className={`mt-1 text-sm ${current ? "text-primary-foreground/80" : "text-muted-foreground"}`}>Up for grabs</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
