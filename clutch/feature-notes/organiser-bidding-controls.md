# Pause, resume, or dissolve bidding

The organiser's **Overview** shows a **Bidding controls** bar above the live board. **Pause bidding** freezes the current lot countdown and rejects bids during the pause. **Resume bidding** continues from the remaining time. The captain dashboards show that bidding is paused.

**Dissolve auction** permanently closes a live or paused auction after confirmation. The active lot closes without a sale. Completed sales, squads, team balances, and recorded bids are preserved. Captains see the auction's dissolved status and can no longer bid.

[Migration 0021](../../supabase/migrations/0021_dissolve_auction.sql) adds the owner-only dissolution command. The controls use the existing owner-only pause and resume commands.

## Verify

1. Apply migration 0021. Start a test auction and open the organiser and captain dashboards.
2. Pause during an active lot. Verify that captains see the pause and a direct bid fails. Resume and check that the timer continues from the remaining time.
3. In a live or paused test auction, select **Dissolve auction** and confirm. Check that the auction remains dissolved on refresh and that no purse is charged for the active lot.
4. Verify that a captain cannot dissolve or resume an auction they do not own.
