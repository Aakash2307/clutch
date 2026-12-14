# Mark an auction ready

The auction Overview includes **Mark as ready** for drafts. Supabase checks that the number of teams matches the configured limit, at least one player exists, and the base price fits within the purse per team. If a check fails, the auction remains a draft and the page displays the reason.

[Migration 0006](../supabase/migrations/0006_mark_auction_ready.sql) adds the owner-only `mark_auction_ready` function and removes direct status writes from browser clients. On success, the status becomes **Ready** and the settings editor is no longer available. From Ready, the organiser can [start the live auction](two-captain-auction-start.md).

## Verify

1. Apply migration 0006 after migrations 0001–0005. Open a draft without all required teams and click **Mark as ready**. Verify that the error shows the number of teams added.
2. Add the remaining teams and try again without players. Verify the message asking for at least one player.
3. Add a player. With a base price above the team purse, verify that the change is rejected.
4. Correct the settings and click **Mark as ready**. Verify the **Ready** status, refresh, and confirm **Edit settings** is unavailable.
5. Verify that a second organiser cannot mark the auction ready and direct writes to the status column fail.

## Implementation files

[AuctionReadiness.jsx](../clutch/src/pages/AuctionReadiness.jsx)
