
CREATE TABLE public.chat_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.chat_messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  emoji text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, user_id, emoji)
);
GRANT SELECT, INSERT, DELETE ON public.chat_reactions TO authenticated;
GRANT ALL ON public.chat_reactions TO service_role;
ALTER TABLE public.chat_reactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read club reactions" ON public.chat_reactions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members react as themselves" ON public.chat_reactions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members remove their own reactions" ON public.chat_reactions FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TABLE public.season_honours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_label text NOT NULL UNIQUE,
  season_order integer NOT NULL,
  winning_team text,
  winning_pct numeric,
  winners jsonb NOT NULL DEFAULT '[]'::jsonb,
  losing_team text,
  losing_pct numeric,
  losers jsonb NOT NULL DEFAULT '[]'::jsonb,
  hall_of_shame_member text,
  hall_of_shame_pct numeric,
  biggest_win_member text,
  biggest_win_amount numeric,
  best_individual_member text,
  best_individual_pct numeric,
  total_club_pct numeric,
  most_awards_member text,
  most_awards_count integer,
  most_penalties_member text,
  most_penalties_count integer,
  total_penalties integer,
  shirt_trophy_member text,
  shirt_trophy_count integer,
  shirt_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.season_honours TO authenticated;
GRANT ALL ON public.season_honours TO service_role;
ALTER TABLE public.season_honours ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view honour roll" ON public.season_honours FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage honour roll" ON public.season_honours FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.side_bet_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_label text NOT NULL,
  season_order integer NOT NULL,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'other',
  detail text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.side_bet_games TO authenticated;
GRANT ALL ON public.side_bet_games TO service_role;
ALTER TABLE public.side_bet_games ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view side bets" ON public.side_bet_games FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage side bets" ON public.side_bet_games FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.side_bet_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.side_bet_games(id) ON DELETE CASCADE,
  member_name text NOT NULL,
  selection text,
  score numeric,
  placing_label text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.side_bet_results TO authenticated;
GRANT ALL ON public.side_bet_results TO service_role;
ALTER TABLE public.side_bet_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members view side bet results" ON public.side_bet_results FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage side bet results" ON public.side_bet_results FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_side_bet_results_game ON public.side_bet_results(game_id);
CREATE INDEX idx_chat_reactions_message ON public.chat_reactions(message_id);
