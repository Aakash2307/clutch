# CLUTCH

Multi-sport tournament and player-auction platform. Generic product: never hardcode
any club name, sport, or tournament rules into core code or schema. First real use
case is a local box-cricket tournament, but cricket is only data, not architecture.

Correctness beats looking real-time. This will be used in live tournaments where a
wrong purse or double-sold player is a real-world incident.

## Working agreement
- I am the developer and product owner. You are my senior architect and engineering partner.
- Build ONE small milestone at a time. Never generate large unrelated chunks.
- Before writing code for a milestone: state the plan (files, approach, risks) and wait for my approval.
- Challenge bad assumptions. Do not blindly agree with me.
- If a decision materially affects architecture or the schema, ASK. Do not guess.
- Explain important decisions briefly (the why, not a tutorial).
- Do not overwrite working code without explaining why.
- Avoid premature abstraction and hypothetical-scale engineering. No microservices, no paid services without a clear reason.
- After each milestone: run tests, update PROJECT_CONTEXT.md, and propose a commit message. Do not push.

## Tech stack (decided)
- Frontend: React + TypeScript (strict) + Vite
- Routing/data: React Router, TanStack Query
- Styling: **NO Tailwind.** CSS Modules + CSS custom properties (design tokens in
  `src/styles/tokens.css`) + Radix UI primitives for accessible behaviour. No full
  component library. Scoped styles per component; no inline-style sprawl.
- Backend: Supabase (Postgres, Auth, Realtime). Local dev via Supabase CLI.
- Critical logic: PostgreSQL functions (RPC) with transactions.
- Hosting: Cloudflare Pages. Version control: GitHub.
- Tests: Vitest for frontend/logic; SQL tests (pgTAP or scripted) for database rules.

## Non-negotiable architecture rules
1. The database is the source of truth. Every business rule is enforced server-side
   (constraints, RPCs, RLS). Frontend validation is UX only, never security.
2. All schema changes go through versioned migrations in `supabase/migrations/`.
   Never edit the production schema by hand. Never edit an already-applied migration; add a new one.
3. Auction mutations (bids, sold, unsold, undo, pause) happen ONLY through
   SECURITY DEFINER RPCs that validate inside a single transaction and lock the
   auction row (`SELECT ... FOR UPDATE`). Clients never write auction tables directly.
4. Bids carry a client-generated idempotency key (unique constraint) so retries cannot double-bid.
5. Database constraints must independently prevent: a player sold twice in a tournament,
   a team exceeding its purse, a negative purse. Do not rely on RPC logic alone.
6. `auction_events` is insert-only (no UPDATE/DELETE, enforced via RLS/privileges). Undo is
   a new compensating event, never a deletion.
7. Realtime is a hint, not truth. On every connect/reconnect the client refetches a full
   snapshot. Never build state purely from a stream of messages.
8. Timers use server timestamps (`ends_at`); clients compute a clock offset. Never trust client clocks.
9. RLS enabled on every table in `public`. Default deny. Every policy has a test.
10. Never expose or commit the service-role key. Frontend uses only the anon key + the user's JWT.
    Never commit `.env*` (only `.env.example` with placeholders). Never commit secrets.
11. Keep this project independent of any employer's code, accounts, or infrastructure.

## Roles (keep it simple)
- `profiles`: one row per platform user.
- `tournament_members(user_id, tournament_id, role)` with role in (`organiser`, `captain`),
  scoped PER TOURNAMENT. Tournament has an owner; co-organisers are extra `organiser` rows.
- A "registered player" is a DATA RECORD, not necessarily an account. Player registration
  works through an unguessable token link without login, with rate limiting and duplicate prevention.
- No separate "organisation" entity in the MVP.

## MVP scope
IN: auth; tournament CRUD + rule settings; player registration link + approval + duplicate
prevention; teams + captain invites; live auction (one lot at a time, organiser-controlled,
bidding, SOLD/UNSOLD, pause, undo, event log); squad view + CSV export.
OUT (do not build unless I say so): fixtures, scoring, standings, payments, public spectator
pages, notifications, custom branding, RTM cards, multiple concurrent auctions, native apps,
a sport plugin system. Sport = a label plus a JSON field for sport-specific player attributes.

## Open product decisions (DO NOT ASSUME. Ask me, then record the answer in PROJECT_CONTEXT.md)
- Bidding style: countdown timer vs organiser hammer; flat increment vs slabs
- Are captains also players? Pre-assigned/icon players deducted from purse?
- Squad min/max, role quotas, unsold/re-auction handling
- Purse reserve rule (must retain base_price x remaining required slots)?
- Player import (self-register only vs bulk spreadsheet); duplicate key (phone? name+phone?)
- Auction order (random / category / organiser-picked)
- Event scale (teams, players, live viewers), in-room vs remote auction
- Undo policy and who may do it
Until answered, make the rule a configurable tournament setting or leave it out. Do not invent defaults silently.

## UI/UX direction
Premium sports-tech feel, not a generic admin dashboard. Responsive desktop + mobile.
Clear visual hierarchy, consistent token-based design system, minimal animation, good empty/
loading/error states. The live auction screen is the most carefully designed screen.

## Conventions
- TypeScript strict; no `any` without a comment explaining why.
- Feature-based folders (`src/features/<feature>/...`), shared UI in `src/components/`.
- Generated Supabase types live in `src/lib/database.types.ts` (regenerate, never hand-edit).
- Small focused components; business logic out of JSX.
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`).
- Keep `PROJECT_CONTEXT.md` current: architecture, schema, decisions (with date and reason),
  progress, pending tasks, open questions.