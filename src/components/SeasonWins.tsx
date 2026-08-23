import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

import { CURRENT_SEASON, useRoster, useSeasonTotals, useWinningBets } from "@/hooks/useSeasonData";
import { money } from "@/lib/club";
import { normalizeSport } from "@/lib/sportGroups";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";


/** Every winning bet of the current season, grouped by punter. */
export function SeasonWins() {
  const roster = useRoster();
  const totals = useSeasonTotals();
  const winners = useWinningBets();
  const [openBet, setOpenBet] = useState<string | null>(null);


  const perMember = useMemo(() => {
    return (roster.data ?? [])
      .map((member) => {
        const total = (totals.data ?? []).find((row) => row.member_key === member.member_key);
        const bets = (winners.data ?? []).filter((row) => row.member_key === member.member_key);
        const staked = Number(total?.total_staked ?? 0);
        const won = Number(total?.total_won ?? 0);
        return {
          ...member,
          staked,
          won,
          percentage: staked ? (won / staked) * 100 : 0,
          bets,
        };
      })
      .sort((a, b) => b.won - a.won);
  }, [roster.data, totals.data, winners.data]);

  return (
    <>
      <p className="mb-3 text-xs text-muted-foreground">
        {winners.data?.length ?? 0} winning bets recorded in the {CURRENT_SEASON} season.
      </p>
      <Accordion type="single" collapsible className="space-y-2">
        {perMember.map((member) => (
          <AccordionItem
            key={member.member_key}
            value={member.member_key}
            className="rounded-xl border border-border bg-card px-3"
          >
            <AccordionTrigger className="hover:no-underline">
              <div className="flex w-full items-center justify-between gap-3 pr-2 text-left">
                <div>
                  <p className="font-display text-xl tracking-wide">{member.display_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {member.bets.length} wins · {member.team}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold">{money(member.won)}</p>
                  <p className="text-xs text-muted-foreground">{member.percentage.toFixed(2)}%</p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <ul className="divide-y divide-border/60">
                {member.bets.length === 0 ? (
                  <li className="py-2 text-sm text-muted-foreground">No winners logged yet.</li>
                ) : null}
                {member.bets.map((bet) => {
                  const open = openBet === bet.id;
                  return (
                    <li key={bet.id}>
                      <button
                        type="button"
                        onClick={() => setOpenBet(open ? null : bet.id)}
                        aria-expanded={open}
                        className="flex w-full items-center justify-between gap-3 py-2 text-left"
                      >
                        <div className="min-w-0">
                          <p className="flex items-center gap-1 truncate text-sm font-medium">
                            {normalizeSport(bet.sport, bet.description)}
                            <ChevronDown
                              className={`size-3.5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                              aria-hidden
                            />
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {bet.bet_date
                              ? new Date(bet.bet_date).toLocaleDateString("en-AU", { day: "numeric", month: "short" })
                              : "Date unknown"}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-semibold text-success">
                          {money(Number(bet.amount))}
                        </span>
                      </button>
                      {open ? (
                        <p className="animate-fade-in pb-2 text-sm text-muted-foreground">{bet.description}</p>
                      ) : null}
                    </li>
                  );
                })}

              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </>
  );
}
