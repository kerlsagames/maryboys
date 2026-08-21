CREATE TABLE IF NOT EXISTS public.season_ladder_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  season_label text NOT NULL,
  season_order integer NOT NULL,
  position integer NOT NULL,
  team_name text NOT NULL,
  team_pct numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (season_label, position)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.season_ladder_teams TO authenticated;
GRANT ALL ON public.season_ladder_teams TO service_role;
ALTER TABLE public.season_ladder_teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view season ladders" ON public.season_ladder_teams FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage season ladders" ON public.season_ladder_teams FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.season_ladder_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL REFERENCES public.season_ladder_teams(id) ON DELETE CASCADE,
  member_name text NOT NULL,
  member_pct numeric,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.season_ladder_members TO authenticated;
GRANT ALL ON public.season_ladder_members TO service_role;
ALTER TABLE public.season_ladder_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view season ladder members" ON public.season_ladder_members FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage season ladder members" ON public.season_ladder_members FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_season_ladder_teams_updated_at BEFORE UPDATE ON public.season_ladder_teams FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER update_season_ladder_members_updated_at BEFORE UPDATE ON public.season_ladder_members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.season_ladder_teams (season_label, season_order, position, team_name, team_pct)
SELECT h.season_label, h.season_order, 1, h.winning_team, h.winning_pct
FROM public.season_honours h WHERE h.winning_team IS NOT NULL;

INSERT INTO public.season_ladder_members (team_id, member_name, member_pct, sort_order)
SELECT t.id,
       e.value->>'member',
       CASE WHEN jsonb_typeof(e.value->'pct') = 'number' THEN (e.value->>'pct')::numeric END,
       (e.ord - 1)::int
FROM public.season_ladder_teams t
JOIN public.season_honours h ON h.season_label = t.season_label
CROSS JOIN LATERAL jsonb_array_elements(h.winners) WITH ORDINALITY AS e(value, ord)
WHERE t.position = 1 AND jsonb_typeof(h.winners) = 'array';