CREATE TABLE public.bonus_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  granted_by uuid,
  note text,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bonus_credits TO authenticated;
GRANT ALL ON public.bonus_credits TO service_role;
ALTER TABLE public.bonus_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view bonus credits" ON public.bonus_credits
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage bonus credits" ON public.bonus_credits
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER bonus_credits_set_updated_at BEFORE UPDATE ON public.bonus_credits
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();