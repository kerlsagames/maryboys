CREATE TABLE public.club_payments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  amount numeric NOT NULL,
  paid_on date NOT NULL DEFAULT current_date,
  note text,
  recorded_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_payments TO authenticated;
GRANT ALL ON public.club_payments TO service_role;

ALTER TABLE public.club_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members can view all payments"
ON public.club_payments FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins can add payments"
ON public.club_payments FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update payments"
ON public.club_payments FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete payments"
ON public.club_payments FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX club_payments_user_idx ON public.club_payments (user_id, paid_on DESC);