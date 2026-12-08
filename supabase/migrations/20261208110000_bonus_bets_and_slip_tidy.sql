-- Bookmaker bonus bets are the bookie's money. They stay on the board, but the
-- stake no longer counts as spend. Slip readings that picked up icons or two
-- horse numbers get tidied, and Camo's misread Presser win is put back to a loss.

-- Tidy a selection the same way the slip reader does: drop %, barrier brackets
-- and a second leading number, then title-case a runner that was shouted.
CREATE OR REPLACE FUNCTION public.tidy_selection(raw text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  parts text[];
  part text;
  built text := '';
  cloth text;
  name text;
  letters text;
BEGIN
  IF raw IS NULL OR btrim(raw) = '' THEN
    RETURN COALESCE(raw, '');
  END IF;

  parts := regexp_split_to_array(raw, '[[:space:]]+\+[[:space:]]+');
  FOREACH part IN ARRAY parts LOOP
    part := replace(part, '%', ' ');
    part := regexp_replace(part, '\([[:space:]]*[0-9]{1,2}[[:space:]]*\)', ' ', 'g');
    part := regexp_replace(part, '^[^A-Za-z0-9]+', '');
    part := regexp_replace(part, '[^A-Za-z0-9.'']+$', '');
    part := regexp_replace(part, '[[:space:]]+', ' ', 'g');
    part := btrim(part);

    IF part ~ '^[0-9]{1,2}\.?[[:space:]]+[0-9]{1,2}\.' THEN
      part := regexp_replace(part, '^[0-9]{1,2}\.?[[:space:]]+([0-9]{1,2}\.[[:space:]]*)', '\1');
      part := regexp_replace(part, '[[:space:]]+', ' ', 'g');
      part := btrim(part);
    END IF;

    IF part ~ '^[0-9]{1,2}\.[[:space:]]+[A-Za-z]' THEN
      cloth := substring(part from '^([0-9]{1,2}\.)');
      name := btrim(substring(part from '^[0-9]{1,2}\.[[:space:]]*(.*)$'));
      letters := regexp_replace(name, '[^A-Za-z]', '', 'g');
      IF length(letters) >= 3 AND (letters = lower(letters) OR letters = upper(letters)) THEN
        name := initcap(lower(name));
      END IF;
      part := cloth || ' ' || name;
    END IF;

    built := CASE WHEN built = '' THEN part ELSE built || ' + ' || part END;
  END LOOP;

  RETURN btrim(built);
END;
$$;

-- The Presser slip was read as ")5. Presser" and settled as a win. It lost.
UPDATE public.bet_legs
SET
  status = 'lost',
  settlement_note = 'Presser did not win. The slip was misread.'
WHERE status = 'won'
  AND selection ~* 'presser'
  AND (
    selection ~ '[%()\[\]{}<>|*#^~\\]'
    OR selection ~ '^[0-9]{1,2}[[:space:]]+[0-9]'
    OR selection ~ '^[^A-Za-z0-9]'
  );

UPDATE public.bets
SET
  selection = CASE
    WHEN selection ~* 'presser'
      AND (
        selection ~ '[%()\[\]{}<>|*#^~\\]'
        OR selection ~ '^[0-9]{1,2}[[:space:]]+[0-9]'
        OR selection ~ '^[^A-Za-z0-9]'
      )
    THEN '5. Presser'
    ELSE selection
  END,
  status = 'lost',
  actual_return = 0,
  settlement_note = 'Presser did not win. The slip was misread and the result had been put through as a win.',
  settlement_source = 'corrected',
  needs_admin = false
WHERE status = 'won'
  AND (
    (
      selection ~* 'presser'
      AND (
        selection ~ '[%()\[\]{}<>|*#^~\\]'
        OR selection ~ '^[0-9]{1,2}[[:space:]]+[0-9]'
        OR selection ~ '^[^A-Za-z0-9]'
      )
    )
    OR EXISTS (
      SELECT 1
      FROM public.bet_legs AS leg
      WHERE leg.bet_id = bets.id
        AND leg.selection ~* 'presser'
        AND leg.status = 'lost'
        AND leg.settlement_note = 'Presser did not win. The slip was misread.'
    )
  );

UPDATE public.bets
SET selection = public.tidy_selection(selection)
WHERE selection IS DISTINCT FROM public.tidy_selection(selection);

UPDATE public.bet_legs
SET selection = public.tidy_selection(selection)
WHERE selection IS DISTINCT FROM public.tidy_selection(selection);

DROP FUNCTION public.tidy_selection(text);

ALTER TABLE public.bets
  ADD COLUMN IF NOT EXISTS is_bonus boolean NOT NULL DEFAULT false;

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
  old_stake numeric;
  new_stake numeric;
BEGIN
  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    SELECT p.member_key INTO m_key FROM public.profiles p WHERE p.id = NEW.user_id;
    m_year := EXTRACT(YEAR FROM NEW.placed_at)::int;
  END IF;
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT p.member_key INTO old_key FROM public.profiles p WHERE p.id = OLD.user_id;
    old_year := EXTRACT(YEAR FROM OLD.placed_at)::int;
  END IF;

  -- A bookmaker bonus token is not the punter's money, so it never hits spend.
  IF old_key IS NOT NULL THEN
    old_stake := CASE WHEN COALESCE(OLD.is_bonus, false) THEN 0 ELSE COALESCE(OLD.stake, 0) END;
    UPDATE public.season_totals
    SET total_staked = GREATEST(total_staked - old_stake, 0),
        total_won = GREATEST(total_won - CASE WHEN OLD.status = 'won' THEN COALESCE(OLD.actual_return, 0) ELSE 0 END, 0)
    WHERE member_key = old_key AND season_year = old_year;
  END IF;

  IF m_key IS NOT NULL THEN
    new_stake := CASE WHEN COALESCE(NEW.is_bonus, false) THEN 0 ELSE COALESCE(NEW.stake, 0) END;
    INSERT INTO public.season_totals (member_key, season_year, total_staked, total_won)
    VALUES (
      m_key,
      m_year,
      new_stake,
      CASE WHEN NEW.status = 'won' THEN COALESCE(NEW.actual_return, 0) ELSE 0 END
    )
    ON CONFLICT (member_key, season_year) DO UPDATE
      SET total_staked = public.season_totals.total_staked + new_stake,
          total_won = public.season_totals.total_won + CASE WHEN NEW.status = 'won' THEN COALESCE(NEW.actual_return, 0) ELSE 0 END;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bets_tally_season ON public.bets;
CREATE TRIGGER bets_tally_season
AFTER INSERT OR DELETE OR UPDATE OF stake, status, actual_return, user_id, placed_at, is_bonus
ON public.bets
FOR EACH ROW EXECUTE FUNCTION public.tally_bet_to_season();

-- Slips that already say they're a bonus, plus Kerls' latest $5, which was a token.
UPDATE public.bets
SET is_bonus = true
WHERE is_bonus = false
  AND (
    selection ~* 'bonus bet|free bet|bet return|bonus cash'
    OR COALESCE(event_name, '') ~* 'bonus bet|free bet|bet return|bonus cash'
    OR COALESCE(settlement_note, '') ~* 'bonus bet|free bet|bet return|bonus cash'
  );

UPDATE public.bets AS bet
SET is_bonus = true
WHERE bet.id = (
  SELECT latest.id
  FROM public.bets AS latest
  JOIN public.profiles AS profile ON profile.id = latest.user_id
  WHERE profile.display_name ILIKE 'kerls%'
    AND latest.stake = 5
    AND latest.is_bonus = false
  ORDER BY latest.placed_at DESC, latest.created_at DESC
  LIMIT 1
);

-- A bonus that was paid as stake × odds handed back money the bookie never paid.
UPDATE public.bets
SET
  actual_return = ROUND((stake * (odds - 1))::numeric, 2),
  potential_return = ROUND((stake * (odds - 1))::numeric, 2)
WHERE is_bonus
  AND status = 'won'
  AND actual_return IS NOT NULL
  AND abs(actual_return - ROUND((stake * odds)::numeric, 2)) < 0.05;

UPDATE public.bets
SET potential_return = ROUND((stake * (odds - 1))::numeric, 2)
WHERE is_bonus
  AND status <> 'won';
