UPDATE public.bets
SET event_start = '2026-08-23T09:00:00+00'::timestamptz,
    needs_admin = true,
    settlement_note = COALESCE(settlement_note, '') || ' Start time corrected: AFL round games run Fri-Sun, confirm exact time.'
WHERE id = '168ac9fe-8254-4696-9708-3bab2da439ed';

UPDATE public.bet_legs
SET event_start = '2026-08-23T09:00:00+00'::timestamptz
WHERE bet_id = '168ac9fe-8254-4696-9708-3bab2da439ed' AND event_start < '2026-08-21T00:00:00+00'::timestamptz;