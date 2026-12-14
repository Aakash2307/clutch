# Custom bids and completed auction deletion

In live bidding, captains can use the quick bid or enter a **Custom bid amount** in whole rupees. The auction's configured increment still determines the minimum bid. A captain can jump above that minimum by any whole-rupee amount their team can afford. Supabase still checks the live player, deadline, captain assignment, purse, and squad limit.

The organiser can permanently **Delete auction** from the completed auction's Overview. [Migration 0028](../supabase/migrations/0028_delete_completed_auction.sql) limits deletion to the auction owner, prepares uploaded photos for removal through Supabase Storage, and then deletes the auction records. Existing participant accounts and other auctions stay available. If storage cleanup fails, retry deletion from the same Overview.

## Verify

1. Enter a custom bid higher than the quick bid. Check that the leading amount and the next minimum update.
2. Try a bid below the minimum or over the purse and verify it is rejected.
3. Complete a test auction containing player or captain photos. As the owner, select **Delete auction** and confirm. Check that the auction disappears, its public link is unavailable, and its uploaded photo files are gone.
4. Verify that another organiser, a captain, and a signed-out visitor cannot delete it.

## Implementation files

[CaptainBidding.jsx](../clutch/src/pages/CaptainBidding.jsx), [AuctionDetailPage.jsx](../clutch/src/pages/AuctionDetailPage.jsx)
