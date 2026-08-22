import { useEffect, useMemo, useState } from "react";

/** 30 rotating sledges served up once the machine has read your slip. */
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
];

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
