# Auction player management

The **Players** tab lists the players in the current auction. Organisers can add a player with a name, cricket role, and optional notes. The supported roles are batter, bowler, all-rounder, and wicketkeeper. In draft or ready, organisers can edit those fields or delete a player after confirming.

[Migration 0004](../supabase/migrations/0004_create_players.sql) creates the player pool. Row Level Security restricts access to the parent auction's owner. New players start as `available`. Browser clients can change the player profile fields, and a database trigger blocks edits and deletes while an auction is live, paused, or completed. The [player registration form](player-registration-form.md) also writes into this pool through a token-checked RPC.

## Verify

1. Apply migration 0004 to Supabase. Open a draft auction and select **Players**.
2. Submit the form with a blank name or missing role and check for a validation message.
3. Add a player with a name, role, and notes. Refresh, edit the player, and verify that the updated fields persist.
4. Delete the player and verify that the list updates.
5. Open the auction as another organiser. Verify that the auction and its players are unavailable.
6. In a test auction set to live, paused, or completed, verify that the edit and delete controls are hidden and direct authenticated edits and deletes fail.

## Implementation files

[AuctionPlayers.jsx](../clutch/src/pages/AuctionPlayers.jsx)
