# Next player visibility

The captain and spectator live boards reveal a player when their lot becomes current, at the start of its introduction. The organiser has the **Up next** preview. All three views show the current lot and previous result.

Apply [migration 0031](../supabase/migrations/0031_hide_next_player_from_live_viewers.sql) with the frontend release. It omits the `next_player` field from captain and spectator live responses and adds that field only to the organiser RPC after it checks auction ownership.

To verify, start an auction with at least two players and compare the organiser, captain and spectator boards during the first lot. Only the organiser board should preview the next player. Settle the first lot and check that the next player appears as the current lot on all three boards.

## Implementation files

[OrganiserLiveAuction.jsx](../clutch/src/pages/OrganiserLiveAuction.jsx), [LiveLot.jsx](../clutch/src/pages/LiveLot.jsx)
