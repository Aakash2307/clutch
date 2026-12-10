# Public live auction viewing

Open the auction **Overview → Spectator view → Share live view** and generate a link. Anyone with the link can watch without signing in. Generating a new link replaces the previous link. Use the address that spectators can reach when generating the link, whether it is the hosted address or the Vite network address for a same-Wi-Fi test.

The page refreshes live auctions about once a second and displays the current player, countdown, leading bid, recent bids, next player, and last result. Spectators have no bidding controls. Keep an organiser or captain dashboard open during the auction to advance expired lots.

[Migration 0024](../../supabase/migrations/0024_public_auction_view.sql) stores the link hash and exposes a read-only snapshot for valid links. The snapshot omits captain or organiser accounts, team purses, and invitation records.

## Verify

1. Apply migration 0024. Generate the viewing link from an auction Overview.
2. Open it in a signed-out window and verify that the auction opens without login.
3. Place a bid from a captain session and verify the viewer shows the new amount, leading team, and countdown.
4. Generate a replacement link and verify that opening the previous link shows it is unavailable.
