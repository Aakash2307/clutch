# Organiser sign-in

Organisers use their email and password to enter the CLUTCH dashboard. The landing page header links to `/login`. After successful sign-in, CLUTCH opens `/dashboard` and shows the signed-in email. New organisers can [create their own accounts](organiser-sign-up.md).

Supabase Auth restores the session when the page reloads. Opening `/dashboard` while signed out redirects to `/login`. Signing out ends the current session and returns to the login page.

## Setup

1. Sign in to the [Supabase dashboard](https://supabase.com/dashboard) and create a project named CLUTCH in your organisation.
2. In Authentication, enable the email provider. To create an account manually, use the **Users** screen to add and confirm an organiser.
3. Open the project's **Connect** dialog. Copy `.env.example` to `.env.local` next to `package.json`. Set `VITE_SUPABASE_URL` to the project URL and `VITE_SUPABASE_PUBLISHABLE_KEY` to the client publishable key.
4. Restart the Vite dev server.

Without environment configuration, the landing page remains available and the login form explains why sign-in is disabled.

## Verify the flow

1. Open `/dashboard` in a signed-out browser and check that it redirects to the login page.
2. Try an incorrect password and check that the form reports the error.
3. Sign in with a confirmed account, then reload and check that the dashboard still shows the account email.
4. Sign out and confirm that revisiting `/dashboard` requires signing in again.

The dashboard currently displays account information. When auction storage is added, enforce organiser permissions and resource ownership in database policies. The client-side route redirect controls navigation.

## Implementation files

[OrganiserAuthPage.jsx](../clutch/src/pages/OrganiserAuthPage.jsx), [App.jsx](../clutch/src/App.jsx)
