-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'member');

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY,
  display_name text NOT NULL,
  avatar_url text,
  joined_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Members can view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can create their own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Members can update their own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Members can view roles" ON public.user_roles
  FOR SELECT TO authenticated USING (true);

-- Bets
CREATE TABLE public.bets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  sport text,
  competition text,
  event_name text,
  home_team text,
  away_team text,
  selection text NOT NULL,
  market_type text NOT NULL DEFAULT 'other',
  line numeric,
  bet_type text NOT NULL DEFAULT 'single',
  stake numeric NOT NULL CHECK (stake > 0),
  odds numeric NOT NULL CHECK (odds > 0),
  potential_return numeric,
  event_start timestamptz,
  status text NOT NULL DEFAULT 'pending',
  actual_return numeric,
  settled_at timestamptz,
  settled_by uuid,
  settlement_source text,
  settlement_note text,
  slip_path text,
  placed_at timestamptz NOT NULL DEFAULT now(),
  auto_attempts integer NOT NULL DEFAULT 0,
  needs_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bets TO authenticated;
GRANT ALL ON public.bets TO service_role;
ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view all club bets" ON public.bets
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can add their own bets" ON public.bets
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members can edit their pending bets" ON public.bets
  FOR UPDATE TO authenticated
  USING ((auth.uid() = user_id AND status = 'pending') OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK ((auth.uid() = user_id) OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Members can delete their pending bets" ON public.bets
  FOR DELETE TO authenticated
  USING ((auth.uid() = user_id AND status = 'pending') OR public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.bet_legs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bet_id uuid NOT NULL REFERENCES public.bets(id) ON DELETE CASCADE,
  sport text,
  competition text,
  event_name text,
  home_team text,
  away_team text,
  selection text NOT NULL,
  market_type text NOT NULL DEFAULT 'other',
  line numeric,
  odds numeric,
  event_start timestamptz,
  status text NOT NULL DEFAULT 'pending',
  settlement_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bet_legs TO authenticated;
GRANT ALL ON public.bet_legs TO service_role;
ALTER TABLE public.bet_legs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view all bet legs" ON public.bet_legs
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can add legs to their own bets" ON public.bet_legs
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.bets b WHERE b.id = bet_id AND b.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Members can edit legs on their pending bets" ON public.bet_legs
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.bets b WHERE b.id = bet_id AND b.user_id = auth.uid() AND b.status = 'pending')
    OR public.has_role(auth.uid(), 'admin')
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.bets b WHERE b.id = bet_id AND b.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );
CREATE POLICY "Members can delete legs on their pending bets" ON public.bet_legs
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM public.bets b WHERE b.id = bet_id AND b.user_id = auth.uid() AND b.status = 'pending')
    OR public.has_role(auth.uid(), 'admin')
  );

-- Chat
CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 2000),
  bet_id uuid REFERENCES public.bets(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can read club chat" ON public.chat_messages
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Members can post as themselves" ON public.chat_messages
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Members can delete their own messages" ON public.chat_messages
  FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Historical seasons
CREATE TABLE public.historical_seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  member_name text NOT NULL,
  season_year integer NOT NULL,
  bets_count integer NOT NULL DEFAULT 0,
  wins integer NOT NULL DEFAULT 0,
  total_staked numeric NOT NULL DEFAULT 0,
  total_returned numeric NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.historical_seasons TO authenticated;
GRANT ALL ON public.historical_seasons TO service_role;
ALTER TABLE public.historical_seasons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view club history" ON public.historical_seasons
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage club history" ON public.historical_seasons
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  body text,
  kind text NOT NULL DEFAULT 'info',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read their own notifications" ON public.notifications
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Members mark their own notifications read" ON public.notifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Club settings
CREATE TABLE public.club_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  monthly_allowance numeric NOT NULL DEFAULT 40,
  ladbrokes_url text NOT NULL DEFAULT 'https://www.ladbrokes.com.au/',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.club_settings TO authenticated;
GRANT ALL ON public.club_settings TO service_role;
ALTER TABLE public.club_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members read club settings" ON public.club_settings
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins update club settings" ON public.club_settings
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.club_settings (id) VALUES (true);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER bets_set_updated_at BEFORE UPDATE ON public.bets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Profile + member role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'member')
  ON CONFLICT (user_id, role) DO NOTHING;

  -- first member of the club becomes admin
  IF (SELECT count(*) FROM public.user_roles WHERE role = 'admin') = 0 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Indexes
CREATE INDEX bets_user_idx ON public.bets (user_id);
CREATE INDEX bets_status_idx ON public.bets (status);
CREATE INDEX bets_placed_idx ON public.bets (placed_at DESC);
CREATE INDEX chat_created_idx ON public.chat_messages (created_at DESC);

-- Realtime
ALTER TABLE public.chat_messages REPLICA IDENTITY FULL;
ALTER TABLE public.bets REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.bets;