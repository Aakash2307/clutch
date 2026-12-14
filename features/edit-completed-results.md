# Edit completed auction results

The organiser can open **Final results → Edit final results** to correct team, captain and player display names. They can also transfer signed players or assign unsold players to a team. Captain names on results cards are display names. The captain's sign-in account stays attached to its team.

## How it was built

[CompletedResultsEditor.jsx](../clutch/src/pages/CompletedResultsEditor.jsx) batches edits into one request. [Migration 0035](../supabase/migrations/0035_edit_completed_auction_results.sql) checks auction ownership and completed status, locks the auction row, and verifies the original values to catch stale edits. It updates player assignments and team purses in one transaction and returns the updated results.

Transfers keep the original sale price and shift its charge between the teams. Unsold players can be assigned for ₹0. Teams must still fit the auction's squad size and purse. A batch can swap players between full teams. Bid history is preserved. The existing captain and spectator results and new PNG downloads use the corrected records.

## Verify

Apply migration 0035 before deploying the frontend. On a completed test auction, correct a name, swap two players and assign an unsold player. Check both teams' purses, open each captain's results, and confirm that spectator cards show the updated squads without prices. Try an over-capacity transfer and confirm that the entire batch is rejected.
