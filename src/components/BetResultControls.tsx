import { Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

type Props = {
  betId: string;
  status?: "won" | "lost";
  amount?: number;
};

/**
 * Commish-only control on a settled bet: jump to the full bet editor where the
 * details, result and payout can all be corrected in one spot.
 */
export function BetResultControls({ betId }: Props) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return null;

  return (
    <div className="mt-2 flex justify-end">
      <Button asChild size="sm" variant="outline" className="h-8 gap-1.5">
        <Link to="/edit-bet/$betId" params={{ betId }}>
          <Pencil className="size-3.5" />
          Edit
        </Link>
      </Button>
    </div>
  );
}
