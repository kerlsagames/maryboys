import { spendOf, type Bet } from "@/lib/club";

/**
 * Win/loss record worked out from the live bets table. Every slip logged in the
 * app is stored with its result, so unlike the historical books (wins only) this
 * can talk about losses, streaks and strike rate.
 */
export type BetRecord = {
  total: number;
  settled: number;
  wins: number;
  losses: number;
  pending: number;
  voided: number;
  strikeRate: number;
  staked: number;
  returned: number;
  profit: number;
  roi: number;
  biggestWin: Bet | null;
  biggestLoss: Bet | null;
  longestWinStreak: number;
  longestLoseStreak: number;
  currentStreak: { kind: "won" | "lost" | "none"; length: number };
};

function chronological(bets: Bet[]) {
  return [...bets]
    .filter((bet) => bet.status === "won" || bet.status === "lost")
    .sort((a, b) => a.placed_at.localeCompare(b.placed_at));
}

export function buildRecord(bets: Bet[]): BetRecord {
  const settledBets = chronological(bets);
  const wins = settledBets.filter((bet) => bet.status === "won");
  const losses = settledBets.filter((bet) => bet.status === "lost");
  const staked = bets
    .filter((bet) => bet.status !== "void")
    .reduce((sum, bet) => sum + spendOf(bet), 0);
  const returned = bets.reduce((sum, bet) => sum + Number(bet.actual_return ?? 0), 0);

  let longestWinStreak = 0;
  let longestLoseStreak = 0;
  let run = 0;
  let runKind: "won" | "lost" | null = null;
  for (const bet of settledBets) {
    const kind = bet.status === "won" ? "won" : "lost";
    if (kind === runKind) run += 1;
    else {
      run = 1;
      runKind = kind;
    }
    if (kind === "won") longestWinStreak = Math.max(longestWinStreak, run);
    else longestLoseStreak = Math.max(longestLoseStreak, run);
  }

  const biggestWin = wins.reduce<Bet | null>(
    (best, bet) =>
      !best || Number(bet.actual_return ?? 0) > Number(best.actual_return ?? 0) ? bet : best,
    null,
  );
  const cashLosses = losses.filter((bet) => !bet.is_bonus);
  const biggestLoss = cashLosses.reduce<Bet | null>(
    (worst, bet) => (!worst || Number(bet.stake) > Number(worst.stake) ? bet : worst),
    null,
  );

  return {
    total: bets.length,
    settled: settledBets.length,
    wins: wins.length,
    losses: losses.length,
    pending: bets.filter((bet) => bet.status === "pending").length,
    voided: bets.filter((bet) => bet.status === "void").length,
    strikeRate: settledBets.length ? (wins.length / settledBets.length) * 100 : 0,
    staked,
    returned,
    profit: returned - staked,
    roi: staked ? ((returned - staked) / staked) * 100 : 0,
    biggestWin,
    biggestLoss,
    longestWinStreak,
    longestLoseStreak,
    currentStreak:
      runKind && run > 0 ? { kind: runKind, length: run } : { kind: "none" as const, length: 0 },
  };
}
