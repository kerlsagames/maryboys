CREATE TABLE public.overall_winnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_key text NOT NULL REFERENCES public.club_members(member_key) ON DELETE CASCADE,
  season_label text NOT NULL,
  season_order integer NOT NULL,
  amount numeric,
  UNIQUE (member_key, season_label)
);
GRANT SELECT ON public.overall_winnings TO authenticated;
GRANT ALL ON public.overall_winnings TO service_role;
ALTER TABLE public.overall_winnings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view overall winnings" ON public.overall_winnings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage overall winnings" ON public.overall_winnings
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.overall_totals (
  member_key text PRIMARY KEY REFERENCES public.club_members(member_key) ON DELETE CASCADE,
  total_bet numeric NOT NULL DEFAULT 0,
  total_won numeric NOT NULL DEFAULT 0
);
GRANT SELECT ON public.overall_totals TO authenticated;
GRANT ALL ON public.overall_totals TO service_role;
ALTER TABLE public.overall_totals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view overall totals" ON public.overall_totals
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage overall totals" ON public.overall_totals
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.weekly_writeups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  week_of date NOT NULL DEFAULT current_date,
  body text NOT NULL,
  author_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.weekly_writeups TO authenticated;
GRANT ALL ON public.weekly_writeups TO service_role;
ALTER TABLE public.weekly_writeups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read write-ups" ON public.weekly_writeups
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage write-ups" ON public.weekly_writeups
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER weekly_writeups_set_updated_at BEFORE UPDATE ON public.weekly_writeups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();