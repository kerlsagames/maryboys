-- Each photo unlocks only that month's shortfall. The month is on the job.
-- The bank is the 200 at-home challenges. Richie's first one is the dog bed.

ALTER TABLE public.bet_beggar_tasks
  ADD COLUMN IF NOT EXISTS for_month date,
  ADD COLUMN IF NOT EXISTS unlock_amount numeric;

-- Nothing has a photo yet. Replace the lump-sum jobs with one row per missed month.
DELETE FROM public.bet_beggar_tasks
WHERE submitted_at IS NULL AND photo_path IS NULL;

INSERT INTO public.bet_beggar_tasks (user_id, challenge, for_month, unlock_amount)
SELECT p.id, v.challenge, v.for_month::date, v.unlock_amount
FROM (VALUES
  ('SKIP', '2026-03-01', 40, $bb$The Remote Command. Pointing the TV remote at something that isn't a TV (like the dog or the microwave) with extreme determination.$bb$),
  ('SKIP', '2026-04-01', 40, $bb$The Bread Squeeze. Testing loaf freshness by aggressively squeezing a loaf of sliced bread against your face with closed eyes.$bb$),
  ('SKIP', '2026-05-01', 40, $bb$The Gutter Inspector. Head poking out of a skylight or resting on top of the gutter, looking bewildered by what's up there.$bb$),
  ('SKIP', '2026-06-01', 40, $bb$The Apology Bouquet. Kneeling on the kitchen tiles holding a single wilted piece of celery (or a toilet brush) like a romantic offering, looking up with tearful, desperate puppy-dog eyes.$bb$),
  ('SKIP', '2026-07-01', 40, $bb$The BBQ Guard. Standing at an unlit, closed BBQ wearing an apron, holding tongs in defense position like a samurai guard.$bb$),
  ('GRIFFO', '2026-09-01', 40, $bb$The Doorframe Lean. Leaning heavily against a doorframe, hand over your brow, looking exhausted by the mere concept of having to take out the recycling.$bb$),
  ('GRIFFO', '2026-11-01', 30, $bb$The Going Nowhere Suitcase. Fully dressed in holiday tropical shirt, swim shorts, snorkel, and backpack, sitting on a suitcase in the laundry.$bb$),
  ('RICHIE', '2026-09-01', 15, $bb$The Dog Bed Attempt. Curled up tightly inside the dog's bed on the floor, trying to make yourself as small as possible while looking deeply apologetic.$bb$),
  ('RICHIE', '2026-10-01', 40, $bb$The Hairline Assessment. Pulling your hair back with both hands while staring into the camera with wide, desperate is-it-moving-back eyes.$bb$),
  ('RICHIE', '2026-11-01', 30, $bb$The Chair Balance. Balancing on one leg on a dining chair while trying to reach a high shelf, looking terrified.$bb$),
  ('HAWTHORN', '2026-11-01', 40, $bb$The Check the Time. Lying on your side on the couch, looking at your watch with an expression of sheer, existential boredom.$bb$),
  ('CAMO', '2026-10-01', 20, $bb$The Tree Branch Hug. Clinging like a koala to a low tree branch, 30cm off the ground, looking terrified.$bb$),
  ('CAMO', '2026-11-01', 20, $bb$The Floor Slump. Sitting on the floor with your back against the couch, holding a single sock, wondering where your life went.$bb$),
  ('SANGA', '2026-11-01', 40, $bb$The Nostalgia Album. Sitting on the floor in reading glasses, hugging an old, dusty footy boot to your chest with eyes closed, lost in tearful memories of 2003 reserve-grade glory.$bb$),
  ('DAZ', '2026-11-01', 20, $bb$The Popcorn Catch. Throwing a piece of popcorn up to catch it in your mouth, caught in the photo with your mouth open, failing miserably.$bb$),
  ('TUCKA', '2026-11-01', 10, $bb$The Kitchen Bench Hop. Sitting on the kitchen counter with your legs dangling, swinging your feet like a bored teenager.$bb$)
) AS v(member_key, for_month, unlock_amount, challenge)
JOIN public.profiles p ON upper(p.member_key) = v.member_key
WHERE NOT EXISTS (
  SELECT 1 FROM public.bet_beggar_tasks t
  WHERE t.user_id = p.id AND t.for_month = v.for_month::date
);

DELETE FROM public.bet_beggar_locks WHERE released_at IS NULL;

INSERT INTO public.bet_beggar_locks (user_id, amount)
SELECT user_id, SUM(unlock_amount)
FROM public.bet_beggar_tasks
WHERE submitted_at IS NULL AND unlock_amount IS NOT NULL AND unlock_amount > 0
GROUP BY user_id
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.release_bet_beggar_lock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  month_note text;
BEGIN
  IF NEW.submitted_at IS NULL OR OLD.submitted_at IS NOT NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.unlock_amount IS NOT NULL AND NEW.unlock_amount > 0 THEN
    month_note := CASE
      WHEN NEW.for_month IS NULL THEN 'Bet beggar photo is in. This money is unlocked.'
      ELSE to_char(NEW.for_month, 'FMMonth YYYY') || '. This photo unlocked that month.'
    END;
    INSERT INTO public.bonus_credits (user_id, amount, note, expires_at)
    VALUES (
      NEW.user_id,
      NEW.unlock_amount,
      month_note,
      now() + interval '365 days'
    );
  END IF;

  UPDATE public.bet_beggar_locks
  SET amount = GREATEST(amount - COALESCE(NEW.unlock_amount, 0), 0)
  WHERE user_id = NEW.user_id AND released_at IS NULL;

  IF NOT EXISTS (
    SELECT 1 FROM public.bet_beggar_tasks
    WHERE user_id = NEW.user_id AND submitted_at IS NULL
  ) THEN
    UPDATE public.bet_beggar_locks
    SET released_at = now()
    WHERE user_id = NEW.user_id AND released_at IS NULL;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.release_bet_beggar_lock() FROM PUBLIC, anon, authenticated;
