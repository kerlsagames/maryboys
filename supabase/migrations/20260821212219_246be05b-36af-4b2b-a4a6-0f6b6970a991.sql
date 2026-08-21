ALTER TABLE public.club_penalties ADD COLUMN IF NOT EXISTS is_super boolean NOT NULL DEFAULT false;

UPDATE public.club_penalties SET is_super = true WHERE member_key = 'DAZ' AND season_year = 2026;

CREATE TABLE IF NOT EXISTS public.bet_reactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bet_id uuid NOT NULL REFERENCES public.bets(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  emoji text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (bet_id, user_id, emoji)
);

GRANT SELECT, INSERT, DELETE ON public.bet_reactions TO authenticated;
GRANT ALL ON public.bet_reactions TO service_role;

ALTER TABLE public.bet_reactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can see bet reactions" ON public.bet_reactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can add their own bet reactions" ON public.bet_reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members can remove their own bet reactions" ON public.bet_reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);