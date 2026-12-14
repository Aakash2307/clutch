# Dashboard auction list

The organiser dashboard reads auctions from Supabase and displays the name, sport, status, and creation date, newest first. Each auction name links to its saved summary. The dashboard shows a loading message, an empty message for a new account, and a retry button if the request fails.

The query uses the signed-in Supabase session. The [auctions access policies](auctions-table.md) enforce which rows the organiser can read.

The dashboard uses a full-page layout with account controls in the header and a primary **Create auction** action. Each row opens the auction, and row details wrap on narrow screens.

## Verify

1. Sign in with the organiser who saved a draft and return to the dashboard. Confirm that the draft appears with its sport, status, and creation date.
2. Click the draft name and confirm that its summary opens. Return to the dashboard and check that the draft still appears.
3. Sign in with a second organiser. Confirm that the first organiser's draft is absent and that an account without auctions sees **No auctions yet**.
4. Block the auctions request in browser developer tools, reload, and verify the error. Unblock it and select **Try again** to reload the list.

## Implementation files

[DashboardPage.jsx](../clutch/src/pages/DashboardPage.jsx)
