ALTER FUNCTION public.has_role(uuid, public.app_role) SECURITY INVOKER;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY "Only admins can add roles"
ON public.user_roles FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can update roles"
ON public.user_roles FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Only admins can remove roles"
ON public.user_roles FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.penalty_stewards (
  user_id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.penalty_stewards TO authenticated;
GRANT ALL ON public.penalty_stewards TO service_role;
ALTER TABLE public.penalty_stewards ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members can view penalty stewards"
ON public.penalty_stewards FOR SELECT TO authenticated
USING (true);

INSERT INTO public.penalty_stewards (user_id)
VALUES ('5077acb1-5ec1-49d4-b7c9-2532834c7e90');

DROP POLICY "Stewards can add penalties" ON public.club_penalties;
DROP POLICY "Stewards can edit penalties" ON public.club_penalties;
DROP POLICY "Stewards can remove penalties" ON public.club_penalties;

CREATE POLICY "Stewards can add penalties"
ON public.club_penalties FOR INSERT TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.penalty_stewards s WHERE s.user_id = auth.uid())
);
CREATE POLICY "Stewards can edit penalties"
ON public.club_penalties FOR UPDATE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.penalty_stewards s WHERE s.user_id = auth.uid())
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.penalty_stewards s WHERE s.user_id = auth.uid())
);
CREATE POLICY "Stewards can remove penalties"
ON public.club_penalties FOR DELETE TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (SELECT 1 FROM public.penalty_stewards s WHERE s.user_id = auth.uid())
);