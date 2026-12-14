# Put a player up for bidding

[Migration 0016](../supabase/migrations/0016_set_current_auction_player.sql) adds the organiser-only `set_current_player(auction_id, player_id)` command. In a live auction with no active lot, it moves an available player from that auction to `in_auction` and records them as the current player. Those changes commit together.

The auction row lock serializes simultaneous selections. The database enforces one active player per auction and prevents completing the auction while an active lot remains. Pausing keeps the selected player in place. The live UI now relies on automatic selection. The [readiness flow](two-captain-auction-start.md) opens the first player, and [lot settlement](timed-auction-lots.md) opens subsequent players.

## Verify

1. Apply migration 0016. In a test database, prepare two auctions and at least two available players in one.
2. As the owning authenticated organiser, start the first auction and call `set_current_player`. Verify that its current player and the selected player's status both update.
3. Verify that a second selection fails, that paused auctions reject selection, and that another account cannot select for the auction.
4. With a live auction that has no active lot, verify that a sold, unsold, or foreign-auction player cannot be selected.
5. Verify that completion fails while a player is active.

## Implementation files

[LiveLot.jsx](../clutch/src/pages/LiveLot.jsx)
