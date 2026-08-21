# Fun facts, app opens, and profile photos

## Build
- Add a **Fun Facts** tile to Extras and a new page that calculates unusual records from the club’s full win history, including longest gap between wins, smallest win, biggest win, most wins, longest winning streak, and other reliable outliers supported by the data.
- Record one app open per signed-in browser page load through a database function, without exposing usage records to ordinary members.
- Add an admin-only **App opens** section showing every linked member’s total opens and most recent open.
- Finish member profile pictures: display the seeded photo on each punter profile and allow that member or an admin to replace it securely.

## Technical details
- Store app-open totals in a new RLS-protected table. Authenticated members may invoke a narrowly scoped increment function for themselves; only admins may read totals.
- Compute fun facts from authenticated club data already stored in winning bets and roster records, so facts automatically update when results are added.
- Keep profile pictures in the private profile-picture storage area. Uploads use user-ID folders; database/storage policies enforce self-or-admin changes.
- Add route-specific metadata and preserve the existing Extras visual style and two-column layout.

## Validation
- Verify database permissions, app-open increments, admin-only visibility, profile upload controls, and Fun Facts rendering in the live app.
