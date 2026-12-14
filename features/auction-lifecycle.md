# Auction lifecycle

[Migration 0015](../supabase/migrations/0015_auction_lifecycle.sql) adds four organiser-only commands. Each command locks the auction row and checks its current state before changing it.

| Command | From | To |
| --- | --- | --- |
| Start | Ready | Live |
| Pause | Live | Paused |
| Resume | Paused | Live |
| Complete | Live or Paused | Completed |

Starting also checks that the expected teams and at least one available player still exist. The database already blocks direct status writes from browser clients. The auction-room controls will use these functions once the bidding engine is ready.

## Verify

1. Apply migration 0015 after the earlier migrations.
2. As the owner of a test auction, mark a complete draft ready and call the authenticated RPCs in order: start, pause, resume, then complete.
3. Try pausing a draft, starting a paused auction, or resuming a completed auction. Each request should fail with a status error.
4. As another account, try starting the auction. Verify that the function rejects the request and leaves the status unchanged.

## Implementation files

[StartAuctionButton.jsx](../clutch/src/pages/StartAuctionButton.jsx), [OrganiserLiveAuction.jsx](../clutch/src/pages/OrganiserLiveAuction.jsx)
