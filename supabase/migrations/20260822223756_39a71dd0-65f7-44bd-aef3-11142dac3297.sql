-- Lock down SECURITY DEFINER functions: only the two intentional self-scoped RPCs stay callable by signed-in users.
REVOKE ALL ON FUNCTION public.record_app_open() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.record_app_time(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_app_open() TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_app_time(integer) TO authenticated;

-- Trigger-only functions must not be callable from the API at all.
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.tally_bet_to_season() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notify_club_of_bet() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.credit_heado_weekly() FROM PUBLIC, anon, authenticated;

-- Harden search_path against temp-schema shadowing.
ALTER FUNCTION public.record_app_open() SET search_path = public, pg_temp;
ALTER FUNCTION public.record_app_time(integer) SET search_path = public, pg_temp;
ALTER FUNCTION public.handle_new_user() SET search_path = public, pg_temp;
ALTER FUNCTION public.tally_bet_to_season() SET search_path = public, pg_temp;
ALTER FUNCTION public.notify_club_of_bet() SET search_path = public, pg_temp;
ALTER FUNCTION public.credit_heado_weekly() SET search_path = public, pg_temp;