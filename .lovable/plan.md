# Card payments into the club account

Members tap **Pay in**, enter any amount, pay by card on a secure hosted checkout, and the money lands in your Australian bank account (BSB + account number) as a payout. You never see or store card numbers.

## One thing to know up front

Payment providers screen what a business is collecting money for, and betting/gambling pools are a restricted category. This is a private social club kitty, not gambling services sold to the public, so it should be fine described as **club membership dues and top-ups** — but the provider makes the final call during verification. So step one is an eligibility check before any code is written. If it doesn't pass, the fallback is a manual record-keeping version (log a PayID/bank transfer against each member) which needs no provider at all.

Also: a test mode works immediately, but real money requires identity verification (your name, DOB, address, bank details) since the account is in your own name.

## How it works for members

- New **Pay in** screen: choose a preset ($20 / $40 / $80 / $120) or type any amount.
- Tap pay → hosted card checkout (Apple Pay / Google Pay included) → back to the app with a confirmation.
- Their payment appears instantly against their name.

## What everyone sees

- **My Month** gains a money-in line: total paid in, total bet, and balance remaining.
- **Penalties** gains a paid/unpaid column so the club can see who's topped up and who's running on credit — green when their paid-in amount covers their bets, red when it doesn't.
- A club-wide **Kitty** summary: total in the pot this season, per-member paid-in, and who's behind.

## What you get as commissioner

- Full payment log: who, how much, when, status.
- Ability to record a manual payment (cash or bank transfer) so the ledger stays true even when someone doesn't use a card.
- Ability to refund a payment from the app.

## Technical notes

1. Run the payment-provider eligibility check on the project, then enable the built-in Stripe integration (no Stripe account or API keys needed from you — Lovable provisions it). Individual/sole-trader accounts are supported in Australia; payouts go to the BSB/account you enter during onboarding.
2. One product ("Maryboys club top-up") with a custom-amount checkout, since payments are pay-what-you-want rather than fixed.
3. New `club_payments` table: `user_id`, `amount`, `status`, `method` (card | manual), `provider_session_id`, `paid_at`, `recorded_by`, `note`. RLS: all members read, only the payer's own card payments insert via the server, admins insert manual rows and refunds.
4. Checkout created in a server function that verifies the signed-in user, so the amount and member can't be tampered with from the browser.
5. A verified webhook route at `src/routes/api/public/payments-webhook.ts` marks payments paid — the source of truth, not the browser redirect.
6. Kitty balance = paid-in + bonus credits − staked, reusing the existing `bonus_credits` and `season_totals` logic so nothing double-counts.
7. Fees: roughly 1.7% + 30c on Australian cards, so a $40 top-up nets about $39.02. Worth mentioning to the club, or rounding the presets.
