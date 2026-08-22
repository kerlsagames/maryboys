ALTER TABLE public.app_opens ADD COLUMN IF NOT EXISTS total_seconds integer NOT NULL DEFAULT 0;

REVOKE ALL ON FUNCTION public.record_app_open() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_app_open() FROM anon;
GRANT EXECUTE ON FUNCTION public.record_app_open() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_app_time(_seconds integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  uid uuid := auth.uid();
  add_seconds integer := GREATEST(LEAST(COALESCE(_seconds, 0), 3600), 0);
BEGIN
  IF uid IS NULL OR add_seconds = 0 THEN
    RETURN;
  END IF;
  INSERT INTO public.app_opens AS ao (user_id, opens, total_seconds)
  VALUES (uid, 1, add_seconds)
  ON CONFLICT (user_id) DO UPDATE
    SET total_seconds = ao.total_seconds + add_seconds,
        last_open_at = now();
END;
$function$;

REVOKE ALL ON FUNCTION public.record_app_time(integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.record_app_time(integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.record_app_time(integer) TO authenticated, service_role;