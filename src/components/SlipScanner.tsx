import { useEffect, useMemo, useState } from "react";

/** General-purpose sledges served up once the machine has read your slip. */
const QUIPS = [
  "Good luck. You'll need it.",
  "Hopefully you don't end up on the bottom with bets like that.",
  "The machine read it twice and still doesn't believe you.",
  "Bold. Wrong, probably. But bold.",
  "That slip smells like a penalty.",
  "Ticket scanned. Dignity: pending.",
  "We've seen worse. Not many, but we've seen worse.",
  "Your kitty just flinched.",
  "This one's going straight in the losing bets museum.",
  "Somewhere, a bookmaker just bought a boat.",
  "Confident? The machine isn't.",
  "Cheers for the donation.",
  "One for the write-up, this.",
  "Scanner nearly jammed laughing.",
  "The ladder is watching. It's not impressed.",
  "Big odds, small hope.",
  "You've done the research. Allegedly.",
  "If this lands, we'll never hear the end of it.",
  "That's a Sunday-morning-regret shape of bet.",
  "Machine says: hmmmm.",
  "Locked in. No takesies-backsies.",
  "Statistically speaking… let's not.",
  "The lads will have opinions about this one.",
  "Strong chance you're funding someone's shirt award.",
  "It's not gambling if you're this sure. It is, though.",
  "Ticket scanned. Prayers optional but encouraged.",
  "Your season kitty says hello and goodbye.",
  "That's a brave use of forty bucks.",
  "The green light is for the scanner, not your chances.",
  "Slip read. Now go pretend you're calm.",
  "That ticket just sighed.",
  "The bookies sent a thank-you card.",
  "Mate, even your phone is shaking its head.",
  "Bold strategy. Let's see if it pays off.",
  "Your season kitty just asked for a refund.",
  "This bet has 'write-up material' written all over it.",
  "Somewhere a ladder rung just snapped.",
  "The machine recommends counselling.",
  "Not all heroes wear capes. Some just donate.",
  "That's a lot of faith for not a lot of form.",
  "Your future self is already angry.",
  "If this gets up, I'll eat my membership card.",
  "The odds are longer than Richie's drought.",
  "Bookmaker's kid is getting a new bike.",
  "Scan complete. Common sense: not found.",
  "That's one way to keep the kitty light.",
  "The lads are going to roast this for weeks.",
  "Hope you kept the receipt.",
  "This slip is already in the hall of shame.",
  "The green light means it scanned, not that it's good.",
  "Your selection has less support than a three-legged stool.",
  "Machine just whispered 'yikes'.",
  "That's a brave way to say goodbye to money.",
  "If confidence paid rent, you'd still be short.",
  "The club treasurer is crying happy tears.",
  "This one belongs in a museum. The bad one.",
  "Even the scanner did a double-take.",
  "Your tipster owes you an apology.",
  "That's not a bet, it's a donation with extra steps.",
  "The ladder hopes you're sitting down.",
  "Good thing the season is long... for recovery.",
  "Your kitty is now on a diet.",
  "This selection was last seen in 2014.",
  "The bookmaker didn't even flinch.",
  "If underdogs could talk, they'd ask you to stop.",
  "That's a paddlin'.",
  "Your season summary just got a chapter.",
  "The machine suggests a stiff drink.",
  "Hope is not a strategy, but here we are.",
  "This bet's got 'penalty' written all over it.",
  "The club is taking donations, apparently.",
  "Your selection just filed a restraining order.",
  "Even the pixels look nervous.",
  "That's a long way to fall if it misses.",
  "The write-up committee is taking notes.",
  "If this lands, the sun might not come up tomorrow.",
  "Your kitty called. It wants a divorce.",
  "The scanner beeped out the tune to 'Taps'.",
  "That's one for the blooper reel.",
  "The machine is legally required to say 'good luck'.",
];

/** Extra-spicy sledges reserved for when the odds are over $10. */
const BIG_ODDS_QUIPS = [
  "Wow, big odds. Trying to buy a small country with that win?",
  "Those odds are so long they need their own postcode.",
  "If this gets up, you're buying the next three rounds. Minimum.",
  "Big odds, big dreams, big disappointment.",
  "That's not a bet, that's a moonshot with a stapler.",
  "You're either a genius or about to be a cautionary tale.",
  "The bookie already wrote the obituary for this one.",
  "Those odds say 'lottery ticket' more than 'investment'.",
  "If it lands, retire. If it doesn't, pretend it never happened.",
  "Big odds mean big stories. Usually sad ones.",
  "You're basically funding the bookmaker's holiday home.",
  "Those odds are longer than the line at the bar on cup day.",
  "One small step for man, one giant leap for your kitty.",
  "If this wins, the ladder might need a ladder.",
  "That's the kind of bet that starts legends. Or memes.",
];

