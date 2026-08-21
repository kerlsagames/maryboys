CREATE POLICY "Admins can add bets for members" ON public.bets
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));