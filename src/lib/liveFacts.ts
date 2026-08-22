import type { Bet } from "@/lib/club";
import { buildRecord } from "@/lib/record";
import type { FunFact } from "@/lib/funFacts";

function cash(amount: number) {
  return amount.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 2 });
}

function nice(date: string) {
  return new Date(date).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Facts that only the app-era data can answer: losses were never written down
 * before, so strike rate, losing streaks and worst beats all start here.
 */
export function buildLiveFacts(bets: Bet[], nameFor: (userId: string) => string): FunFact[] {
  const club = buildRecord(bets);
  if (club.settled === 0) return [];

  const facts: FunFact[] = [];

  facts.push({
    id: "live-record",
    headline: "Club record since the app started",
    figure: `${club.wins}–${club.losses}`,
    detail: `${club.settled} settled bets logged in the app, a ${club.strikeRate.toFixed(1)}% strike rate. First era of Maryboys history where the losses got written down too.`,
    tone: club.strikeRate >= 50 ? "good" : "bad",
  });

  facts.push({
    id: "live-roi",
    headline: "What the club has done with its kitty",
    figure: `${club.roi >= 0 ? "+" : ""}${club.roi.toFixed(1)}%`,
    detail: `${cash(club.staked)} staked, ${cash(club.returned)} collected — ${club.profit >= 0 ? "up" : "down"} ${cash(Math.abs(club.profit))} overall.`,
    tone: club.profit >= 0 ? "good" : "bad",
  });

  if (club.longestLoseStreak > 1) {
    facts.push({
      id: "live-lose-streak",
      headline: "Longest club-wide losing run",
      figure: `${club.longestLoseStreak} straight`,
      detail: `${club.longestLoseStreak} bets in a row went down across the whole club without a single collect.`,
      tone: "bad",
    });
  }

  if (club.longestWinStreak > 1) {
    facts.push({
      id: "live-win-streak",
      headline: "Longest club-wide winning run",
      figure: `${club.longestWinStreak} straight`,
      detail: `${club.longestWinStreak} settled bets in a row all got up. Nobody has repeated it since.`,
      tone: "good",
    });
  }

  if (club.biggestLoss) {
    facts.push({
      id: "live-worst-loss",
      headline: "Biggest single loss on record",
      figure: cash(Number(club.biggestLoss.stake)),
      detail: `${nameFor(club.biggestLoss.user_id)} — "${club.biggestLoss.selection}" @ ${Number(club.biggestLoss.odds).toFixed(2)} on ${nice(club.biggestLoss.placed_at)}. Gone.`,
      tone: "bad",
    });
  }

  // ---- Per-member records --------------------------------------------------
  const byUser = new Map<string, Bet[]>();
  for (const bet of bets) {
    const list = byUser.get(bet.user_id) ?? [];
    list.push(bet);
    byUser.set(bet.user_id, list);
  }

  const records = [...byUser.entries()]
    .map(([userId, list]) => ({ userId, record: buildRecord(list) }))
    .filter((entry) => entry.record.settled >= 3);

  if (records.length > 1) {
    const best = records.reduce((top, entry) =>
      entry.record.strikeRate > top.record.strikeRate ? entry : top,
    );
    const worst = records.reduce((low, entry) =>
      entry.record.strikeRate < low.record.strikeRate ? entry : low,
    );
    facts.push({
      id: "live-best-strike",
      headline: "Best strike rate in the app era",
      figure: `${best.record.strikeRate.toFixed(0)}%`,
      detail: `${nameFor(best.userId)} has won ${best.record.wins} of ${best.record.settled} settled bets. Somebody buy him a pen.`,
      tone: "good",
    });
    facts.push({
      id: "live-worst-strike",
      headline: "Worst strike rate in the app era",
      figure: `${worst.record.strikeRate.toFixed(0)}%`,
      detail: `${nameFor(worst.userId)} is ${worst.record.wins}–${worst.record.losses} since the app started tracking losses.`,
      tone: "bad",
    });

    const coldest = records.reduce((top, entry) =>
      entry.record.longestLoseStreak > top.record.longestLoseStreak ? entry : top,
    );
    if (coldest.record.longestLoseStreak > 1) {
      facts.push({
        id: "live-personal-lose-streak",
        headline: "Longest personal losing streak",
        figure: `${coldest.record.longestLoseStreak} in a row`,
        detail: `${nameFor(coldest.userId)} managed ${coldest.record.longestLoseStreak} losers back to back. A genuine achievement.`,
        tone: "bad",
      });
    }

    const onNow = records.filter((entry) => entry.record.currentStreak.kind === "lost");
    const worstNow = onNow.length
      ? onNow.reduce((top, entry) =>
          entry.record.currentStreak.length > top.record.currentStreak.length ? entry : top,
        )
      : null;
    if (worstNow && worstNow.record.currentStreak.length > 1) {
      facts.push({
        id: "live-current-lose-streak",
        headline: "On the worst run right now",
        figure: `${worstNow.record.currentStreak.length} losses deep`,
        detail: `${nameFor(worstNow.userId)} hasn't won a settled bet in his last ${worstNow.record.currentStreak.length}. Handle with care.`,
        tone: "bad",
      });
    }
  }

  return facts;
}
