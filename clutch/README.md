# CLUTCH

CLUTCH is a sports auction management platform for tournament organisers, team captains, and viewers.

## Run locally

From the repository root:

```sh
cd clutch
npm ci
npm run dev
```

The landing page runs without any backend configuration. To enable organiser sign-in, copy `.env.example` to `.env.local`, fill in the Supabase project URL and publishable key, and restart Vite. See the [organiser sign-in feature note](feature-notes/organiser-sign-in.md) for account setup and verification.

## Checks

```sh
npm run lint
npm run build
```

## Project status

The landing page, [organiser sign-up](feature-notes/organiser-sign-up.md), login, and signed-in dashboard shell are implemented. Auction setup, captain invitations, live bidding, and public viewing are planned.

Add a Markdown note in [feature-notes/](feature-notes/) for each new feature. Describe its behavior, setup, and how to verify it.
