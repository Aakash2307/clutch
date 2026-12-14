# Remove and replace a team captain

In the organiser's **Teams** tab, find the team and select **Remove captain**. Confirm the removal, then use **Captain invite** to generate a fresh link. Removal detaches the account from the team, clears its readiness, and invalidates any unused invite for that team. The team, purse, bids, and account remain available.

[Migration 0019](../supabase/migrations/0019_manage_captain_assignments.sql) restricts removal to the auction owner and prevents one account from accepting invitations for two teams in the same auction. Existing duplicate assignments can be corrected from Teams. One account may still captain teams in different auctions.

## Verify

1. Apply migration 0019 and open the auction as the organiser. Remove the captain from one of the teams using the shared account.
2. Check that **Captain invite** appears on the team. Generate a new link and accept it from a different account.
3. Refresh the captain dashboards and verify that each account sees only its assigned team.
4. Try accepting an invite for a second team in the same auction using an already-assigned account. Verify that the invite remains available for a different captain.

## Implementation files

[AuctionTeams.jsx](../clutch/src/pages/AuctionTeams.jsx)
