CREATE OR REPLACE FUNCTION public.is_guest_account()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT lower(coalesce((auth.jwt() ->> 'email'), '')) = 'guest@maryboys.club';
$$;