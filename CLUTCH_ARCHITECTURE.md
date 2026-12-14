# CLUTCH Architecture and Operations

CLUTCH runs cricket player auctions for organisers, captains, players, and spectators. The [User Guide](CLUTCH_USER_GUIDE.md) walks through a complete auction. This document explains how the app, database, authentication, and production deployment fit together.

| Environment | Location |
| --- | --- |
| Production frontend | [clutch-984.pages.dev](https://clutch-984.pages.dev/) on Cloudflare Pages |
| Source repository | [Aakash2307/clutch](https://github.com/Aakash2307/clutch) |
| Database, login, and file storage | Supabase |
| App source | [clutch/](clutch/) |
| Versioned database changes | [supabase/migrations/](supabase/migrations/) |

## System at a glance

```mermaid
flowchart LR
    Browser["Organiser, captain, player, or spectator"]
    Pages["Cloudflare Pages · static assets"]
    App["React · React Router · Supabase client"]
    Auth["Supabase Auth · identity and sessions"]
    DB["PostgreSQL · tables, RLS, and auction functions"]
    Storage["Supabase Storage · private photos"]
    Browser -->|HTTPS| Pages
    Pages -->|HTML, JavaScript, CSS| App
    App -->|Sign-up, confirmation, login| Auth
    App -->|Data API and RPC| DB
    App -->|Reserved upload and signed read| Storage
    Auth -->|User ID in the session token| DB
    Auth -->|Session used for storage access| Storage
```

Vite builds a React single-page app into `clutch/dist`. Cloudflare serves that output. React Router matches the routes in [App.jsx](clutch/src/App.jsx). The [Supabase client](clutch/src/lib/supabase.js) calls Supabase directly from the browser. PostgreSQL decides who can read data and whether each auction action can proceed. CLUTCH has no separately deployed application server.

## Repository map

| Path | Responsibility |
| --- | --- |
| [clutch/src/pages/](clutch/src/pages/) | Landing and auth pages, organiser and captain dashboards, registrations, auction room, spectator view, and results |
| [clutch/src/components/](clutch/src/components/) | Shared UI, including the matchday header and photo controls |
| [clutch/src/lib/](clutch/src/lib/) | Supabase client, cricket roles, and photo upload helper |
| [clutch/src/styles/](clutch/src/styles/) | Shared design tokens and global styles. Page-specific CSS lives alongside the page components. |
| [clutch/public/_redirects](clutch/public/_redirects) | Cloudflare Pages fallback to `index.html` for direct URLs and refreshes |
| [features/](features/) | Feature behavior, decisions, and manual verification steps |
| [DATABASE_MAP.md](DATABASE_MAP.md) | Entity relationships, application tables, and access paths |
| [CLUTCH_NEXT_PLAN.md](CLUTCH_NEXT_PLAN.md) | Original build plan. The shipped auction uses automatic lots and timed settlement. |

## Entry points and access

| Path | Access and behavior |
| --- | --- |
| `/` | Public landing page |
| `/signup`, `/login`, `/verify-email` | Supabase email/password signup and login, plus confirmation-code entry |
| `/dashboard`, `/auctions/new`, `/auctions/:id` | Organiser workspace. Auction ownership is enforced by Supabase. |
| `/join/:token` | Team and auction preview for a valid captain invitation. Redemption requires a signed-in account. |
| `/captain` | Assigned teams, check-in, live bids, purse, and squads |
| `/register-player/:token` | Player self-registration while the auction is Draft or Ready |
| `/a/:token` | Read-only spectator feed. Redirects to final results when the auction completes. |
| `/auctions/:id/results` | Organiser results for all teams, with sale prices |
| `/captain/:id/results` | Captain results for their assigned team, with its sale prices |
| `/a/:token/results` | Public team cards and unsold names, without financial fields |

The browser restores a Supabase session and uses route guards for navigation. The database remains the authority. A user owns the auctions they create and can also be assigned as a captain elsewhere. One account can captain only one team per auction. Organisers see the accepting account's email in Teams. Public responses omit private account information.

## Data and permissions

| Data | Purpose |
| --- | --- |
| `auctions` | Organiser, settings, status, current player, deadline, and pause state |
| `teams` | Auction roster entries, captain display name, and remaining purse |
| `players` | Name, role, notes, jersey number, registration provenance, photo path, and sale outcome |
| `team_captains` | Team-to-account assignment, readiness lease, and optional captain photo |
| `bids` | Accepted bid amounts with their auction, player, team, and timestamp |
| `captain_invites`, `player_registration_links`, `auction_view_links` | Hashed tokens for team onboarding, player registration, and spectator access |
| `auction_photo_uploads` and `storage.objects` | Short-lived upload reservations and private photo objects |

Row Level Security protects auction, team, player, captain assignment, bid, and token records. Server functions check the caller or token before returning a limited response or making a change. Column grants restrict browser writes to editable fields. The browser cannot directly set status, sale price, a team's remaining purse, or insert a bid.

Captain and player links have a seven-day lifetime. The captain link can be redeemed once. The player link can accept multiple submissions until the auction starts. Replacing a link invalidates the previous token. Spectator links are read-only and remain valid until replaced or the auction is deleted. Raw tokens are returned to the organiser when a link is generated. The database stores SHA-256 hashes.

The private `auction-profile-photos` bucket accepts JPEG, PNG, or WebP up to 5,242,880 bytes per file. Invitation-scoped upload reservations authorize a specific object path. The organiser can request short-lived signed URLs for saved photos. Captain and spectator live boards can sign the active player's opaque photo path. The spectator policy permits signing that object and blocks bucket listing. The completed spectator endpoint omits photo paths, sale prices, and purses. The live spectator feed can display bid amounts.

## Auction engine

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Ready: Validate roster and settings
    Ready --> Live: Organiser starts
    Live --> Paused: Pause bidding
    Paused --> Live: Resume bidding
    Live --> Completed: Finish queue
    Live --> Dissolved: Organiser dissolves
    Paused --> Dissolved: Organiser dissolves
    Completed --> Ready: Reopen unsold players
    Completed --> [*]: Confirm permanent deletion
```

1. **Draft and readiness.** Draft edits are validated in the browser and database. Team creation enforces the configured count and sets the starting purse. Marking Ready requires the expected number of teams, at least one player, and a base price within the team purse.
2. **Opening the first lot.** The organiser makes the auction Live. Two distinct assigned captains must check in before the first available player opens. A check-in lasts 45 seconds and renews every 15 seconds while the captain's waiting page is visible.
3. **Bidding.** Captains can take the quick amount or enter a custom whole-rupee amount at or above the minimum. The first minimum is the base price. The next is the highest bid plus the configured increment. The bid function verifies the displayed player, deadline, assignment, purse, squad limit, and leading team. A shared auction row lock serializes bids and settlement.
4. **Timing and settlement.** The database clock runs 15 seconds plus a 5-second final call. Accepted bids reset the timer. At expiry, the winner's purse is debited and the player joins their squad in the same transaction. Without bids, the player is marked unsold. The next available player opens in name order, then ID order.
5. **Controls.** Pausing freezes the deadline. Restarting the countdown keeps accepted bids. Dissolving ends the auction without charging for the active lot. Prior completed sales are retained.
6. **Completion and cleanup.** A fresh run copies the roster and teams into a new draft with reset purses. Reopening unsold players returns the same auction to Ready. Completed-auction deletion requires owner confirmation, removes its photos through the Storage API, then deletes the database records. If photo cleanup fails, retry deletion from the Overview.

The live screens poll Supabase. Organiser and captain reads can advance an expired lot in the database. Public spectator reads have no write access. Keep an organiser or captain dashboard open to advance automatically. If all such dashboards disconnect, the next one to reconnect settles the expired lot and opens the next player.

## Supabase setup

1. Create or select a Supabase project. In its **Connect** panel, get the project URL and publishable key.
2. For a new database, apply [migrations 0001–0029](supabase/migrations/) in ascending order through the Supabase SQL Editor. Run each file as a complete query. For an existing database, apply only pending migrations. If you have already applied 0027, avoid applying 0025 afterward, as 0025 defines the earlier spectator function.
3. In Authentication, enable the email provider and allow sign-ups if organisers and captains will self-register. If confirmation is enabled, include `{{ .Token }}` in the **Confirm sign up** template so people can enter the code in CLUTCH. See [email confirmation setup](features/email-confirmation-code.md).
4. In **Authentication → URL Configuration**, set the production Site URL to `https://clutch-984.pages.dev` and allow `https://clutch-984.pages.dev/login` for confirmation links. For local email-link testing, also allow the exact local login URL, such as `http://localhost:5174/login`. Supabase's built-in mailer is limited to project-team addresses. Configure custom SMTP for public sign-ups that require email confirmation. [Supabase email delivery](https://supabase.com/docs/guides/auth/auth-smtp)
5. Next to [package.json](clutch/package.json), copy `.env.example` to `.env.local` and fill in these variables. Rebuild whenever the project URL or key changes.

```dotenv
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Vite embeds these browser settings in the output. Use the publishable key for the frontend. Keep database passwords and server keys in the appropriate service. The build, dependency folder, and local environment file are Git-ignored.

### Migration milestones

| Range | Changes |
| --- | --- |
| `0001–0006` | Auctions, teams, players, ownership, draft settings, and readiness |
| `0007–0011` | Captain generation, lookup, redemption, dashboard permissions, and organiser join status |
| `0012–0014` | Player registration, Ready-state registration, and jerseys |
| `0015–0019` | Lifecycle, active player, bids, two-captain opening, and captain management |
| `0020–0024` | Timed lots, dissolution, countdown reset, restarts, and spectator links |
| `0025–0029` | Spectator auction table, private uploads, role-aware final results, completed-auction deletion, and live player photos |

## Build and deploy

From the repository root:

```bash
cd clutch
npm ci
npm run lint
npm run build
npm run preview
```

The build goes to `clutch/dist`. The published site is the Cloudflare Pages project **clutch**, with production branch **main** and domain **clutch-984.pages.dev**. The project uses Direct Upload, so a GitHub push alone does not deploy a release. Deploy the built assets from the app directory after applying any required hosted migrations:

```bash
npx wrangler login
npx wrangler pages deploy dist --project-name clutch --branch main
```

The build includes [`_redirects`](clutch/public/_redirects) so deep links load directly. Cloudflare hosts the frontend, while Supabase stores the data and runs auth and auction operations. Updating the frontend does not apply a Supabase migration. [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## Release checks

- Run `npm run lint` and `npm run build`. Use the same Supabase project settings for the build you intend to deploy.
- Apply the required migrations and check that the latest hosted functions respond. An anonymous response of **permission denied** for an owner-only command is expected. A missing-function response indicates an unapplied migration or stale schema cache.
- Refresh the deployed login, captain, invitation, and results paths. Verify authentication with a test account after configuring redirects.
- Run the [practice auction](CLUTCH_USER_GUIDE.md#run-a-practice-auction-end-to-end) across two captain sessions and a signed-out spectator. Check that spectator final cards have no prices, and that captains cannot see another team's private results.
- Check phone layout, final-call bids, pause and reconnect behavior, and deletion on a completed **test** auction. Automated local checks have used simulated browser sessions and a local PostgreSQL runtime. A hosted multi-device run verifies the real network, auth, and Storage setup together.

## Operating the free-tier release

Cloudflare Pages serves the static frontend on its `pages.dev` address. Live polling, login, database size, and photos use Supabase resources. Review the project's usage before larger events. Deleting a completed auction removes its associated database records and managed photo objects. See the current public limits for [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/) and [Supabase](https://supabase.com/pricing).
