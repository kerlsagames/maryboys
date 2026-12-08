-- Missed months lock the unspent money. One photo per missed month.
-- The dollars go back into the kitty only when every photo for that person is in.
-- Richie's first job is posing with the dogs.

DROP INDEX IF EXISTS public.bet_beggar_tasks_one_open;

CREATE TABLE IF NOT EXISTS public.bet_beggar_locks (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  released_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.bet_beggar_locks TO authenticated;
GRANT ALL ON public.bet_beggar_locks TO service_role;
ALTER TABLE public.bet_beggar_locks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members view bet beggar locks" ON public.bet_beggar_locks;
CREATE POLICY "Members view bet beggar locks"
  ON public.bet_beggar_locks FOR SELECT TO authenticated
  USING (true);

-- The earlier draw handed one job to the wrong blokes. Nothing has a photo yet.
DELETE FROM public.bet_beggar_tasks
WHERE submitted_at IS NULL AND photo_path IS NULL;

INSERT INTO public.bet_beggar_locks (user_id, amount)
SELECT p.id, v.amount
FROM (VALUES
  ('SKIP', 180),
  ('GRIFFO', 70),
  ('RICHIE', 70),
  ('HAWTHORN', 55),
  ('CAMO', 40),
  ('SANGA', 40),
  ('DAZ', 20),
  ('TUCKA', 10)
) AS v(member_key, amount)
JOIN public.profiles p ON upper(p.member_key) = v.member_key
ON CONFLICT (user_id) DO UPDATE
SET amount = EXCLUDED.amount
WHERE public.bet_beggar_locks.released_at IS NULL;

INSERT INTO public.bet_beggar_tasks (user_id, challenge)
SELECT p.id, v.challenge
FROM (VALUES
  ('RICHIE', $bb$Posing with the dogs. Get a photo of you posing with the dogs, lined up like a team shot.$bb$),
  ('RICHIE', $bb$Kneel outside a pub with your hands out and beg the next person through the door to put a bet on for you. Photo of the beg.$bb$),
  ('SKIP', $bb$Hold a cardboard sign that says BET BEGGAR outside a TAB. Photo, sign readable.$bb$),
  ('SKIP', $bb$Pockets turned inside out, begging a stranger to shout you a beer. Both of you in the photo if they'll stand there.$bb$),
  ('SKIP', $bb$Write BET BEGGAR on your forehead and get a photo on the floor, hands together, begging the group.$bb$),
  ('SKIP', $bb$Do a lap of the pub with an empty glass, begging for coins for your next bet. Photo of the lap.$bb$),
  ('SKIP', $bb$Shirt inside out, on your knees, hands out, somewhere public. One photo.$bb$),
  ('GRIFFO', $bb$Stand beside a busker or a donation tin with your hands out, like you're on the same shift. Photo.$bb$),
  ('GRIFFO', $bb$Get a stranger to point at your phone and pick your next horse. Photo of their finger on the screen and your face.$bb$),
  ('HAWTHORN', $bb$Sit on the kerb outside a bottleshop with a tin and the face of a man who's had a rough day. Photo.$bb$),
  ('HAWTHORN', $bb$Wear your jocks on the outside of your pants for a photo in the pub.$bb$),
  ('CAMO', $bb$Balance a pot of beer on your head and beg the bar for a photo before it falls.$bb$),
  ('CAMO', $bb$Get a photo of you asking the bouncer if you can come in for free because you're a bet beggar.$bb$),
  ('SANGA', $bb$Photo of you on all fours, being led into the pub on an imaginary leash by another Maryboy.$bb$),
  ('DAZ', $bb$Hold a sign that says I FORGOT TO BET and look appropriately ashamed. Photo in public.$bb$),
  ('TUCKA', $bb$Get a photo mid shoe-shine, polishing a stranger's shoe and looking grateful about it.$bb$)
) AS v(member_key, challenge)
JOIN public.profiles p ON upper(p.member_key) = v.member_key
WHERE NOT EXISTS (
  SELECT 1 FROM public.bet_beggar_tasks t
  WHERE t.user_id = p.id AND t.challenge = v.challenge
);

CREATE OR REPLACE FUNCTION public.release_bet_beggar_lock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining integer;
  lock_amount numeric;
BEGIN
  IF NEW.submitted_at IS NULL OR OLD.submitted_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  SELECT count(*) INTO remaining
  FROM public.bet_beggar_tasks
  WHERE user_id = NEW.user_id AND submitted_at IS NULL;

  IF remaining > 0 THEN
    RETURN NEW;
  END IF;

  UPDATE public.bet_beggar_locks
  SET released_at = now()
  WHERE user_id = NEW.user_id AND released_at IS NULL
  RETURNING amount INTO lock_amount;

  IF lock_amount IS NOT NULL AND lock_amount > 0 THEN
    INSERT INTO public.bonus_credits (user_id, amount, note, expires_at)
    VALUES (
      NEW.user_id,
      lock_amount,
      'Bet beggar photos are in. This money is unlocked.',
      now() + interval '365 days'
    );
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.release_bet_beggar_lock() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS release_bet_beggar_lock ON public.bet_beggar_tasks;
CREATE TRIGGER release_bet_beggar_lock
  AFTER UPDATE OF submitted_at ON public.bet_beggar_tasks
  FOR EACH ROW EXECUTE FUNCTION public.release_bet_beggar_lock();
