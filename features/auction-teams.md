# Auction team management

Organisers can add and edit teams in the auction's Teams tab. Each team has a name and an optional captain name. The workspace shows the captain name when provided, the team count, the auction's team limit, and each team's remaining purse.

[Migration 0002](../supabase/migrations/0002_create_teams.sql) creates the teams table. Row Level Security restricts access to the owner of the parent auction. The database copies the auction's team purse into each new team and serializes adds to enforce the configured limit. It also blocks reducing the limit below the current team count. Team deletion is allowed during draft. The database controls the starting purse and auction association.

[Migration 0003](../supabase/migrations/0003_add_team_captain_name.sql) adds the captain name field. It preserves existing teams and their stored short names. Captain names are display information. The [captain invitation flow](captain-invitations.md) links a signed-in account to the team separately.

An auction with teams cannot be deleted until its teams have been removed. This keeps deletion subject to the same draft rule.

## Verify

1. Apply migrations 0001, 0002, and 0003 in order if they are pending in the target Supabase project.
2. Open a draft auction and select **Teams**. Add a team and check that its remaining purse matches the auction's purse per team.
3. Set or edit the captain name and refresh. Verify that the name appears on the team row. Clear the captain name and verify that the label is removed.
4. Fill all team slots. Verify that the form shows **Team limit reached** and that a direct authenticated insert also fails.
5. Delete a team in draft and add a replacement. On a test auction outside draft, verify that direct deletion fails.
6. Verify that a second organiser cannot read or change the first organiser's teams.

## Implementation files

[AuctionTeams.jsx](../clutch/src/pages/AuctionTeams.jsx)
