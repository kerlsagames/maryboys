import { Link, useRouterState } from "@tanstack/react-router";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAuth } from "@/hooks/useAuth";
import { useBetBeggarTasks } from "@/hooks/useBetBeggar";

/**
 * Anyone with an open bet beggar job gets stopped on the way in.
 * The only way through is the button that takes them to the page.
 * It stays away once they're already on that page, and once the photo is in.
 */
export function BetBeggarGate() {
  const { userId, isGuest } = useAuth();
  const path = useRouterState({ select: (state) => state.location.pathname });
  const tasks = useBetBeggarTasks(Boolean(userId) && !isGuest);

  const mine = (tasks.data ?? []).find(
    (task) => task.user_id === userId && task.submitted_at == null,
  );
  const onPage = path === "/bet-beggar" || path.startsWith("/bet-beggar/");
  const open = Boolean(mine) && !onPage && !tasks.isError;

  return (
    <AlertDialog open={open}>
      <AlertDialogContent
        className="max-w-[22rem] gap-6 border-4 border-primary bg-card p-8 sm:max-w-md sm:rounded-3xl"
        onEscapeKeyDown={(event) => event.preventDefault()}
      >
        <AlertDialogHeader className="items-center space-y-4 text-center sm:text-center">
          <AlertDialogTitle className="font-display text-5xl leading-[0.9] tracking-wide">
            Woah now, big fella.
          </AlertDialogTitle>
          <AlertDialogDescription className="text-lg text-foreground">
            You gotta job to do first.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="sm:justify-center">
          <AlertDialogAction asChild className="h-14 w-full text-lg font-bold">
            <Link to="/bet-beggar">Take me there</Link>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
