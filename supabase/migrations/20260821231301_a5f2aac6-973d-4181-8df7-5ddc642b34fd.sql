CREATE TABLE public.app_opens (
  user_id uuid NOT NULL PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  opens integer NOT NULL DEFAULT 0,
  first_open_at timestamp with time zone NOT NULL DEFAULT now(),
  last_open_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.app_opens TO authenticated;
GRANT ALL ON public.app_opens TO service_role;

ALTER TABLE public.app_opens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view app opens"
ON public.app_opens FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TRIGGER app_opens_set_updated_at
BEFORE UPDATE ON public.app_opens
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.record_app_open()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN;
  END IF;
  INSERT INTO public.app_opens (user_id, opens)
  VALUES (auth.uid(), 1)
  ON CONFLICT (user_id) DO UPDATE
    SET opens = public.app_opens.opens + 1,
        last_open_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.record_app_open() FROM public;
GRANT EXECUTE ON FUNCTION public.record_app_open() TO authenticated;