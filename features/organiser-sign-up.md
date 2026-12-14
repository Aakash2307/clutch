# Organiser sign-up

New organisers can open `/signup` from **Get started** on the landing page or **Create an organiser account** on the login page. The form submits the email and password to Supabase Auth. Existing organisers use `/login`.

If Supabase requires email confirmation, CLUTCH opens `/verify-email`. See [email confirmation codes](email-confirmation-code.md) for template setup and recovery for an existing unconfirmed account. When Supabase establishes a session, CLUTCH opens `/dashboard`.

## Supabase setup

1. In Authentication, enable the email provider and **Allow new users to sign up**.
2. If **Confirm Email** is enabled, add the exact login URL for each environment to **Authentication → URL Configuration → Redirect URLs**. For local development, use the address Vite prints with `/login` appended, such as `http://localhost:5174/login`.
3. For public registration with email confirmation, configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp). Supabase's built-in mail service only sends to project team addresses.

## Verify

1. From the landing page, click **Get started** and create an account with an email you can access.
2. If confirmation is enabled, enter the code from the email or use the confirmation link, then verify that you can reach the dashboard.
3. Sign out, then use the same credentials at `/login` and verify that the dashboard opens again.

## Implementation files

[OrganiserAuthPage.jsx](../clutch/src/pages/OrganiserAuthPage.jsx), [VerifyEmailPage.jsx](../clutch/src/pages/VerifyEmailPage.jsx)
