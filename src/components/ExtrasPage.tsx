import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { AppShell } from "@/components/AppShell";

export type ExtrasSkin = "carnival" | "neon" | "tropical" | "felt" | "newsprint" | "typewriter" | "funhouse" | "mourning";

/**
 * Every Extras page runs its own skin — different surface, ink and display face —
 * so the bonus section deliberately looks nothing like the main app.
 */
export function ExtrasPage({
  skin,
  title,
  kicker,
  blurb,
  shellTitle,
  back = true,
  decoration,
  children,
}: {
  skin: ExtrasSkin;
  title?: string;
  kicker?: string;
  blurb?: string;
  shellTitle?: string;
  back?: boolean;
  decoration?: ReactNode;
  children: ReactNode;
}) {
  const hasHeader = Boolean(title || kicker || blurb);
  return (
    <AppShell title={shellTitle ?? title ?? "Extras"}>
      <div className={`extras-skin skin-${skin} -mx-4 -my-5 px-4 py-5`}>
        {decoration}
        <div className="relative">
          {back ? (
            <Link
              to="/extras"
              className="inline-flex items-center gap-1.5 rounded-full border border-current/30 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] opacity-80 transition hover:opacity-100"
            >
              <ArrowLeft className="size-3.5" /> Extras
            </Link>
          ) : null}

          {hasHeader ? (
            <header className="mt-3">
              {kicker ? (
                <p className="skin-sub text-[11px] font-bold uppercase tracking-[0.3em] opacity-80">{kicker}</p>
              ) : null}
              {title ? <h1 className="skin-title mt-1 text-3xl sm:text-4xl">{title}</h1> : null}
              {blurb ? <p className="mt-2 max-w-lg text-sm opacity-75">{blurb}</p> : null}
            </header>
          ) : null}

          <div className={hasHeader ? "mt-5" : ""}>{children}</div>
        </div>
      </div>
    </AppShell>
  );
}
