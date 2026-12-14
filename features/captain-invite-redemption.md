# Accept a captain invitation

Open an invite, sign in as the intended captain, and select **Accept invitation**. CLUTCH displays a confirmation with the assigned team.

[Migration 0009](../supabase/migrations/0009_redeem_captain_invite.sql) adds the authenticated redemption function. It checks the token's hash and expiry, assigns the signed-in user to the team, and marks the invitation used in one transaction. A unique team constraint prevents a second captain. Reopening a used link shows that it is unavailable. [Migration 0034](../supabase/migrations/0034_require_captain_jersey_number.sql) requires a jersey number and accepts an optional reserved photo in the same RPC.

## Verify

1. Apply migration 0009 and copy a fresh invitation. Open it in an incognito window and sign in with the captain account.
2. Select **Accept invitation** and check the confirmation. In Supabase, verify the team's captain assignment and the invitation's redemption timestamp.
3. Reopen the same link and verify that it cannot be used again.
4. Generate a new link for the same team. Verify that an attempt to assign a second account fails with **This team already has a captain.**
5. Check that a replaced or expired link cannot be redeemed.

## Implementation files

[CaptainJoinPage.jsx](../clutch/src/pages/CaptainJoinPage.jsx)
