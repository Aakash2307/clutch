# Player photos during bidding

The organiser, captain, and spectator boards show an uploaded photo beside the active player's name. When the next player opens, their photo replaces it. A player without a photo still appears with their name, role, and jersey number.

[Migration 0029](../supabase/migrations/0029_show_live_player_photos.sql) adds the current player's photo path to the live snapshot. The bucket stays private. An active player's photo can be signed for assigned captains or for a shared auction, using the opaque path. The public policy permits signing a specific photo, never listing the bucket. Later migrations add photos to signed-player and captain cards and the sold-lot replay. The upcoming player preview has no photo path.

## Verify

1. Apply migration 0029. Register a player with a photo and another without one.
2. Start the auction and check that the photo appears in the organiser, captain, and signed-out spectator views when that player is active.
3. Advance to the player without a photo. Verify that the previous photo goes away.

## Implementation files

[LiveLot.jsx](../clutch/src/pages/LiveLot.jsx), [AuctionPhoto.jsx](../clutch/src/components/AuctionPhoto.jsx)
