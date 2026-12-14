# Captain registration form

Captains open the team invitation and sign in or create an account. The redesigned invitation page shows the auction and team, then asks for a required jersey number before accepting the invitation. Captain photos remain optional.

The jersey number accepts one to three digits, preserves leading zeroes, and is stored with the team assignment. It appears on team tables and downloadable results cards. Existing assignments remain valid if they lack a number.

Apply [migration 0034](../supabase/migrations/0034_require_captain_jersey_number.sql) and deploy the frontend together. The updated invite endpoint accepts a jersey number and an optional photo, and replaces the previous invite acceptance endpoints.

## Implementation files

[CaptainJoinPage.jsx](../clutch/src/pages/CaptainJoinPage.jsx), [RegistrationPage.module.css](../clutch/src/pages/RegistrationPage.module.css)
