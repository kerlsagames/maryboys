CREATE OR REPLACE FUNCTION public.tally_bet_to_season()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  m_key text;
  m_year integer;
  old_key text;
  old_year integer;
BEGIN
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    SELECT p.member_key INTO m_key FROM public.profiles p WHERE p.id = NEW.user_id;
    m_year := EXTRACT(YEAR FROM NEW.placed_at)::int;
  END IF;
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT p.member_key INTO old_key FROM public.profiles p WHERE p.id = OLD.user_id;
    old_year := EXTRACT(YEAR FROM OLD.placed_at)::int;
  END IF;

  -- back out the old contribution
  IF old_key IS NOT NULL THEN
    UPDATE public.season_totals
    SET total_staked = GREATEST(total_staked - COALESCE(OLD.stake, 0), 0),
        total_won = GREATEST(total_won - CASE WHEN OLD.status = 'won' THEN COALESCE(OLD.actual_return, 0) ELSE 0 END, 0)
    WHERE member_key = old_key AND season_year = old_year;
  END IF;

  -- apply the new contribution
  IF m_key IS NOT NULL THEN
    INSERT INTO public.season_totals (member_key, season_year, total_staked, total_won)
    VALUES (
      m_key,
      m_year,
      COALESCE(NEW.stake, 0),
      CASE WHEN NEW.status = 'won' THEN COALESCE(NEW.actual_return, 0) ELSE 0 END
    )
    ON CONFLICT (member_key, season_year) DO UPDATE
      SET total_staked = public.season_totals.total_staked + COALESCE(NEW.stake, 0),
          total_won = public.season_totals.total_won + CASE WHEN NEW.status = 'won' THEN COALESCE(NEW.actual_return, 0) ELSE 0 END;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS season_totals_member_season_key
  ON public.season_totals (member_key, season_year);

DROP TRIGGER IF EXISTS bets_tally_season ON public.bets;
CREATE TRIGGER bets_tally_season
AFTER INSERT OR DELETE OR UPDATE OF stake, status, actual_return, user_id, placed_at ON public.bets
FOR EACH ROW EXECUTE FUNCTION public.tally_bet_to_season();