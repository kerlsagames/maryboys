import { useMemo } from "react";
import { Crown, Medal } from "lucide-react";

import { useAllMonthlyChampions, useRoster } from "@/hooks/useSeasonData";
import { teamStyle, money } from "@/lib/club";

export function MonthlyChampsHistory() {
  const roster = useRoster();
  const allChamps = useAllMonthlyChampions();

  const rows = useMemo(() => {
    const memberMap = new Map((roster.data ?? []).map((m) => [m.member_key, m]));
    const tally = new Map<
      string,
      { count: number; total: number; months: { season: number; month: number; amount: number }[] }
    >();

    for (const champ of allChamps.data ?? []) {
      if (!champ.member_key) continue;
      const existing = tally.get(champ.member_key) ?? { count: 0, total: 0, months: [] };
      existing.count += 1;
      existing.total += Number(champ.percentage ?? 0);
      existing.months.push({ season: champ.season_year, month: champ.month, amount: Number(champ.percentage ?? 0) });
      tally.set(champ.member_key, existing);
    }

    return [...tally.entries()]
      .map(([key, stats]) => ({
        member: memberMap.get(key),
        key,
        ...stats,
      }))
      .sort((a, b) => b.count - a.count || b.total - a.total);
  }, [allChamps.data, roster.data]);

  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 font-display text-xl tracking-wide">
        <Medal className="size-5 text-primary" />
        Monthly wins hall of fame
      </h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No monthly champions recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row, index) => {
            const style = teamStyle(row.member?.team ?? "");
            return (
              <div
                key={row.key}
                className={`flex items-center gap-3 rounded-xl border border-l-4 border-border bg-card p-3 ${style.edge}`}
              >
                <span
                  className={`w-7 shrink-0 text-center font-display text-xl ${
                    index === 0 ? "text-primary" : index === 1 ? "text-muted-foreground" : "text-muted-foreground/70"
                  }`}
                >
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-display text-xl tracking-wide ${style.text}`}>
                    {row.member?.display_name ?? row.key}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className={`size-2 rounded-full ${style.dot}`} />
                    {row.member?.team ?? "Unknown"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="flex items-center justify-end gap-1 text-sm font-semibold">
                    <Crown className="size-3 text-primary" />
                    {row.count} {row.count === 1 ? "month" : "months"}
                  </p>
                  <p className="text-xs text-muted-foreground">{money(row.total)} won</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
