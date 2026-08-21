import type { MemberWin } from "@/hooks/useHistoryData";

export type FunFact = {
  id: string;
  headline: string;
  figure: string;
  detail: string;
  tone: "good" | "bad" | "odd";
};

const DAY = 24 * 60 * 60 * 1000;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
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

function cash(amount: number) {
  return amount.toLocaleString("en-AU", { style: "currency", currency: "AUD", maximumFractionDigits: 2 });
}

function days(a: string, b: string) {
  return Math.round((new Date(b).getTime() - new Date(a).getTime()) / DAY);
}

function nice(date: string) {
  return new Date(date).toLocaleDateString("en-AU", { day: "numeric", month: "short", year: "numeric" });
}

function seasonLabel(year: number) {
  if (year > 2022) return String(year);
  return `${String(year - 1).slice(2)}-${String(year).slice(2)}`;
}

/**
 * Digs every oddity we can defend out of the club's full winning-bet history.
 * Everything here recalculates the moment a new win is settled.
 */
export function buildFunFacts(wins: MemberWin[], nameFor: (key: string) => string): FunFact[] {
  const dated = wins
    .filter((win) => win.bet_date && win.amount > 0)
    .sort((a, b) => (a.bet_date ?? "").localeCompare(b.bet_date ?? ""));
  if (dated.length === 0) return [];

  const facts: FunFact[] = [];
  const push = (fact: FunFact) => facts.push(fact);

  // ---- Longest drought between two wins ------------------------------------
  const byMember = new Map<string, MemberWin[]>();
  for (const win of dated) {
    const list = byMember.get(win.member_key) ?? [];
    list.push(win);
    byMember.set(win.member_key, list);
  }

  type Gap = { key: string; gap: number; from: string; to: string };
  let drought: Gap | null = null;
  // Same idea, but ignoring gaps that span a season the punter sat out — those
  // are absences, not droughts.
  let activeDrought: Gap | null = null;
  for (const [key, list] of byMember) {
    for (let i = 1; i < list.length; i += 1) {
      const prev = list[i - 1]!;
      const next = list[i]!;
      const gap = days(prev.bet_date!, next.bet_date!);
      const candidate: Gap = { key, gap, from: prev.bet_date!, to: next.bet_date! };
      if (!drought || gap > drought.gap) drought = candidate;
      const seasonsApart = next.season_year - prev.season_year;
      if (seasonsApart <= 1 && (!activeDrought || gap > activeDrought.gap)) activeDrought = candidate;
    }
  }
  if (drought) {
    push({
      id: "drought",
      headline: "Longest drought between wins",
      figure: `${drought.gap} days`,
      detail: `${nameFor(drought.key)} went from ${nice(drought.from)} to ${nice(drought.to)} without collecting a cent — time away from the comp included. That's ${(drought.gap / 365).toFixed(1)} years.`,
      tone: "bad",
    });
  }
  if (activeDrought && (!drought || activeDrought.gap !== drought.gap)) {
    push({
      id: "drought-active",
      headline: "Longest drought while actually in the comp",
      figure: `${activeDrought.gap} days`,
      detail: `${nameFor(activeDrought.key)} fronted up the whole time and still went ${nice(activeDrought.from)} to ${nice(activeDrought.to)} without a winner.`,
      tone: "bad",
    });
  }

  // ---- Current drought -----------------------------------------------------
  const today = new Date().toISOString().slice(0, 10);
  let cold: { key: string; gap: number; last: string } | null = null;
  for (const [key, list] of byMember) {
    const last = list[list.length - 1]!.bet_date!;
    const gap = days(last, today);
    if (!cold || gap > cold.gap) cold = { key, gap, last };
  }
  if (cold && cold.gap > 0) {
    push({
      id: "cold",
      headline: "Coldest man in the club right now",
      figure: `${cold.gap} days dry`,
      detail: `${nameFor(cold.key)} hasn't had a winner since ${nice(cold.last)}. Somebody check he's still alive.`,
      tone: "bad",
    });
  }

  // ---- Smallest and biggest wins ------------------------------------------
  const smallest = dated.reduce((min, win) => (win.amount < min.amount ? win : min), dated[0]!);
  push({
    id: "smallest",
    headline: "Smallest win ever recorded",
    figure: cash(smallest.amount),
    detail: `${nameFor(smallest.member_key)} — "${smallest.description}" on ${nice(smallest.bet_date!)}. Not even a schooner.`,
    tone: "odd",
  });

  const biggest = dated.reduce((max, win) => (win.amount > max.amount ? win : max), dated[0]!);
  push({
    id: "biggest",
    headline: "Biggest single collect ever",
    figure: cash(biggest.amount),
    detail: `${nameFor(biggest.member_key)} — "${biggest.description}" on ${nice(biggest.bet_date!)}. Still being talked about.`,
    tone: "good",
  });

  push({
    id: "ratio",
    headline: "Biggest win vs smallest win",
    figure: `${Math.round(biggest.amount / Math.max(smallest.amount, 0.01)).toLocaleString("en-AU")}x`,
    detail: `You'd need ${Math.round(biggest.amount / Math.max(smallest.amount, 0.01)).toLocaleString("en-AU")} of the club's worst-ever winners to match its best one.`,
    tone: "odd",
  });

  // ---- Volume --------------------------------------------------------------
  const total = dated.reduce((sum, win) => sum + win.amount, 0);
  push({
    id: "total",
    headline: "Collected since day one",
    figure: cash(total),
    detail: `${dated.length.toLocaleString("en-AU")} winning bets from ${nice(dated[0]!.bet_date!)} to ${nice(dated[dated.length - 1]!.bet_date!)}, averaging ${cash(total / dated.length)} a pop.`,
    tone: "good",
  });

  const winCounts = [...byMember.entries()].sort((a, b) => b[1].length - a[1].length);
  const mostWins = winCounts[0];
  if (mostWins) {
    push({
      id: "most-wins",
      headline: "Most winning bets all time",
      figure: `${mostWins[1].length} wins`,
      detail: `${nameFor(mostWins[0])} has more winners than anyone, worth ${cash(mostWins[1].reduce((sum, w) => sum + w.amount, 0))}.`,
      tone: "good",
    });
  }
  const fewestWins = winCounts[winCounts.length - 1];
  if (fewestWins && winCounts.length > 1) {
    push({
      id: "fewest-wins",
      headline: "Fewest winning bets all time",
      figure: `${fewestWins[1].length} wins`,
      detail: `${nameFor(fewestWins[0])} brings up the rear. Every single one of them is on the record.`,
      tone: "bad",
    });
  }

  // ---- Hot streaks ---------------------------------------------------------
  let streak: { key: string; run: number; from: string; to: string } | null = null;
  for (const [key, list] of byMember) {
    let run = 1;
    let start = list[0]!.bet_date!;
    for (let i = 1; i < list.length; i += 1) {
      const gap = days(list[i - 1]!.bet_date!, list[i]!.bet_date!);
      if (gap <= 3) {
        run += 1;
      } else {
        run = 1;
        start = list[i]!.bet_date!;
      }
      if (!streak || run > streak.run) {
        streak = { key, run, from: start, to: list[i]!.bet_date! };
      }
    }
  }
  if (streak && streak.run > 2) {
    push({
      id: "streak",
      headline: "Hottest run of winners",
      figure: `${streak.run} in a row`,
      detail: `${nameFor(streak.key)} collected ${streak.run} times inside three days of each other, ${nice(streak.from)} to ${nice(streak.to)}.`,
      tone: "good",
    });
  }

  // ---- Single days ---------------------------------------------------------
  const perMemberDay = new Map<string, { key: string; amount: number; count: number }>();
  const clubDay = new Map<string, { amount: number; count: number }>();
  const weekday = new Array(7).fill(0) as number[];
  const monthCount = new Array(12).fill(0) as number[];
  const perSeason = new Map<number, { count: number; amount: number }>();
  let tiddlers = new Map<string, number>();

  for (const win of dated) {
    const date = win.bet_date!;
    const mk = `${win.member_key}|${date}`;
    const cell = perMemberDay.get(mk) ?? { key: win.member_key, amount: 0, count: 0 };
    cell.amount += win.amount;
    cell.count += 1;
    perMemberDay.set(mk, cell);

    const club = clubDay.get(date) ?? { amount: 0, count: 0 };
    club.amount += win.amount;
    club.count += 1;
    clubDay.set(date, club);

    const parsed = new Date(`${date}T00:00:00`);
    weekday[parsed.getDay()] = (weekday[parsed.getDay()] ?? 0) + 1;
    monthCount[parsed.getMonth()] = (monthCount[parsed.getMonth()] ?? 0) + 1;

    const season = perSeason.get(win.season_year) ?? { count: 0, amount: 0 };
    season.count += 1;
    season.amount += win.amount;
    perSeason.set(win.season_year, season);

    if (win.amount < 10) tiddlers.set(win.member_key, (tiddlers.get(win.member_key) ?? 0) + 1);
  }

  const bestMemberDay = [...perMemberDay.entries()].sort((a, b) => b[1].amount - a[1].amount)[0];
  if (bestMemberDay) {
    const [mk, cell] = bestMemberDay;
    push({
      id: "member-day",
      headline: "Best single day by one punter",
      figure: cash(cell.amount),
      detail: `${nameFor(cell.key)} on ${nice(mk.split("|")[1]!)} — ${cell.count} winner${cell.count === 1 ? "" : "s"} in the one day.`,
      tone: "good",
    });
  }

  const bestClubDay = [...clubDay.entries()].sort((a, b) => b[1].amount - a[1].amount)[0];
  if (bestClubDay) {
    push({
      id: "club-day",
      headline: "Best day the club has ever had",
      figure: cash(bestClubDay[1].amount),
      detail: `${nice(bestClubDay[0])} — ${bestClubDay[1].count} winning bets landed across the whole club on the one date.`,
      tone: "good",
    });
  }

  const busiestDay = [...clubDay.entries()].sort((a, b) => b[1].count - a[1].count)[0];
  if (busiestDay && busiestDay[0] !== bestClubDay?.[0]) {
    push({
      id: "busiest-day",
      headline: "Most winners on one date",
      figure: `${busiestDay[1].count} winners`,
      detail: `${nice(busiestDay[0])} was carnage — ${cash(busiestDay[1].amount)} collected between the boys.`,
      tone: "good",
    });
  }

  const luckyDay = weekday.indexOf(Math.max(...weekday));
  const worstDay = weekday.indexOf(Math.min(...weekday));
  push({
    id: "weekday",
    headline: "The club's luckiest day of the week",
    figure: DAY_NAMES[luckyDay]!,
    detail: `${weekday[luckyDay]} winners have landed on a ${DAY_NAMES[luckyDay]}, against just ${weekday[worstDay]} on a ${DAY_NAMES[worstDay]}.`,
    tone: "odd",
  });

  const luckyMonth = monthCount.indexOf(Math.max(...monthCount));
  push({
    id: "month",
    headline: "Biggest month for winners",
    figure: MONTH_NAMES[luckyMonth]!,
    detail: `${monthCount[luckyMonth]} of the club's ${dated.length} all-time winners have come in ${MONTH_NAMES[luckyMonth]}.`,
    tone: "odd",
  });

  const seasons = [...perSeason.entries()];
  const bigSeason = seasons.sort((a, b) => b[1].amount - a[1].amount)[0];
  if (bigSeason) {
    push({
      id: "season-high",
      headline: "Fattest season on record",
      figure: cash(bigSeason[1].amount),
      detail: `${seasonLabel(bigSeason[0])} produced ${bigSeason[1].count} winners. Nothing since has come close.`,
      tone: "good",
    });
  }
  const leanSeason = [...perSeason.entries()].sort((a, b) => a[1].amount - b[1].amount)[0];
  if (leanSeason && leanSeason[0] !== bigSeason?.[0]) {
    push({
      id: "season-low",
      headline: "Leanest season on record",
      figure: cash(leanSeason[1].amount),
      detail: `${seasonLabel(leanSeason[0])} — only ${leanSeason[1].count} winning bets the whole way through.`,
      tone: "bad",
    });
  }

  const tiddlerKing = [...tiddlers.entries()].sort((a, b) => b[1] - a[1])[0];
  if (tiddlerKing) {
    push({
      id: "tiddlers",
      headline: "King of the sub-$10 collect",
      figure: `${tiddlerKing[1]} tiny wins`,
      detail: `${nameFor(tiddlerKing[0])} has banked ${tiddlerKing[1]} winners worth less than ten bucks. A craft entirely his own.`,
      tone: "odd",
    });
  }

  // ---- Cash-outs and refunds ----------------------------------------------
  const cashouts = dated.filter((win) => /cash\s?out|cashed out|refund|money back/i.test(win.description));
  if (cashouts.length > 0) {
    const worst = cashouts.reduce((min, win) => (win.amount < min.amount ? win : min), cashouts[0]!);
    push({
      id: "cashouts",
      headline: "Cash-outs and refunds logged as wins",
      figure: `${cashouts.length}`,
      detail: `The bravest of them: ${nameFor(worst.member_key)} banking ${cash(worst.amount)} on ${nice(worst.bet_date!)} and calling it a win.`,
      tone: "odd",
    });
  }

  // ---- Descriptions -------------------------------------------------------
  const multis = dated.filter((win) => /multi/i.test(win.description));
  if (multis.length > 0) {
    push({
      id: "multis",
      headline: "Share of winners that were multis",
      figure: `${Math.round((multis.length / dated.length) * 100)}%`,
      detail: `${multis.length} of the club's ${dated.length} winners had "multi" in the description, worth ${cash(multis.reduce((sum, w) => sum + w.amount, 0))}.`,
      tone: "odd",
    });
  }

  const longest = dated.reduce((max, win) => (win.description.length > max.description.length ? win : max), dated[0]!);
  push({
    id: "longest-description",
    headline: "Longest bet description ever written",
    figure: `${longest.description.length} characters`,
    detail: `${nameFor(longest.member_key)}: "${longest.description}" — ${cash(longest.amount)} on ${nice(longest.bet_date!)}.`,
    tone: "odd",
  });

  // ---- Anniversaries ------------------------------------------------------
  const firstWin = dated[0]!;
  push({
    id: "first-win",
    headline: "The very first recorded winner",
    figure: cash(firstWin.amount),
    detail: `${nameFor(firstWin.member_key)} — "${firstWin.description}" on ${nice(firstWin.bet_date!)}. Everything since is his fault.`,
    tone: "good",
  });

  const clubAge = days(firstWin.bet_date!, today);
  push({
    id: "age",
    headline: "Days the Maryboys have been at it",
    figure: `${clubAge.toLocaleString("en-AU")} days`,
    detail: `That's a winning bet every ${(clubAge / dated.length).toFixed(1)} days on average, for ${(clubAge / 365).toFixed(1)} years straight.`,
    tone: "odd",
  });

  return facts;
}
