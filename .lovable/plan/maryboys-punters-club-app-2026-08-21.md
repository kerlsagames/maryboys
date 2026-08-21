# Maryboys — Punters Club App

A private app for 12 club members. Bets are placed on Ladbrokes as normal, then captured in Maryboys by uploading the bet slip screenshot, which AI reads into structured bet data.

## The Ladbrokes reality

Ladbrokes has no public API and no way to hold a shared logged-in session inside an app. So the app does not log into Ladbrokes. Instead:

1. Member taps **Place Bet** — opens Ladbrokes (their app or browser, where the shared club account is already signed in).
2. They place the bet there.
3. They screenshot the bet confirmation and upload it to Maryboys.
4. AI reads the slip and pre-fills the bet; member confirms; it's logged under their name with the screenshot attached as a receipt.

If full automatic sync ever matters more than staying on Ladbrokes, Betfair is the only mainstream agency with a real public betting API. Not part of this build.

## What gets built

**Accounts and identity**
- Email + password login, session stays signed in on the device (no re-login each visit).
- 12 member profiles: display name, avatar, join date.
- Everything a member does is stamped with their name.
- Admin role for settling bets and managing members.

**Place bet + slip capture**
- Place Bet button deep-links out to Ladbrokes.
- Upload screenshot (camera or gallery). AI extracts: event/market, selection, bet type (single/multi/each-way), stake, odds, potential return, placed time.
- Confirm-and-edit screen before saving — nothing is logged from a bad read.
- Screenshot stored and viewable on the bet forever.
- Manual entry fallback if a slip won't read.

**Live and past bets**
- Live feed of pending bets: who placed it, what, stake, odds, potential return.
- Past bets, filterable by member, date, sport, result.
- Every bet shows the member's name and their slip.

**Automatic settlement**
- Each bet is stored as structured data: sport, competition, teams/runners, market type, line, event date and time.
- After the event start time passes, a scheduled job looks up the final result from a sports results feed and grades the bet itself.
- It settles immediately: won/lost is set and the return is calculated from stake x odds. The bet shows "auto-settled" plus the score it used, so it can be checked.
- Auto-gradable: head-to-head/match winner, line/handicap, totals (over/under), and multis where every leg is one of those.
- Not auto-gradable, so these drop into an admin queue: first scorer and player props, racing, cash outs, voids, and bonus/promo bets. Coverage also varies by sport — mainstream leagues (AFL, NRL, soccer, cricket, major esports) resolve reliably; niche competitions may not have a feed and fall back to the queue.
- Admin can override any auto-settled bet, and every override is recorded.
- Leaderboard ranks members on profit/loss, strike rate, ROI, total staked, biggest win.
- Toggle between this month, this season, all time.

**$40 monthly budget tracker**
- Each member has a $40 monthly allowance, resets on the 1st.
- Live remaining balance per member; progress bar on their profile and the feed.
- Warning when a bet would exceed the remaining allowance.
- Reminders: mid-month and end-of-month nudge if money is unspent, plus an alert when they hit $40.

**Chat**
- Single club chat room, real-time, with member names and avatars.
- Bets can be shared into chat so the banter attaches to the bet.

**History tab (15 years)**
- Long-run view: yearly profit/loss, strike rate, ROI, best/worst years.
- Per-member all-time percentages and head-to-head comparison.
- Charts for cumulative profit over time.
- Bulk import so existing records (spreadsheet or CSV) can be loaded in as historical seasons — the app will accept an import file whenever you're ready with it; nothing is invented.

## Technical notes

- Lovable Cloud for database, auth, file storage (bet slip images) and server logic.
- Tables: `profiles`, `bets`, `bet_legs`, `bet_settlements`, `monthly_allowances`, `chat_messages`, `historical_seasons`, `user_roles` (roles in a separate table, never on the profile). Bets store normalised sport, competition, participants, market, line and event start time so they can be matched to a result.
- Row-level security throughout: members read club data, write only their own bets and messages; only admins settle bets or edit others' records.
- Slip reading uses a vision model through Lovable AI in a server function — the image goes to the server, comes back as structured JSON, and the member confirms before insert. Failed reads fall back to manual entry rather than erroring out.
- Auto-settlement is a scheduled server job: it picks up pending bets whose event start time has passed, queries a sports results API, matches the fixture (team-name aliasing where needed), grades the market, calculates the return from stake x odds, and writes a settlement row flagged `source: auto` with the score it used. Anything it can't match or grade after a grace period is flagged for the admin queue instead of being guessed. Results API choice and key are set up in step 4; some sports may need a paid feed for full coverage.
- Reminders run as a scheduled job checking remaining allowance and writing in-app notifications.
- Chat and the live bet feed use realtime subscriptions.
- No scraping, no stored Ladbrokes credentials, no automated interaction with Ladbrokes.

## Build order

1. Cloud setup, auth, member profiles, roles, app shell and navigation.
2. Bet capture: Place Bet link, screenshot upload, AI slip reading, confirm screen.
3. Live and past bet feeds.
4. Settlement: auto-grading job + results feed, admin queue and overrides, leaderboard.
5. $40 budget tracking and reminders.
6. Chat.
7. History tab and CSV import.
