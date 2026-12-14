# Captain join status for organisers

The organiser's **Teams** tab shows **Captain joined** and the captain account's email after the captain accepts an invitation. Registering or signing in alone does not assign a captain. A team without an assignment shows **Captain has not joined**. The status updates when the organiser returns to the window or selects **Refresh captain status**.

[Migration 0011](../supabase/migrations/0011_show_captain_assignments.sql) adds the lookup. Only the owner of an auction can retrieve its captain account emails.

An invitation uses the site's current address. Generate links from the hosted site to share them with captains on other devices. For local testing, open the localhost link in an incognito window on the same computer.

## Verify

1. Apply migration 0011. As the organiser, open the Teams tab and generate an invite for an unassigned team.
2. Open the invite in a separate session, sign in as the captain, and click **Accept invitation**.
3. Return to the organiser window or click **Refresh captain status**. Check that the team displays **Captain joined** and the expected email.
4. Confirm that another organiser or the captain account cannot fetch the auction's captain assignments through the organiser lookup.

## Implementation files

[AuctionTeams.jsx](../clutch/src/pages/AuctionTeams.jsx)
