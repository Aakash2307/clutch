# Captain join page

Opening an invitation at `/join/:token` shows the team and auction names. [Migration 0008](../../supabase/migrations/0008_lookup_captain_invite.sql) adds the lookup function. It exposes only those two names for a valid, unused, unexpired token. Unknown, replaced, expired, and redeemed links show the same unavailable message.

Captains can sign in or create an account using the existing email and password forms. If sign-up requires email confirmation, entering the code in CLUTCH returns the captain to the invitation. If using the email's confirmation link in a separate tab, reopen the original invitation afterward. The signed-in invitation preview is available now. Accepting and assigning the invite to the account is C3.

## Verify

1. Apply migration 0008 after 0007. From the organiser session, generate and copy a team invitation.
2. With the local Vite app still running, paste the link in an incognito window on the same computer. Confirm that the correct team and auction appear.
3. Sign in with a separate captain account, or sign up and verify by code. Confirm that CLUTCH returns to the invitation and shows the signed-in email.
4. Generate a replacement from the organiser session. Reopen the old link and confirm that it displays the unavailable message without team or auction details.
