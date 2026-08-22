CREATE OR REPLACE FUNCTION public.record_app_open()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;
  INSERT INTO public.app_opens (user_id, opens)
  VALUES (auth.uid(), 1)
  ON CONFLICT (user_id) DO UPDATE
    SET opens = app_opens.opens + 1,
        last_open_at = now();
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.record_app_open() FROM anon;