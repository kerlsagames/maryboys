import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { supabase } from "@/integrations/supabase/client";
import { CURRENT_SEASON, useRoster, useWinningBets } from "@/hooks/useSeasonData";
import { money } from "@/lib/club";
import { Button } from "@/components/ui/button";

/** Line colours cycled through the punters that are switched on. */
const PALETTE = [
  "#4a90d9",
  "#c0392b",
  "#8bb43a",
  "#e0a418",
  "#8e5bd0",
  "#16a085",
  "#e8743b",
  "#d94f8a",
  "#3d5afe",
  "#00897b",
  "#9e6b3f",
  "#607d8b",
];

/** Every season that has winning bets recorded against it. */
function useWinSeasons() {
  return useQuery({
    queryKey: ["win-seasons"],
    queryFn: async () => {
      const { data, error } = await supabase.from("winning_bets").select("season_year");
      if (error) throw error;
      const years = new Set<number>([CURRENT_SEASON]);
      for (const row of data ?? []) years.add(row.season_year);
      return [...years].sort((a, b) => b - a);
    },
  });
}

function shortDate(iso: string) {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}

/**
 * Cumulative winnings through a season, one stepped line per punter — the same
 * shape as the old spreadsheet graphs, built off winning bets and their dates.
 */
export function WinningsGraph() {
  const roster = useRoster();
  const seasons = useWinSeasons();
  const [season, setSeason] = useState(CURRENT_SEASON);
  const wins = useWinningBets(season);
  const [hidden, setHidden] = useState<string[]>([]);

  const members = useMemo(() => {
    const totals = new Map<string, number>();
    for (const win of wins.data ?? []) {
      totals.set(win.member_key, (totals.get(win.member_key) ?? 0) + win.amount);
    }
    return (roster.data ?? [])
      .filter((member) => totals.has(member.member_key))
      .map((member, index) => ({
        key: member.member_key,
        name: member.display_name,
        total: totals.get(member.member_key) ?? 0,
        colour: PALETTE[index % PALETTE.length]!,
      }))
      .sort((a, b) => b.total - a.total);
  }, [roster.data, wins.data]);

  const shown = members.filter((member) => !hidden.includes(member.key));

  /** One row per date a win landed, carrying each punter's running total. */
  const chartData = useMemo(() => {
    const dated = (wins.data ?? []).filter((win) => Boolean(win.bet_date));
    const dates = [...new Set(dated.map((win) => win.bet_date!))].sort();
    const running = new Map<string, number>();
    return dates.map((date) => {
      for (const win of dated.filter((row) => row.bet_date === date)) {
        running.set(win.member_key, (running.get(win.member_key) ?? 0) + win.amount);
      }
      const row: Record<string, string | number> = { date, label: shortDate(date) };
      for (const member of members) row[member.key] = running.get(member.key) ?? 0;
      return row;
    });
  }, [wins.data, members]);

  return (
    <section className="mt-8 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-2xl tracking-wide">Winnings through the season</h2>
          <p className="text-xs text-muted-foreground">
            Running total of every win, by the date it got up. Tap a name to hide or show a line.
          </p>
        </div>
        <div className="flex flex-wrap gap-1">
          {(seasons.data ?? [CURRENT_SEASON]).map((year) => (
            <Button
              key={year}
              size="sm"
              variant={year === season ? "default" : "outline"}
              className="h-7 px-2 text-xs"
              onClick={() => setSeason(year)}
            >
              {year}
            </Button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {members.map((member) => {
          const off = hidden.includes(member.key);
          return (
            <button
              key={member.key}
              type="button"
              onClick={() =>
                setHidden((current) =>
                  current.includes(member.key)
                    ? current.filter((key) => key !== member.key)
                    : [...current, member.key],
                )
              }
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-opacity ${
                off ? "border-border text-muted-foreground opacity-50" : "border-border text-foreground"
              }`}
            >
              <span className="size-2 rounded-full" style={{ backgroundColor: member.colour }} />
              {member.name}
              <span className="text-muted-foreground">{money(member.total)}</span>
            </button>
          );
        })}
      </div>

      {chartData.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">
          No dated wins recorded for the {season} season yet.
        </p>
      ) : (
        <div className="mt-3 h-[340px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
              <CartesianGrid stroke="hsl(var(--border))" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                interval="preserveStartEnd"
                minTickGap={18}
              />
              <YAxis
                tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(value: number) => `$${value}`}
              />
              <Tooltip
                contentStyle={{
                  background: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 12,
                  fontSize: 12,
                }}
                formatter={(value, name) => [money(Number(value)), String(name)]}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {shown.map((member) => (
                <Line
                  key={member.key}
                  type="stepAfter"
                  dataKey={member.key}
                  name={member.name}
                  stroke={member.colour}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
