import { useMemo, useState } from "react";
import { ChevronDown, Crown, Medal } from "lucide-react";

import { useMonthlyWinsHistory, useRoster } from "@/hooks/useSeasonData";
import { teamStyle, money } from "@/lib/club";

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function MonthlyChampsHistory() {
  const roster = useRoster();
  const history = useMonthlyWinsHistory();
  const [open, setOpen] = useState<string | null>(null);

  const rows = useMemo(() => {
    const memberMap = new Map((roster.data ?? []).map((m) => [m.member_key, m]));
    const tally = new Map<
      string,
      { count: number; total: number; months: { year: number; month: number; amount: number }[] }
    >();

    for (const win of history.data ?? []) {
      const existing = tally.get(win.member_key) ?? { count: 0, total: 0, months: [] };
      existing.count += 1;
      existing.total += win.amount;
      existing.months.push({ year: win.year, month: win.month, amount: win.amount });
      tally.set(win.member_key, existing);
    }

    return [...tally.entries()]
      .map(([key, stats]) => ({
        member: memberMap.get(key),
        key,
        ...stats,
        months: stats.months.sort((a, b) => b.year - a.year || b.month - a.month),
      }))
      .sort((a, b) => b.count - a.count || b.total - a.total);
  }, [history.data, roster.data]);

  const span = useMemo(() => {
    const years = (history.data ?? []).map((w) => w.year);
    if (years.length === 0) return null;
    return { from: Math.min(...years), to: Math.max(...years) };
  }, [history.data]);

  return (
    <div className="space-y-3">
      <div>
        <h3 className="flex items-center gap-2 font-display text-xl tracking-wide">
          <Medal className="size-5 text-primary" />
          Monthly wins hall of fame
        </h3>
        <p className="text-xs text-muted-foreground">
          {span ? `Every month since ${span.from} · tap a punter for their months` : "All-time monthly champions"}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No monthly champions recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {rows.map((row, index) => {
            const style = teamStyle(row.member?.team ?? "");
            const expanded = open === row.key;
            return (
              <div key={row.key} className={`rounded-xl border border-l-4 border-border bg-card ${style.edge}`}>
                <button
                  type="button"
                  onClick={() => setOpen(expanded ? null : row.key)}
                  className="flex w-full items-center gap-3 p-3 text-left"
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
                  <ChevronDown
                    className={`size-4 shrink-0 text-muted-foreground transition-transform ${expanded ? "rotate-180" : ""}`}
                  />
                </button>
                {expanded ? (
                  <div className="flex flex-wrap gap-1.5 border-t border-border px-3 py-2">
                    {row.months.map((m) => (
                      <span
                        key={`${m.year}-${m.month}`}
                        className="rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground"
                      >
                        {MONTH_LABELS[m.month - 1]} {m.year} · {money(m.amount)}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
