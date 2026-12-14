# Deployment and email delivery

CLUTCH is a Vite and React frontend hosted on Cloudflare Pages. Supabase provides authentication, PostgreSQL, RPCs and photo storage. Brevo delivers the verification and password reset emails through Supabase’s custom SMTP configuration.

## How it was built

- The production frontend is built with `npm run build` from the [app directory](../clutch/README.md). Cloudflare Pages serves the generated assets. [The redirect file](../clutch/public/_redirects) sends deep links to the React app.
- The [Supabase client](../clutch/src/lib/supabase.js) uses the project URL and publishable key. Database policies and RPCs enforce access on the server.
- Supabase uses the production Site URL and allows the production `/login` redirect. Its signup and recovery templates interpolate `{{ .Token }}`. Brevo is configured in Supabase as the SMTP provider.
- SQL migrations live in [supabase/migrations](../supabase/migrations/). Cloudflare Direct Upload and the database schema are released separately. Follow the [deployment guide](../CLUTCH_ARCHITECTURE.md#build-and-deploy) for the release order and commands.

## Verify

Open the sign-in, registration and spectator routes directly on the deployed site. Use a test account you control to verify email confirmation and password reset.
