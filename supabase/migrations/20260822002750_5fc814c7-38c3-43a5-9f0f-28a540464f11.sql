GRANT SELECT, INSERT, UPDATE ON public.app_opens TO authenticated;
GRANT ALL ON public.app_opens TO service_role;

DROP POLICY IF EXISTS "Users can view their own app opens" ON public.app_opens;
CREATE POLICY "Users can view their own app opens" ON public.app_opens
FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can start their own app opens" ON public.app_opens;
CREATE POLICY "Users can start their own app opens" ON public.app_opens
FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can bump their own app opens" ON public.app_opens;
CREATE POLICY "Users can bump their own app opens" ON public.app_opens
FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP FUNCTION IF EXISTS public.record_app_open();

CREATE OR REPLACE FUNCTION public.record_app_open()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  total integer;
BEGIN
  IF uid IS NULL THEN
    RETURN 0;
  END IF;
  INSERT INTO public.app_opens AS ao (user_id, opens)
  VALUES (uid, 1)
  ON CONFLICT (user_id) DO UPDATE
    SET opens = ao.opens + 1,
        last_open_at = now()
  RETURNING ao.opens INTO total;
  RETURN total;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.record_app_open() TO authenticated, service_role;