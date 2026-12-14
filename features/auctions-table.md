# Auctions table and access policies

The first auction migration creates `public.auctions`. Each auction belongs to one Supabase Auth user, starts in `draft` by default, and records its name, sport, team count, maximum squad size, and auction amounts. The team purse, base price, and bid increment are positive whole rupees.

Row Level Security allows authenticated users to read, create, update, and delete their own auctions. Supabase fills in the organiser ID from the authenticated user when it is omitted. The database rejects any insert or ownership change that assigns the row to another user. Anonymous users have no access.

See the [database map](../DATABASE_MAP.md) for later schema changes, including lifecycle fields and the current player relationship.

## Apply and verify

Apply [the migration](../supabase/migrations/0001_create_auctions.sql) once in the target Supabase project. Use two authenticated organiser sessions for verification. The SQL Editor's default admin role bypasses the policies, so use authenticated clients or explicitly assume the authenticated role in SQL.

1. As organiser A, insert an auction with a name, sport, and positive values for `team_count`, `team_purse`, `base_price`, `bid_increment`, and `max_squad_size`. Omit `organiser_id`. Verify that the returned row belongs to A and has status `draft`.
2. As organiser B, query A's auction ID. Verify that the row is hidden and attempts to update or delete it affect zero rows.
3. As organiser B, insert an auction with `organiser_id` set to A's user ID. Verify that Supabase rejects it. As A, attempt to transfer an auction to B and verify that the update is rejected.
4. Verify that an anonymous request cannot read auctions. As an organiser, verify that a zero purse and an unknown status each fail validation.

## Implementation files

[CreateAuctionPage.jsx](../clutch/src/pages/CreateAuctionPage.jsx), [DashboardPage.jsx](../clutch/src/pages/DashboardPage.jsx)
