# Timed player lots

After two distinct captains check in, CLUTCH opens the first player. The live dashboards show the current player, the highest bid and leading team, and the latest outcome. Only the organiser sees the [next player preview](next-player-visibility.md).

Each lot opens with a **10-second intro** that announces the player at base price. Captains cannot bid until it ends. Bidding then runs for **20 seconds**, with a warning when 15 seconds remain and a **final call** when 5 seconds remain. Every valid bid resets the clock to 20 seconds, so bidding continues for as long as captains keep raising. Migration 0030 changed this rhythm; see [auction-floor-and-lot-intro.md](auction-floor-and-lot-intro.md). Supabase uses its own clock to decide whether the bid arrived on time. At expiry, the highest bidder wins and the database deducts the sale price and assigns the player to the squad. A player with zero bids is marked unsold. The next player opens automatically, and the auction completes after the queue is empty.

[Migration 0020](../supabase/migrations/0020_timed_auction_lots.sql) implements the timer and atomic settlement. The organiser can leave after starting. An open captain or organiser dashboard checks for expired lots approximately once a second. If all dashboards disconnect, the next visit settles the expired lot and starts the next countdown.

## Verify

1. Apply migration 0020. Prepare an auction with two assigned captains and at least two players, then make it live.
2. In two separate captain sessions, click **Ready to bid** and confirm that both see the current and upcoming players.
3. Place a bid from one team, then a higher bid from the other. Verify that each accepted bid resets the countdown and both dashboards see the leading team.
4. Wait through the 15-second countdown and 5-second final call. Verify that the player is sold to the leading team, its purse decreases, and the next player opens.
5. Leave a player without bids and verify the unsold result. After the last lot, verify the Completed status.

## Implementation files

[lotClock.js](../clutch/src/lib/lotClock.js), [LiveLot.jsx](../clutch/src/pages/LiveLot.jsx)
