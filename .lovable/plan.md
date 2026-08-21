# Club kitty ledger — bank transfers, no card fees

Card payments would cost roughly 1.7% + 30c each (a $40 top-up nets about $39.02), so instead members transfer straight to Aram's account and the app keeps the books. Zero fees, zero provider verification, and everyone can see who's square.

## What members see

- New **Pay in** screen showing Aram's payment details (BSB, account number, account name, and a PayID if he has one) with a one-tap **Copy** button for each, plus a reminder to put their nickname in the reference.
- Below that, their own ledger: total paid in, total bet, and balance left.
- A **"I've transferred $X"** button so they can log the transfer themselves — it records as *pending* until Aram confirms it landed.

## What everyone sees

- **Kitty** summary: total in the pot this season, each member's paid-in vs staked, sorted by who's furthest behind.
- **Penalties** gains a paid column — green when a member's paid-in covers their bets, red when they owe, with the dollar figure they're short.
- Pending (unconfirmed) transfers show with a faded/clock marker so nobody's credited before the money's actually there.

## What Aram and you get as commissioners

- **Confirm** or **reject** any pending transfer with one tap.
- **Add payment** manually — pick a member, enter amount, date and note (covers cash, or someone who forgets to log it).
- Edit or delete any ledger entry if something's recorded wrong.
- Optional: a nudge in the notifications bell when someone's balance goes negative.

## Where the account details live

Stored in the existing club settings so Aram (or you) can edit them in **Admin** without a code change — no hardcoding his bank details. They're only visible to signed-in members, never on the public landing page.

## Technical notes

1. New `club_payments` table: `user_id`, `amount`, `paid_on`, `method` (transfer | cash), `status` (pending | confirmed | rejected), `note`, `logged_by`, `confirmed_by`, `confirmed_at`. RLS: all members read confirmed rows and their own pending rows; members insert only their own pending rows; admins update/delete and insert confirmed rows.
2. Add `payto_bsb`, `payto_account`, `payto_name`, `payto_payid` to `club_settings`, admin-writable, member-readable.
3. Kitty balance = confirmed paid-in + `bonus_credits` − staked, reusing the existing `season_totals` figures so nothing double-counts against the ladder.
4. New route `_authenticated/kitty.tsx` for the club view and `_authenticated/pay-in.tsx` for the member view, linked from the mobile menu and from **My Month**.
5. Admin confirmation controls follow the existing `BetResultControls.tsx` pattern for consistency.
6. No payment provider is enabled, so nothing to verify and no fees at all.

If you ever want cards later (a member overseas, or someone who won't do transfers), it's a small add-on on top of this same ledger.
