# Edit auction settings

From a draft's **Overview**, open **Edit settings** to update the auction name, team count, maximum squad size, purse per team, base price, or bid increment. The form is prefilled with the saved settings. Monetary values are entered in whole rupees.

[Migration 0005](../supabase/migrations/0005_lock_auction_settings.sql) enforces draft-only settings changes. Once an auction leaves draft, it cannot return to draft. A draft purse change updates all existing teams in the same transaction. The team-count rule still rejects a limit below the number of teams already added. Existing auction ownership policies govern access.

## Verify

1. Apply migration 0005 after the earlier migrations.
2. Open a draft with at least one team. Edit the name and purse, save, and refresh. Verify that the Overview retains both values and Teams shows the updated purse.
3. Try a zero or fractional amount. Verify that the form shows an error. Try a team limit below the number already added and verify that Supabase rejects it.
4. Open a test auction outside draft. Verify that **Edit settings** is hidden and authenticated updates to its settings fail.

## Implementation files

[AuctionSettingsForm.jsx](../clutch/src/pages/AuctionSettingsForm.jsx)
