# Final Paddle Replay

After a sale, the previous-lot panel reveals up to three accepted bids in order, then stamps **SOLD** over the player's portrait and raises a lit paddle beside the winning team and price. Unsold players still show an **Unsold** result. The replay is shared by organisers, captains and spectators.

The replay leaves the current lot and controls usable and plays once per displayed result. Reduced-motion viewers see the static recap. Spectators who are already watching the last sale see its replay before CLUTCH opens the final results page.

Apply [migration 0032](../supabase/migrations/0032_final_paddle_replay.sql) after migration 0031 and deploy the frontend. The migration adds the latest resolved player's sale replay to existing live responses. For spectators, the completed live endpoint includes the replay for ten seconds after settlement. The spectator final-results response remains unchanged.

## Implementation files

[LiveLot.jsx](../clutch/src/pages/LiveLot.jsx), [PublicAuctionPage.jsx](../clutch/src/pages/PublicAuctionPage.jsx)
