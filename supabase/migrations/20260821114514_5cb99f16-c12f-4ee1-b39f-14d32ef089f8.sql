ALTER TABLE public.profiles ADD COLUMN member_key text UNIQUE;
ALTER TABLE public.profiles ADD COLUMN team text;

CREATE TABLE public.club_members (
  member_key text PRIMARY KEY,
  display_name text NOT NULL,
  team text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.club_members TO authenticated;
GRANT ALL ON public.club_members TO service_role;
ALTER TABLE public.club_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view roster" ON public.club_members
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage roster" ON public.club_members
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.season_totals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_key text NOT NULL REFERENCES public.club_members(member_key) ON DELETE CASCADE,
  season_year integer NOT NULL,
  total_staked numeric NOT NULL DEFAULT 0,
  total_won numeric NOT NULL DEFAULT 0,
  monthly_champ_wins integer NOT NULL DEFAULT 0,
  UNIQUE (member_key, season_year)
);
GRANT SELECT ON public.season_totals TO authenticated;
GRANT ALL ON public.season_totals TO service_role;
ALTER TABLE public.season_totals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view season totals" ON public.season_totals
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage season totals" ON public.season_totals
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.monthly_champions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_year integer NOT NULL,
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  member_key text REFERENCES public.club_members(member_key) ON DELETE SET NULL,
  percentage numeric,
  UNIQUE (season_year, month)
);
GRANT SELECT ON public.monthly_champions TO authenticated;
GRANT ALL ON public.monthly_champions TO service_role;
ALTER TABLE public.monthly_champions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view monthly champions" ON public.monthly_champions
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage monthly champions" ON public.monthly_champions
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.winning_bets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_key text NOT NULL REFERENCES public.club_members(member_key) ON DELETE CASCADE,
  season_year integer NOT NULL,
  bet_date date,
  description text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.winning_bets TO authenticated;
GRANT ALL ON public.winning_bets TO service_role;
ALTER TABLE public.winning_bets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view winning bets" ON public.winning_bets
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage winning bets" ON public.winning_bets
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX winning_bets_member_idx ON public.winning_bets (member_key, season_year);