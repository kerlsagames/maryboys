CREATE TABLE public.spend_adjustments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  season_year integer NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  note text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, season_year)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.spend_adjustments TO authenticated;
GRANT ALL ON public.spend_adjustments TO service_role;

ALTER TABLE public.spend_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view spend adjustments"
ON public.spend_adjustments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can insert spend adjustments"
ON public.spend_adjustments FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update spend adjustments"
ON public.spend_adjustments FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete spend adjustments"
ON public.spend_adjustments FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER spend_adjustments_set_updated_at
BEFORE UPDATE ON public.spend_adjustments
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();