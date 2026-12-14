# Create an auction draft

Signed-in organisers can select **Create auction** on the dashboard. The form collects the auction name, sport (cricket), expected team count, purse per team, base price, bid increment, and maximum squad size. The numeric fields accept positive whole numbers. Money is entered in rupees.

The app inserts the settings into Supabase. The [A1 migration](../supabase/migrations/0001_create_auctions.sql) validates the stored values and assigns ownership and draft status. The app opens `/auctions/:id` to show the saved auction name and status. The dashboard reloads saved drafts from the owner-scoped auctions table.

## Verify

1. Confirm the A1 migration is applied, then sign in and click **Create auction**.
2. Submit a blank name, zero purse, or fractional bid increment and verify that the form blocks the submission.
3. Submit valid values and verify that CLUTCH opens the auction summary with status `draft`. Refresh to verify that the summary still loads.
4. Open **Table Editor → public → auctions** in Supabase and confirm the row contains the submitted values and the signed-in organiser's ID.
5. Sign out and open `/auctions/new` directly. Verify that CLUTCH redirects to login.

## Implementation files

[CreateAuctionPage.jsx](../clutch/src/pages/CreateAuctionPage.jsx), [AuctionDetailPage.jsx](../clutch/src/pages/AuctionDetailPage.jsx)
