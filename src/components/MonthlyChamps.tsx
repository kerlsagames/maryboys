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

  const nameFor = useMemo(() => {
    const map = new Map<string, string>();
    for (const member of roster.data ?? []) map.set(member.member_key, member.display_name);
    return map;
  }, [roster.data]);

  return (
    <div className="grid grid-cols-2 gap-2">
      {MONTHS.map((label, index) => {
        const champ = (champions.data ?? []).find((row) => row.month === index + 1);
        return (
          <div key={label} className="rounded-xl border border-border bg-card p-3">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
            {champ?.member_key ? (
              <>
                <p className="mt-1 flex items-center gap-1 font-display text-xl tracking-wide text-primary">
                  <Crown className="size-4" />
                  {nameFor.get(champ.member_key) ?? champ.member_key}
                </p>
                <p className="text-xs text-muted-foreground">{money(Number(champ.percentage ?? 0))} won</p>
              </>
            ) : (
              <p className="mt-1 text-sm text-muted-foreground">Up for grabs</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
