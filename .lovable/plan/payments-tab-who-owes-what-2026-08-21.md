# Payments tab — who owes what

Money keeps changing hands the way it already does (transfers to Aram, cash, whatever). The app just keeps the books.

## Navigation change

The bottom bar swaps **Chat** for **Payments**. Chat isn't deleted — it moves into the top-right menu alongside My month, Penalties, Weekly write-ups and Team names, so it's one tap away and nothing is lost.

New bottom bar: Live · Ladder · Add bet · **Payments** · History

## The Payments board

A leaderboard of who owes what, worst offender at the top:

- Each row: member name (in their team colour), amount bet, amount paid, and **owing** — bold red when they owe, green $0 when they're square, green credit when they've paid ahead.
- Owing = total staked this season − everything credited to them.
- Top summary cards: total owed to the club, how many members are square, and the biggest debtor.
- Tapping a member expands their payment history — every credit, the date, and who recorded it.

Every member sees the whole board, so there's nowhere to hide.

## Admin adjustments

A button at the bottom of the Payments page: **Admin — make adjustments**, visible only to you and Aram.

- Pick a member, enter an amount, tap **Add money** to knock it off their owing.
- Optional date and note ("bank transfer 21 Aug", "cash at the pub", "covered by bonus").
- Also supports a negative adjustment, in case something needs reversing.
- The list of recent adjustments sits underneath with a delete option if one's recorded wrong.

## Technical notes

1. New `club_payments` table: `user_id`, `amount`, `paid_on`, `note`, `recorded_by`, `created_at`. RLS: all signed-in members read; only admins insert, update and delete (via `has_role(auth.uid(), 'admin')`). GRANTs for `authenticated` and `service_role`.
2. New route `src/routes/_authenticated/payments.tsx` for the board plus the admin panel inline (gated on `isAdmin` from `useAuth`, same pattern as `admin.tsx`).
3. `src/components/AppShell.tsx`: replace the Chat entry in `NAV` with Payments (wallet-style icon), and add Chat to `MENU` with a hint.
4. Owing is derived, not stored: staked comes from the existing `season_totals` figures for the current season, minus the sum of that member's `club_payments`. Nothing double-counts and no backfill is needed.
5. **My month** gains an "Owing" line so each member sees their own number without opening the board.
6. No payment provider, no card processing, no fees.
