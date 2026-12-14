# Start bidding with two ready captains

From a Ready auction's Overview, the organiser selects **Make auction live**. The captain dashboards then offer **Ready to bid**. Two distinct accounts, each assigned to exactly one team in the auction, must check in. Additional teams can participate once bidding opens.

[Migration 0018](../supabase/migrations/0018_captain_ready_auto_open.sql) gives each check-in a 45-second lease, renewed every 15 seconds while the captain's waiting page is visible. The second valid check-in opens the first available player in alphabetical order in the same database transaction. The organiser can leave after making the auction live.

The captain dashboard refreshes the current lot and highest bid while visible. Each bid includes the displayed player's ID so an out-of-date screen cannot bid on a different player. The existing draft-only team deletion rule still applies. Sold and unsold resolution, including advancing after a lot closes, is the next auction-engine task.

## Verify

1. Apply migration 0018 after 0017 and prepare a Ready auction with at least two teams, two different captain accounts, and players.
2. Select **Make auction live** as the organiser, then close the organiser tab.
3. In two separate captain sessions, choose **Ready to bid**. Check that one captain alone sees the waiting state and the second captain opens the first player for both.
4. Place a bid from one dashboard and verify that the other sees the new amount after refresh.

## Implementation files

[StartAuctionButton.jsx](../clutch/src/pages/StartAuctionButton.jsx), [CaptainBidding.jsx](../clutch/src/pages/CaptainBidding.jsx)
