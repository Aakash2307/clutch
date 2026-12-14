# Captain dashboard

Captains can open **Captain Dashboard** from the landing page or from the confirmation after accepting an invitation. At `/captain`, each assigned team shows its auction, status, remaining purse, and squad. A signed-out visitor returns to the dashboard after login. A captain with no assignments sees an invitation prompt.

[Migration 0010](../supabase/migrations/0010_create_captain_dashboard.sql) lets captains read their own assignments and teams through Row Level Security. The current dashboard RPC returns the assigned team, auction, purse, squad and a live snapshot. It can settle an expired lot when serving the dashboard. The sale-team reference requires the team and player to belong to the same auction.

## Verify

1. Apply migration 0010 and sign in as a captain who has accepted an invitation. Open **Captain Dashboard** and check the team, auction, and purse.
2. Sign out and reopen `/captain`. Sign in and verify the app returns there.
3. Use another captain account assigned to a different team. Verify that each dashboard shows only its assigned team, and direct reads of the other team's data are denied or return no rows.
4. Open the dashboard with an account that has no assignments and check the invitation prompt.

## Implementation files

[CaptainDashboardPage.jsx](../clutch/src/pages/CaptainDashboardPage.jsx), [CaptainBidding.jsx](../clutch/src/pages/CaptainBidding.jsx)
