ALTER FUNCTION public.record_app_open() SECURITY INVOKER;
ALTER FUNCTION public.record_app_time(integer) SECURITY INVOKER;
GRANT SELECT, INSERT, UPDATE ON public.app_opens TO authenticated;