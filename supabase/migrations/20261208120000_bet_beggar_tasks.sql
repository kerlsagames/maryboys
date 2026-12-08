-- A bet beggar is a photo job handed to a member. It stays open until they
-- upload the proof. The app blocks them with a popup until that photo is in.

CREATE TABLE public.bet_beggar_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  challenge text,
  revealed_at timestamptz,
  photo_path text,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL
);

-- One open job per person. A finished one can sit alongside a new one.
CREATE UNIQUE INDEX bet_beggar_tasks_one_open
  ON public.bet_beggar_tasks (user_id)
  WHERE submitted_at IS NULL;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bet_beggar_tasks TO authenticated;
GRANT ALL ON public.bet_beggar_tasks TO service_role;
ALTER TABLE public.bet_beggar_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Members view bet beggar tasks"
  ON public.bet_beggar_tasks FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins hand out bet beggar tasks"
  ON public.bet_beggar_tasks FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND NOT public.is_guest_account());

CREATE POLICY "Admins can take a bet beggar back"
  ON public.bet_beggar_tasks FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Beggar or admin updates the task"
  ON public.bet_beggar_tasks FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "guest cannot update bet beggar"
  ON public.bet_beggar_tasks AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (NOT public.is_guest_account())
  WITH CHECK (NOT public.is_guest_account());

-- A member can reveal their challenge and attach their own photo.
-- They can't rewrite the job, swap the challenge, or mark it done with no photo.
CREATE OR REPLACE FUNCTION public.bet_beggar_guard()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.has_role(auth.uid(), 'admin') THEN
    RETURN NEW;
  END IF;

  IF NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.created_by IS DISTINCT FROM OLD.created_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
     OR NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'that job is not yours to rewrite';
  END IF;

  IF OLD.submitted_at IS NOT NULL THEN
    NEW.challenge := OLD.challenge;
    NEW.revealed_at := OLD.revealed_at;
    NEW.photo_path := OLD.photo_path;
    NEW.submitted_at := OLD.submitted_at;
    RETURN NEW;
  END IF;

  IF OLD.challenge IS NOT NULL THEN
    NEW.challenge := OLD.challenge;
  END IF;

  IF OLD.revealed_at IS NOT NULL THEN
    NEW.revealed_at := OLD.revealed_at;
  END IF;

  IF NEW.photo_path IS NOT NULL AND NEW.photo_path !~ ('^' || auth.uid()::text || '/[^/]+$') THEN
    RAISE EXCEPTION 'photo has to live in your own folder';
  END IF;

  IF NEW.submitted_at IS NOT NULL AND (NEW.photo_path IS NULL OR btrim(NEW.photo_path) = '') THEN
    RAISE EXCEPTION 'upload the photo first';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.bet_beggar_guard() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER bet_beggar_guard
  BEFORE UPDATE ON public.bet_beggar_tasks
  FOR EACH ROW EXECUTE FUNCTION public.bet_beggar_guard();

INSERT INTO storage.buckets (id, name, public)
VALUES ('bet-beggar', 'bet-beggar', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Members view bet beggar photos"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'bet-beggar');

CREATE POLICY "Members upload their own bet beggar photo"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'bet-beggar'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND NOT public.is_guest_account()
  );
