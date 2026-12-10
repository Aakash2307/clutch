# CLUTCH

CLUTCH is a sports auction management platform for tournament organisers, team captains, and viewers. Organisers will set up auctions, manage teams and players, and run live bidding. Captains will join through invitations and bid against a team budget. Viewers will follow an auction through a public link.

## Current milestone

The public landing page and organiser authentication are working. Organisers can create an account, confirm their email with a code, sign in with their email and password, and sign out. The dashboard currently shows the signed-in email. Auction setup, captain access, bidding, and public viewing are still ahead.

## How the project reached this point

| Milestone | Work completed |
| --- | --- |
| App scaffold | Set up the React and Vite app with React Router, a landing page, a login placeholder, and a fallback page. |
| Landing page | Added the CLUTCH product introduction, entry points for organisers, a shared dark theme, and a feature grid that fits narrow screens. |
| Organiser login | Connected Supabase Auth, added email and password login, restored sessions on refresh, and added a dashboard that redirects signed-out visitors to login. |
| Hosted setup | Configured the local app with the Supabase project URL and publishable key. Verified that the hosted project accepted the key, allowed email registration, and required email confirmation. |
| Self-service sign-up | Added a separate sign-up page. **Get started** opens registration, and **Organiser Login** opens the existing-account flow. |
| Email confirmation code | Confirmation emails arrived, but the localhost link did not complete verification. Added an in-app code entry page and a resend action for existing unconfirmed accounts. The Supabase confirmation template supplies the code. |
| Live account check | The project owner confirmed that sign-up and login are working. |

## Architecture

| Layer | Current design |
| --- | --- |
| App and tooling | The React single-page app lives in [`clutch/`](clutch/). Vite serves and builds it. ESLint checks JavaScript and JSX. |
| Routing | [`main.jsx`](clutch/src/main.jsx) mounts React inside `BrowserRouter`. [`App.jsx`](clutch/src/App.jsx) defines routes, tracks the Supabase session, and handles guest and signed-in redirects. |
| UI | Route components live in [`src/pages/`](clutch/src/pages/). The sign-up and login pages share the organiser auth form. Global theme variables and CSS modules provide styling. |
| Auth backend | [`src/lib/supabase.js`](clutch/src/lib/supabase.js) initializes the hosted Supabase client. Supabase Auth handles accounts, passwords, email verification, and session persistence. |
| Configuration | The project URL and browser publishable key come from the app's ignored `.env.local`. [`.env.example`](clutch/.env.example) lists both variable names. |
| Data and permissions | The dashboard is a client-side session gate. CLUTCH has no auction tables, auction data policies, or separate application server yet. Database policies will be needed when auction records and ownership are introduced. |

### Routes

| Route | Behavior |
| --- | --- |
| `/` | Public landing page with links to sign-up and organiser login. |
| `/signup` | Creates an organiser account with an email and password. If confirmation is required, the app opens `/verify-email`. |
| `/login` | Signs in an existing organiser and links to registration and email confirmation. |
| `/verify-email` | Verifies the emailed code and lets an unconfirmed organiser request a new code. |
| `/dashboard` | Displays the signed-in organiser's email and a sign-out button. Guests are redirected to `/login`. |
| Any other path | Shows a page-not-found screen with a link home. |

## Local development and verification

From the repository root:

```sh
cd clutch
npm ci
npm run dev
```

Use the URL printed by Vite. To request port 5174 specifically, stop any existing Vite process for this project and run `npm run dev -- --port 5174 --strictPort`.

`npm run lint` and `npm run build` passed after the confirmation-code change. Browser checks with simulated Supabase responses covered registration, resending a code, valid and invalid codes, valid and invalid login, session restoration after reload, sign-out, and the signed-out dashboard redirect.

## Feature notes

Keep one Markdown note per feature in [`clutch/feature-notes/`](clutch/feature-notes/) with its behavior, setup, and verification steps.

- [Organiser sign-in](clutch/feature-notes/organiser-sign-in.md)
- [Organiser sign-up](clutch/feature-notes/organiser-sign-up.md)
- [Email confirmation code](clutch/feature-notes/email-confirmation-code.md)

## Next plan

The next phase starts from the working organiser dashboard. The project owner will define the scope and build order before implementation begins.
