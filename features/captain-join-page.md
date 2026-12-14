# Captain join page

Opening an invitation at `/join/:token` shows the team and auction names. [Migration 0008](../supabase/migrations/0008_lookup_captain_invite.sql) adds the lookup function. It exposes only those two names for a valid, unused, unexpired token. Unknown, replaced, expired, and redeemed links show the same unavailable message.

Captains can sign in or create an account using the existing email and password forms. If sign-up requires email confirmation, entering the code in CLUTCH returns the captain to the invitation. If using the email's confirmation link in a separate tab, reopen the original invitation afterward. See [accepting a captain invitation](captain-invite-redemption.md) for the next step after sign-in.

If the invite opens under the wrong account, choose **Use a different account** before accepting. CLUTCH signs out of the current browser session and keeps the invitation open so you can use **Sign in** or **Create account**.

## Verify

1. Apply migration 0008 after 0007. From the organiser session, generate and copy a team invitation.
2. With the local Vite app still running, paste the link in an incognito window on the same computer. Confirm that the correct team and auction appear.
3. Sign in with a separate captain account, or sign up and verify by code. Confirm that CLUTCH returns to the invitation and shows the signed-in email.
4. Generate a replacement from the organiser session. Reopen the old link and confirm that it displays the unavailable message without team or auction details.

## Implementation files

[CaptainJoinPage.jsx](../clutch/src/pages/CaptainJoinPage.jsx), [App.jsx](../clutch/src/App.jsx)
