# Restart a completed auction

The organiser's completed auction **Overview** offers two options.

- **Start a fresh run** copies the settings, teams, captain assignments, and all players into a new draft. Team purses start at the configured amount. All copied players are available. The completed auction retains its original bids and results.
- **Reopen unsold players** puts the same auction back into Ready and returns its unsold players to the queue. Existing sales, squads, bids, and remaining purses stay in place. Captains check in again after the organiser makes it live.

[Migration 0023](../supabase/migrations/0023_restart_completed_auction.sql) adds the two owner-only commands. Reopening also closes the old player registration link.

## Verify

1. Apply migration 0023. Open a completed test auction with at least one sold and one unsold player.
2. Select **Start a fresh run**. Confirm the new draft has the same players, teams, and captains, with restored team purses and no prior sales.
3. Return to the original auction and confirm its results remain. Select **Reopen unsold players** and verify that the auction is Ready, its previous sales remain, and only the unsold player returns to the queue.
4. As another account, verify both commands are rejected for an auction you do not own.

## Implementation files

[OrganiserLiveAuction.jsx](../clutch/src/pages/OrganiserLiveAuction.jsx)
