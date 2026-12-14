# Final auction results

Completed auctions show one card per team, with the captain name at the top and signed players below. Organisers can open **View final results** from Overview. Captains can open the final results for their own team from the captain dashboard. An existing spectator link goes directly to the final cards once the auction is completed.

[Migration 0027](../supabase/migrations/0027_final_auction_results.sql) enforces the three audiences in Supabase. Organisers receive every team's sale prices, captains receive their own team's sale prices, and spectators receive names and roles without financial fields. Organisers and spectators can also see the unsold list. The live spectator feed continues to show bids during the auction.

## Verify

1. Apply migration 0027 after the earlier migrations. Finish a test auction with sold players on two teams.
2. Open final results as the organiser. Check every team card and sale price.
3. Open each captain's dashboard and verify that the results show their own team and its sale prices.
4. Open the spectator link while signed out. Check that both team cards show names without prices. The completed spectator API response also omits sale prices.
5. Open each results URL directly and refresh to verify routing.

## Implementation files

[AuctionResultsPage.jsx](../clutch/src/pages/AuctionResultsPage.jsx), [AuctionFloor.jsx](../clutch/src/components/AuctionFloor.jsx)
