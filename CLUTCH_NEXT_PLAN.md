# CLUTCH: Build Plan from the Working Dashboard

This plan continues from the current state described in the project README. It is written so each task can be handed to Codex on its own, then reviewed and tested by you before the next one starts.

---

## 1. Where we are

**Done**
- React + Vite app (JavaScript) with React Router, landing page, shared dark theme
- Supabase Auth: sign-up, email confirmation code, login, logout, session restore
- Dashboard shell showing the signed-in email, guarded by a client-side session check
- Feature notes in `clutch/feature-notes/`

**Not built yet**
- Any database table, RLS policy or SQL function
- Auctions, teams, players, captains, bidding, public viewing

**Key consequence:** the dashboard guard is only a UI convenience. Real protection will come from Row Level Security, starting with the very first table.

---

## 2. Rules to give Codex with every task

Copy this block into `AGENTS.md` (or paste it at the start of each task).

1. Work on **one task only**. Do not start the next task or touch unrelated files.
2. Stack: React, Vite, React Router, plain CSS / CSS Modules, Supabase. No new dependency without stating why.
3. Never use or expose the Supabase service-role key. Browser code uses only the URL and publishable key from `.env.local`.
4. Never commit `.env.local` or any secret.
5. Every new table gets **Row Level Security enabled** and explicit policies in the same migration.
6. Schema changes go in `supabase/migrations/` as numbered SQL files (e.g. `0001_create_auctions.sql`). Never edit an applied migration; add a new one.
7. Business rules (purse, bid validity, sold-once, permissions) are enforced in the **database**, never only in the frontend.
8. Money is stored as whole integers in rupees. Format for display only.
9. Handle loading, empty and error states. Validate inputs on the client and again in the database (constraints).
10. After the task: run `npm run lint` and `npm run build`, add or update a note in `clutch/feature-notes/`, and give manual test steps.
11. Commit to Git after each finished task with a clear message.

---

## 3. Decisions already locked

| Topic | Decision |
|---|---|
| Money | Whole integers, rupees |
| Bid increment | One flat increment per auction |
| First bid | May equal base price |
| Bidding | One Postgres function locks the current-player row, validates, records the bid |
| Captain invites | Random token; only its hash is stored; redeemed through a database function |
| Public viewing | Anonymous read-only through RLS; only auctions marked public |
| Realtime | Database is the source of truth; screens re-fetch on change signals |
| Sold players | Never re-enter automatically; organiser re-queues unsold players manually |

## 4. Decisions to make before Part B

Settle these now so the schema doesn't change later:

1. **Squad limits:** minimum and maximum players per team, or maximum only?
2. **Reserve for remaining slots:** should a team be blocked from bidding if its remaining purse can't cover the base price for the players it still needs to reach the minimum squad? (Recommended: yes, but it can be a later rule.)
3. **Public link format:** random slug (e.g. `/a/k3x9fq2`) rather than the raw UUID. (Recommended.)
4. **Player fields for MVP:** name, role (batter / bowler / all-rounder / wicketkeeper), optional notes, optional photo URL. Anything else?
5. **Auction order:** organiser picks the next player manually, or a fixed queue order with a skip option? (MVP: organiser picks manually from the pool.)

---

## 5. Data model (target)

```
auctions        id, organiser_id -> auth.users, name, sport, status,
                team_purse, base_price, bid_increment,
                max_squad_size, (min_squad_size), is_public, public_slug,
                current_player_id (nullable), created_at

teams           id, auction_id, name, short_name, purse_remaining

players         id, auction_id, name, role, notes, status
                (available | in_auction | sold | unsold),
                sold_to_team_id, sold_price

team_captains   id, team_id, user_id          (one captain per team for MVP)

captain_invites id, team_id, token_hash, expires_at, redeemed_at, redeemed_by

bids            id, auction_id, player_id, team_id, amount, created_at
                (insert-only, never updated or deleted)
```

