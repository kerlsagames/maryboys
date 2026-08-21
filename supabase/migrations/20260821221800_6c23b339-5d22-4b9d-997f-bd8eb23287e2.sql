CREATE OR REPLACE FUNCTION public.credit_heado_weekly()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target uuid;
BEGIN
  SELECT id INTO target FROM public.profiles WHERE member_key = 'HEADO' LIMIT 1;
  IF target IS NULL THEN
    RETURN;
  END IF;
  INSERT INTO public.club_payments (user_id, amount, paid_on, note)
  VALUES (target, 10, (now() AT TIME ZONE 'Australia/Sydney')::date, 'Weekly $10 auto payment');
END;
$$;

REVOKE ALL ON FUNCTION public.credit_heado_weekly() FROM public, anon, authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'maryboys-heado-weekly-10';
    PERFORM cron.schedule('maryboys-heado-weekly-10', '0 23 * * 2', $job$ SELECT public.credit_heado_weekly(); $job$);
  END IF;
END $$;