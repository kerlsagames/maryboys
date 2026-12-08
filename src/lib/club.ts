import type { Tables } from "@/integrations/supabase/types";
import { payoutFor } from "@/lib/grading";

export type Bet = Tables<"bets">;
export type BetLeg = Tables<"bet_legs">;
export type Profile = Tables<"profiles">;
export type ChatMessage = Tables<"chat_messages">;
export type HistoricalSeason = Tables<"historical_seasons">;

export const MARKET_TYPES = [
  { value: "h2h", label: "Head to head / match winner" },
  { value: "line", label: "Line / handicap" },
  { value: "total", label: "Total points (over / under)" },
  { value: "multi", label: "Multi" },
  { value: "racing", label: "Racing" },
  { value: "other", label: "Other / player prop" },
] as const;

export const SPORTS = [
  "AFL",
  "NRL",
  "Soccer",
  "Basketball",
  "Cricket",
  "Tennis",
  "Horse Racing",
  "Greyhounds",
  "Other",
] as const;

/** Club team colours — used to colour-code members on the ladder. */
const TEAM_STYLES: Record<string, { dot: string; text: string; chip: string; edge: string }> = {
  "Hanks Heroes": {
    dot: "bg-chart-1",
    text: "text-chart-1",
    chip: "border-chart-1/40 bg-chart-1/15 text-chart-1",
    edge: "border-l-chart-1",
  },
  "Puma Pants": {
    dot: "bg-chart-4",
    text: "text-chart-4",
    chip: "border-chart-4/40 bg-chart-4/15 text-chart-4",
    edge: "border-l-chart-4",
  },
  "Jurassic Park": {
    dot: "bg-chart-2",
    text: "text-chart-2",
    chip: "border-chart-2/40 bg-chart-2/15 text-chart-2",
    edge: "border-l-chart-2",
  },
};

const FALLBACK_TEAM_STYLE = {
  dot: "bg-muted-foreground",
  text: "text-muted-foreground",
  chip: "border-border bg-muted text-muted-foreground",
  edge: "border-l-border",
};

export function teamStyle(team: string | null | undefined) {
  return (team && TEAM_STYLES[team]) || FALLBACK_TEAM_STYLE;
}

/** Stake that comes out of a punter's own kitty. A bookmaker bonus bet doesn't. */
export function spendOf(bet: { stake: number; is_bonus?: boolean | null }) {
  return bet.is_bonus ? 0 : Number(bet.stake);
}

/** Cash still to come if a pending bet wins. Bonus bets return the profit only. */
export function collectOf(bet: {
  stake: number;
  odds: number;
  is_bonus?: boolean | null;
  potential_return?: number | null;
}) {
  if (bet.is_bonus) return payoutFor("won", Number(bet.stake), Number(bet.odds), true);
  if (bet.potential_return != null && Number(bet.potential_return) > 0) return Number(bet.potential_return);
  return payoutFor("won", Number(bet.stake), Number(bet.odds), false);
}

/** Profit against the punter's own money. A lost bonus bet didn't cost them the stake. */
export function profitOf(bet: { stake: number; is_bonus?: boolean | null; actual_return: number | null }) {
  return Number(bet.actual_return ?? 0) - spendOf(bet);
}

export function money(value: number | null | undefined) {
  const n = Number(value ?? 0);
  return n.toLocaleString("en-AU", { style: "currency", currency: "AUD", minimumFractionDigits: 2 });
}

export function signedMoney(value: number) {
  return `${value >= 0 ? "+" : "-"}${money(Math.abs(value))}`;
}

export function odds(value: number | null | undefined) {
  return Number(value ?? 0).toFixed(2);
}

export function monthKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function monthRange(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function monthLabel(date = new Date()) {
  return date.toLocaleDateString("en-AU", { month: "long", year: "numeric" });
}

export type BetTotals = {
  bets: number;
  staked: number;
  returned: number;
  profit: number;
  settled: number;
  won: number;
  pending: number;
  strikeRate: number;
  roi: number;
};

export function totalsFor(bets: Bet[]): BetTotals {
  const staked = bets.reduce((sum, bet) => sum + spendOf(bet), 0);
  const returned = bets.reduce((sum, bet) => sum + Number(bet.actual_return ?? 0), 0);
  const settled = bets.filter((bet) => bet.status !== "pending" && bet.status !== "void").length;
  const won = bets.filter((bet) => bet.status === "won").length;
  const pending = bets.filter((bet) => bet.status === "pending").length;
  return {
    bets: bets.length,
    staked,
    returned,
    profit: returned - staked,
    settled,
    won,
    pending,
    strikeRate: settled ? (won / settled) * 100 : 0,
    roi: staked ? ((returned - staked) / staked) * 100 : 0,
  };
}

export function statusTone(status: string) {
  switch (status) {
    case "won":
      return "bg-success/15 text-success border-success/30";
    case "lost":
      return "bg-destructive/15 text-destructive border-destructive/30";
    case "void":
      return "bg-muted text-muted-foreground border-border";
    default:
      return "bg-primary/15 text-primary border-primary/30";
  }
}

export function formatKickoff(value: string | null) {
  if (!value) return "Time TBC";
  return new Date(value).toLocaleString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function timeAgo(value: string) {
  const diff = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(value).toLocaleDateString("en-AU", { day: "numeric", month: "short" });
}