Auction `status`: `draft` → `ready` → `live` ⇄ `paused` → `completed`.

Relationships: one organiser has many auctions; one auction has many teams, players and bids; one team has one captain.

---

## Part A: Organiser dashboard and auctions

### A1. Auctions table and RLS
**Goal:** the first real table.
**Build**
- Migration `0001_create_auctions.sql`: table, constraints (`team_purse > 0`, `base_price > 0`, `bid_increment > 0`, valid status values), RLS enabled.
- Policies: an authenticated user can select, insert, update and delete **only rows where `organiser_id = auth.uid()`**. Inserts must force `organiser_id = auth.uid()`.
**Accept**
- Two different organiser accounts cannot see each other's auctions (test with SQL or two browser sessions).
- An insert with someone else's `organiser_id` is rejected.

### A2. Create auction form
**Goal:** organiser can create an auction in `draft` state.
**Build:** route `/auctions/new`; fields: name, sport (cricket for now), number of teams, team purse, base price, bid increment, squad limits; client validation plus database constraints; redirect to the auction page on success.
**Accept:** invalid values show clear errors; a valid form creates a row; the row appears in Supabase.

### A3. Dashboard auction list
**Goal:** dashboard lists the organiser's auctions with name, sport, status and created date.
**Build:** loading, empty ("No auctions yet") and error states; link each row to `/auctions/:id`.
**Accept:** only your own auctions show; a new account sees the empty state.

### A4. Auction detail shell
**Goal:** `/auctions/:id` with tabs: Overview, Teams, Players.
**Build:** fetch one auction; show a "not found" state if missing or not owned; Overview shows settings and status.
**Accept:** opening another organiser's auction URL shows not found, not their data.

---

## Part B: Teams and players

### B1. Teams
**Build:** `teams` table + RLS (access only through ownership of the parent auction); add, rename, delete teams; enforce that the number of teams cannot exceed the auction's configured number; `purse_remaining` starts at the auction's team purse.
**Accept:** cannot add a team past the limit; deleting a team works only while the auction is `draft`.

### B2. Players
**Build:** `players` table + RLS; add, edit, delete players; inline validation; optional bulk paste (one name per line) if you want it.
**Accept:** players belong to one auction; edits and deletes are blocked once the auction is `live`.

### B3. Settings editing
**Build:** edit auction settings while in `draft`; lock financial settings (purse, base price, increment) once the auction is `ready` or later (enforced in the database, not only the UI).

### B4. Draft to Ready
**Build:** a database function `mark_auction_ready(auction_id)` that checks: team count matches, at least one player, settings valid. Returns a clear reason if it fails.
**Accept:** the button fails with a readable message on an incomplete auction and succeeds on a complete one.

---

## Part C: Captain access

### C1. Invite generation
**Build:** database function `create_captain_invite(team_id)` (organiser only) that generates a random token, **stores only its hash**, and returns the plain token **once**. UI shows a copyable link `/join/<token>`.
**Accept:** the plain token is not stored anywhere in the database; regenerating invalidates the old one.

### C2. Join page
**Build:** `/join/:token`: shows the team and auction name (via a safe lookup function that reveals nothing if the token is invalid), then asks the captain to sign up or log in, reusing the existing auth pages and confirmation-code flow.

### C3. Redeem invite
**Build:** `redeem_captain_invite(token)` function: validates hash, expiry and unused status, then links `auth.uid()` to the team in `team_captains`. One invite, one use.
**Accept:** a reused, expired or wrong token fails; a team cannot get two captains.

### C4. Captain dashboard and permissions
**Build:** captain dashboard showing only their team's purse and squad; RLS so a captain can read only their own team, and the auction data needed to view it.
**Accept:** a captain cannot read other teams' purse or squad through the browser or direct API calls.

---

## Part D: Auction engine (database first)

All of Part D is SQL migrations and tests. No live UI yet.

### D1. Lifecycle functions
`start_auction`, `pause_auction`, `resume_auction`, `complete_auction`, each organiser-only and each checking the current status.

