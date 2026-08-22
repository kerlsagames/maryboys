CREATE OR REPLACE FUNCTION public.is_guest_account()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT lower(coalesce((auth.jwt() ->> 'email'), '')) = 'guest@maryboys.club';
$$;

CREATE POLICY "guest cannot add bets" ON public.bets AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.is_guest_account());
CREATE POLICY "guest cannot add bet legs" ON public.bet_legs AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.is_guest_account());
CREATE POLICY "guest cannot chat" ON public.chat_messages AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.is_guest_account());
CREATE POLICY "guest cannot react in chat" ON public.chat_reactions AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.is_guest_account());
CREATE POLICY "guest cannot react to bets" ON public.bet_reactions AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (NOT public.is_guest_account());