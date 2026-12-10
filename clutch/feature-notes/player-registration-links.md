# Player registration links

From the **Players** tab of a Draft or Ready auction, open **Player registration**, generate a link, and copy it. Share that same link with the players you want to register. Each player enters their own name and cricket role without creating an account. The player appears as **Self-registered** in the organiser's list. Select **Refresh players** to load new registrations.

[Migration 0012](../../supabase/migrations/0012_player_registration_links.sql) stores a hash of the registration token. [Migration 0013](../../supabase/migrations/0013_allow_ready_player_registration.sql) extends registration to Ready auctions. Only the auction owner can generate a link. Links can accept multiple registrations and expire after seven days. Generating a replacement or starting the auction closes the old link.

## Verify

1. Apply migrations 0012 and 0013 in order. Open a Draft or Ready auction and generate a player registration link.
2. Open it in incognito while Vite is running and submit a player name and role. Repeat with a second player using the same link.
3. In the organiser's Players tab, select **Refresh players** and verify that both names appear as self-registered.
4. Replace the link and confirm the old one no longer accepts registrations. A localhost link is for testing on the same computer. Generate the link from the hosted site for other devices.
