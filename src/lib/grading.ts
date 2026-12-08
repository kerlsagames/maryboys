export type MatchResult = {
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  eventName: string;
  date: string;
};

export type GradeOutcome = {
  status: "won" | "lost" | "void" | "pending";
  note: string;
};

export function normalise(value: string | null | undefined) {
  return (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\b(fc|afc|the|club)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Loose team-name match: one name contains the other, or they share a distinctive word. */
export function teamMatches(a: string | null | undefined, b: string | null | undefined) {
  const left = normalise(a);
  const right = normalise(b);
  if (!left || !right) return false;
  if (left === right || left.includes(right) || right.includes(left)) return true;
  const leftWords = left.split(" ").filter((word) => word.length > 3);
  const rightWords = new Set(right.split(" ").filter((word) => word.length > 3));
  return leftWords.some((word) => rightWords.has(word));
}

export type GradableBet = {
  market_type: string;
  selection: string;
  line: number | null;
  home_team: string | null;
  away_team: string | null;
};

export function gradeBet(bet: GradableBet, result: MatchResult): GradeOutcome {
  const { homeScore, awayScore } = result;
  const scoreline = `${result.homeTeam} ${homeScore} - ${awayScore} ${result.awayTeam}`;
  const selectionIsHome = teamMatches(bet.selection, result.homeTeam);
  const selectionIsAway = teamMatches(bet.selection, result.awayTeam);

  if (bet.market_type === "h2h") {
    if (homeScore === awayScore) return { status: "void", note: `Draw — ${scoreline}` };
    if (!selectionIsHome && !selectionIsAway) {
      return { status: "pending", note: "Could not match your selection to either team" };
    }
    const homeWon = homeScore > awayScore;
    const won = selectionIsHome ? homeWon : !homeWon;
    return { status: won ? "won" : "lost", note: scoreline };
  }

  if (bet.market_type === "line") {
    if (bet.line === null) return { status: "pending", note: "No line recorded" };
    if (!selectionIsHome && !selectionIsAway) {
      return { status: "pending", note: "Could not match your selection to either team" };
    }
    const margin = selectionIsHome ? homeScore - awayScore : awayScore - homeScore;
    const adjusted = margin + Number(bet.line);
    if (adjusted === 0) return { status: "void", note: `Pushed on the line — ${scoreline}` };
    return { status: adjusted > 0 ? "won" : "lost", note: scoreline };
  }

  if (bet.market_type === "total") {
    if (bet.line === null) return { status: "pending", note: "No total recorded" };
    const total = homeScore + awayScore;
    const selection = normalise(bet.selection);
    const isOver = selection.includes("over");
    const isUnder = selection.includes("under");
    if (!isOver && !isUnder) return { status: "pending", note: "Selection is not over/under" };
    if (total === Number(bet.line)) return { status: "void", note: `Exactly on the total — ${scoreline}` };
    const wentOver = total > Number(bet.line);
    return { status: isOver === wentOver ? "won" : "lost", note: `Total ${total} — ${scoreline}` };
  }

  return { status: "pending", note: "Market needs a manual result" };
}

/**
 * Cash that comes back. A bookmaker bonus bet returns the profit only — the
 * token stake is not paid out — and a voided token comes back as a token,
 * not as cash.
 */
export function payoutFor(status: string, stake: number, oddsValue: number, bonus = false) {
  if (status === "won") {
    const gross = stake * oddsValue;
    return Number((bonus ? Math.max(gross - stake, 0) : gross).toFixed(2));
  }
  if (status === "void") return bonus ? 0 : Number(stake.toFixed(2));
  return 0;
}
