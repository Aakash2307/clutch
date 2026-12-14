# Auction detail workspace

Open a saved auction from the organiser dashboard or the create-auction form. The workspace shows the auction name, sport, status, and creation date. Overview displays the configured team count, squad limit, and bidding amounts in rupees.

Overview, Teams, and Players can be opened directly and retain their selection on refresh. See [team management](auction-teams.md) and [player management](auction-players.md) for the controls in those sections. The workspace spans the page on desktop and stacks settings on narrow screens.

The auction is looked up by ID under the current Supabase session. A missing auction and an auction hidden by the owner-only access policy both show **Auction not found**.

## Verify

1. From the dashboard, open a draft and compare its overview with the values entered at creation.
2. Open Teams and Players. Refresh on one of those sections and verify it remains selected.
3. Open the same URL using a second organiser account. Verify that CLUTCH shows **Auction not found**.
4. Resize to a narrow viewport and verify that the settings remain readable without horizontal scrolling.

## Implementation files

[AuctionDetailPage.jsx](../clutch/src/pages/AuctionDetailPage.jsx)
