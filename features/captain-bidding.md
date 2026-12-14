# Captain bidding

[Migration 0017](../supabase/migrations/0017_place_auction_bid.sql) adds the append-only bids table and the authenticated `place_bid(auction_id, amount)` command. The command locks the auction and current player, checks the latest bid and the bidding team's eligibility, and records an accepted bid in the same transaction.

The first bid may match the base price. Subsequent bids must meet the highest bid plus the auction increment. Captains must have exactly one assigned team in the auction. The current leader cannot raise its own bid. The bid must fit within the team's remaining purse, and its squad must have an open slot. The purse is debited when the database settles a sold lot.

| Code | Reason |
| --- | --- |
| `P1001` | The account has no captain assignment in the auction. |
| `P1002` | The account captains multiple teams in the auction. |
| `P1003` | The auction is not live. |
| `P1004` | No player is up for bidding. |
| `P1005` | The bidding team already leads. |
| `P1006` | The bid is below the current minimum. |
| `P1007` | The bid exceeds the remaining purse. |
| `P1008` | The squad is full. |

Only auction owners can read raw bid rows. The live UI calls `place_current_player_bid`, which validates the current lot and deadlines before calling the internal `place_bid` function. A successful bid resets the clock to 20 seconds.

## Verify

1. Apply migration 0017. Prepare a live test auction with an active player and two teams, each with a different captain.
2. As captain A, bid the base price. Verify success, then try another bid from the same team and verify `P1005`.
3. As captain B, try below the required increment and over the purse. Verify `P1006` and `P1007`. Bid the correct amount and verify it is recorded.
4. Verify that a non-captain, a captain with a full squad, and a captain bidding while paused each receive the expected rejection.

## Implementation files

[CaptainBidding.jsx](../clutch/src/pages/CaptainBidding.jsx)