### D2. Current player
`set_current_player(auction_id, player_id)`: organiser-only, only when the auction is `live`, only for an `available` player, and only when no other player is in progress.

### D3. `place_bid(auction_id, amount)`
In **one transaction**, lock the auction's current-player row and check:
1. Auction is `live` and a current player exists.
2. Caller is the captain of a team in this auction.
3. Amount ≥ base price (first bid) or ≥ highest bid + increment.
4. Amount ≤ team's remaining purse.
5. Team has not reached the maximum squad size.
6. Team is not already the highest bidder.
Then insert the bid. Return a clear error code for each failure.

### D4. `mark_sold(auction_id)` and `mark_unsold(auction_id)`
- `mark_sold`: uses the highest bid; sets player to `sold`, records team and price, **deducts the purse**, clears the current player, all atomically. A sold player can never be sold again.
- `mark_unsold`: sets `unsold` and clears the current player.

### D5. Lock down writes
Revoke direct insert, update and delete on `bids`, and on the sale-related columns, from normal users. Only the functions above can change them.

### D6. Engine tests (SQL script)
Write a repeatable SQL test script covering: bid below increment, bid over purse, non-captain bid, bid on a paused auction, bidding twice as the leader, double sale attempt, and **two simultaneous bids** for the same amount (exactly one must win).
**Accept:** every rule has a passing test before any live UI is built.

---

## Part E: Live screens

### E1. Organiser auction room
Current player, live highest bid and bidding team, bid history, Start / Pause / Resume / Sold / Unsold / Next controls, list of remaining players.

### E2. Captain bidding screen
Current player, highest bid, own purse and squad count, one-tap "bid next amount" button (calls `place_bid`), clear messages for rejected bids ("outbid", "not enough purse", "squad full").

### E3. Public viewer page
`/a/:slug`, no login. Read-only RLS: auction (if public), current player, highest bid, teams, sold results. No invite or organiser data.

### E4. Realtime
Subscribe to changes on bids, players and auction status; on any signal, **re-fetch from the database** instead of trusting the pushed payload. Clean up subscriptions on page leave.

### E5. Reconnection
Re-sync on reconnect, on tab focus and after a failed bid. Show a visible "reconnecting" indicator.

**Accept (all of E):** open organiser, two captains and a public viewer at once; every screen shows the same bid within about a second; a captain who goes offline and returns sees the correct state.

---

## Part F: Results and launch

### F1. Final squads and remaining purse per team
### F2. Results summary: sold list, unsold list, highest sale, total spent
### F3. Printable report using print-only CSS
### F4. Full end-to-end test checklist
Organiser, captain and public paths, plus edge cases: refresh mid-bid, two bids at once, pause mid-bid, internet drop.
### F5. Security review
Confirm RLS is on for every table; test each role against every table; confirm no secrets in the repo or built files.
### F6. Deployment
Push to GitHub, deploy to Cloudflare Pages, add the redirect rule so React Router URLs work on refresh, set environment variables in Cloudflare, and set the Supabase Auth site URL and redirect URLs to the production domain.

---

## 6. Per-task workflow

1. Pick the next task.
2. Give Codex the rules from section 2 plus the task text.
3. Review the diff. For anything in SQL (RLS, functions), have it reviewed before moving on.
4. Run `npm run lint` and `npm run build`.
5. Do the manual acceptance checks listed in the task.
6. Update the feature note and commit.
7. Only then start the next task.

## 7. Risks to watch

- **RLS gaps:** a table with RLS on but a too-loose policy is worse than it looks. Test with a second account every time.
- **Trusting the frontend:** if a rule is only in React, it isn't a rule.
- **Realtime assumptions:** never treat a pushed event as the truth; re-fetch.
- **Token leaks:** invite tokens must never be logged, stored in plain text, or reused.
- **Scope creep:** payments, multi-sport, auto-queues and analytics are out of the MVP.