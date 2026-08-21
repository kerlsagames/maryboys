CREATE TABLE public.club_penalties (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  member_key text NOT NULL REFERENCES public.club_members(member_key) ON DELETE CASCADE,
  season_year integer NOT NULL DEFAULT 2026,
  reason text,
  occurred_on date NOT NULL DEFAULT (now() AT TIME ZONE 'Australia/Sydney')::date,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_penalties TO authenticated;
GRANT ALL ON public.club_penalties TO service_role;

ALTER TABLE public.club_penalties ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can read penalties" ON public.club_penalties
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Stewards can add penalties" ON public.club_penalties
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'admin')
    OR auth.uid() = '5077acb1-5ec1-49d4-b7c9-2532834c7e90'::uuid
  );

CREATE POLICY "Stewards can edit penalties" ON public.club_penalties
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR auth.uid() = '5077acb1-5ec1-49d4-b7c9-2532834c7e90'::uuid
  );

CREATE POLICY "Stewards can remove penalties" ON public.club_penalties
  FOR DELETE TO authenticated
  USING (
    public.has_role(auth.uid(), 'admin')
    OR auth.uid() = '5077acb1-5ec1-49d4-b7c9-2532834c7e90'::uuid
  );

CREATE INDEX club_penalties_member_season_idx ON public.club_penalties (season_year, member_key);