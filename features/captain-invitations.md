# Generate captain invitations

An organiser can open **Captain invite** on any team in the Teams tab, generate a link, and copy it. Links expire after seven days. Generating a replacement invalidates the team's previous unused link. Copy the link before leaving the Teams tab. CLUTCH keeps the returned link in the open page, and the database stores only its SHA-256 hash.

[Migration 0007](../supabase/migrations/0007_create_captain_invites.sql) adds the invite table and owner-only generation function. The browser has no direct access to the table. Deleting a team deletes its invitations. See [the captain join page](captain-join-page.md) for testing an invitation in the browser.

## Verify

1. Apply migration 0007 after the previous migrations. Open the Teams tab of an auction you own.
2. Open **Captain invite** and select **Generate link**. Verify that **Copy link** copies a URL with /join/ followed by a token.
3. Generate a replacement and verify that the URL changes. In the Supabase SQL Editor, verify that the team has one unused invite, the first token's hash is gone, and the stored hash is 32 bytes.
4. Using a second organiser account, verify that the generation function rejects a team owned by the first account.

## Implementation files

[AuctionTeams.jsx](../clutch/src/pages/AuctionTeams.jsx), [ShareInvite.jsx](../clutch/src/pages/ShareInvite.jsx)
