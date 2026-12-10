# Auction team management

Organisers can add teams, rename them, and optionally set a short name in the auction's Teams tab. The workspace shows the current team count, the auction's team limit, and each team's remaining purse.

[Migration 0002](../../supabase/migrations/0002_create_teams.sql) creates the teams table. Row Level Security restricts access to the owner of the parent auction. The database copies the auction's team purse into each new team and serializes adds to enforce the configured limit. It also blocks reducing the limit below the current team count. Team deletion is allowed during draft. Browser clients can update names and abbreviations. The database controls the starting purse and auction association.

An auction with teams cannot be deleted until its teams have been removed. This keeps deletion subject to the same draft rule.

## Verify

1. Apply migration 0002 after migration 0001 in the target Supabase project.
2. Open a draft auction and select **Teams**. Add a team and check that its remaining purse matches the auction's purse per team.
3. Rename it and refresh. Verify that the new name persists.
4. Fill all team slots. Verify that the form shows **Team limit reached** and that a direct authenticated insert also fails.
5. Delete a team in draft and add a replacement. On a test auction outside draft, verify that direct deletion fails.
6. Verify that a second organiser cannot read or change the first organiser's teams.