function pickQuip(odds?: number | null) {
  const pool = odds && odds > 10 ? BIG_ODDS_QUIPS : QUIPS;
  return pool[Math.floor(Math.random() * pool.length)]!;
}

type Phase = "reading" | "done";

export function SlipScanner({ phase, count = 1 }: { phase: Phase; count?: number }) {
  const [dots, setDots] = useState(1);
  const [quip, setQuip] = useState(() => QUIPS[Math.floor(Math.random() * QUIPS.length)]!);

  useEffect(() => {
    if (phase !== "reading") return;
    const id = window.setInterval(() => setDots((d) => (d % 3) + 1), 350);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === "done") setQuip(QUIPS[Math.floor(Math.random() * QUIPS.length)]!);
  }, [phase, count]);

  const bars = useMemo(
    () => Array.from({ length: 22 }, (_, i) => (i * 7919) % 5 > 2),
    [],
  );

  const reading = phase === "reading";

  return (
    <div className="pixel-scanner mt-4 rounded-xl border-2 border-border bg-[#0d1117] p-4 text-[#c9f7d2]">
      <div className="flex items-center justify-between gap-2">
        <span className="pixel-font text-[10px] tracking-[0.2em] text-[#6ee7a8]/80">
          MARYBOYS SLIP-O-MATIC 3000
        </span>
        <span className="flex items-center gap-1.5">
          <i className={`scan-led ${reading ? "led-amber" : "led-green"}`} aria-hidden />
          <span className="pixel-font text-[9px] tracking-[0.16em]">
            {reading ? "BUSY" : "READY"}
          </span>
        </span>
      </div>

      {/* The machine */}
      <div className="relative mx-auto mt-4 w-full max-w-[280px]">
        {/* slip feeding in */}
        <div className="relative h-16 overflow-hidden">
          <div className={`slip-ticket ${reading ? "slip-feeding" : "slip-fed"}`}>
            <div className="slip-line" />
            <div className="slip-line short" />
            <div className="slip-line" />
            <div className="slip-barcode">
              {bars.map((thick, i) => (
                <span key={i} style={{ width: thick ? 3 : 1 }} />
              ))}
            </div>
          </div>
        </div>

        {/* slot + body */}
        <div className="machine-body">
          <div className="machine-slot">
            {reading ? <div className="scan-beam" /> : null}
          </div>
          <div className="machine-screen">
            <p className="pixel-font text-[10px] leading-4">
              {reading
                ? `READING TICKET${".".repeat(dots)}`
                : `TICKET SCANNED${count > 1 ? ` x${count}` : ""}`}
            </p>
            <p className="pixel-font mt-1 text-[9px] leading-4 text-[#6ee7a8]/70">
              {reading ? "DO NOT REMOVE SLIP" : "CHECK DETAILS BELOW"}
            </p>
          </div>
          <div className="machine-lights">
            <i className={`scan-led ${reading ? "led-amber" : "led-dim"}`} aria-hidden />
            <i className={`scan-led ${reading ? "led-dim" : "led-green"}`} aria-hidden />
            <i className="scan-led led-dim" aria-hidden />
          </div>
        </div>
      </div>

      <div aria-live="polite" className="mt-4 text-center">
        {reading ? (
          <div className="scan-progress" aria-hidden>
            <span />
          </div>
        ) : (
          <div className="animate-scale-in rounded-lg border-2 border-[#ffd166] bg-[#ffd166] px-3 py-3 shadow-[0_0_0_4px_rgba(255,209,102,0.18)]">
            <p className="pixel-font text-[9px] tracking-[0.2em] text-[#3a2a00]">SLIP-O-MATIC SAYS</p>
            <p className="pixel-font mt-2 text-[12px] leading-5 text-[#140f00] sm:text-[13px] sm:leading-6">
              “{quip}”
            </p>
          </div>
        )}
      </div>

    </div>
  );
}
