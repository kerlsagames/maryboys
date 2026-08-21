-- Chat messages can now be an image/GIF instead of (or as well as) text
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.chat_messages ALTER COLUMN body DROP NOT NULL;
ALTER TABLE public.chat_messages ADD CONSTRAINT chat_messages_has_content
  CHECK (COALESCE(NULLIF(btrim(body), ''), image_url) IS NOT NULL);

-- Notify the club about new bets and winners
CREATE OR REPLACE FUNCTION public.notify_club_of_bet()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  punter text;
  note_title text;
  note_body text;
  note_kind text;
BEGIN
  SELECT COALESCE(p.display_name, 'A Maryboy') INTO punter FROM public.profiles p WHERE p.id = NEW.user_id;
  punter := COALESCE(punter, 'A Maryboy');

  IF TG_OP = 'INSERT' THEN
    note_kind := 'bet_placed';
    note_title := punter || ' placed a bet';
    note_body := '$' || trim(to_char(NEW.stake, 'FM999990.00')) || ' on ' || NEW.selection
                 || ' @ ' || trim(to_char(NEW.odds, 'FM999990.00'));
  ELSIF TG_OP = 'UPDATE' AND NEW.status = 'won' AND COALESCE(OLD.status, '') <> 'won' THEN
    note_kind := 'bet_won';
    note_title := punter || ' got up!';
    note_body := NEW.selection || ' paid $' || trim(to_char(COALESCE(NEW.actual_return, 0), 'FM999990.00'));
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, title, body, kind)
  SELECT pr.id, note_title, note_body, note_kind
  FROM public.profiles pr
  WHERE note_kind = 'bet_won' OR pr.id <> NEW.user_id;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bets_notify_club ON public.bets;
CREATE TRIGGER bets_notify_club
AFTER INSERT OR UPDATE ON public.bets
FOR EACH ROW EXECUTE FUNCTION public.notify_club_of_bet();