# Player registration form

Players open the organiser's registration link and enter their name, cricket role and required jersey number. Jersey numbers use one to three digits, including leading zeroes. The organiser also enters a jersey number when adding or editing a player.

An optional player photo previews immediately. The form accepts JPEG, PNG and WebP files up to 5 MB. **Image saved** appears below the preview on the confirmation screen after the photo upload and registration both succeed.

Apply [migration 0033](../supabase/migrations/0033_require_player_jersey_number.sql) with the frontend release. It requires a jersey number for new self-registrations and organiser inserts. Existing records with missing numbers remain available and can be updated while their auction is in Draft or Ready.

## Implementation files

[PlayerRegistrationPage.jsx](../clutch/src/pages/PlayerRegistrationPage.jsx), [RegistrationPage.module.css](../clutch/src/pages/RegistrationPage.module.css), [AuctionPlayers.jsx](../clutch/src/pages/AuctionPlayers.jsx)
