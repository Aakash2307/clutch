# PROJECT_CONTEXT.md

## Product Summary
**CLUTCH** — Multi-sport tournament and player-auction platform. Generic product: never hardcode any club name, sport, or tournament rules into core code or schema. First real use case is a local box-cricket tournament, but cricket is only data, not architecture. Correctness beats looking real-time — this will be used in live tournaments where a wrong purse or double-sold player is a real-world incident.

---

## Stack Decisions

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Frontend | React + TypeScript (strict) + Vite | Fast dev, mature ecosystem, strict TS catches bugs early |
| Routing | React Router v6 | Standard, stable, works with Vite |
| Server State | TanStack Query v5 | Best-in-class caching, mutations, invalidation |
| Styling | **CSS Modules + CSS Custom Properties (tokens)** — **NO Tailwind** | Tokens give design-system consistency without utility-class bloat; CSS Modules scope styles per component; custom properties enable theming; no build-time dependency on Tailwind CLI |
| UI Primitives | Radix UI (per-component, as needed) | Accessible, unstyled, headless — compose with our tokens |
| Backend | Supabase (Postgres, Auth, Realtime) | Postgres with RLS/RPC is the source of truth; local dev via CLI; generous free tier |
| Critical Logic | PostgreSQL functions (SECURITY DEFINER RPCs) + transactions | Enforces invariants at DB level; prevents race conditions |
| Hosting | Cloudflare Pages | Fast global CDN, free tier, git-based deploys |
| Tests | Vitest (frontend/logic), pgTAP / scripted SQL (DB) | Fast, modern, integrates with Vite |

**Why no Tailwind?**
- Design tokens in `tokens.css` + CSS Modules gives us the same consistency with zero runtime, zero build plugin, and full control over the design system
- Tailwind's utility classes leak into JSX, making components harder to read and refactor
- CSS custom properties enable true theming (light/dark) without recompilation
- Our token system is ~200 lines vs Tailwind's entire framework

---

## Architecture Rules (Non-Negotiable)

1. **Database is the source of truth** — Every business rule enforced server-side (constraints, RPCs, RLS). Frontend validation is UX only.
2. **Schema changes via migrations only** — Versioned files in `supabase/migrations/`. Never edit prod by hand. Never edit applied migrations; add new ones.
3. **Auction mutations via RPC only** — `start_lot`, `place_bid`, `mark_sold`, `mark_unsold`, `pause`, `resume`, `undo_last_sale` — all SECURITY DEFINER, single transaction, `SELECT ... FOR UPDATE` on auction row.
4. **Idempotency keys on bids** — Client-generated UUID, unique constraint prevents double-bid on retry.
5. **DB constraints independently prevent** — Double-sale, purse overrun, negative purse. Not just RPC logic.
6. **`auction_events` insert-only** — No UPDATE/DELETE (RLS/privileges). Undo = compensating event.
7. **Realtime is a hint, not truth** — On connect/reconnect, refetch full snapshot. Never build state purely from stream.
8. **Timers use server timestamps** — `ends_at` column; clients compute clock offset. Never trust client clocks.
9. **RLS on every table** — Default deny. Every policy has a test.
10. **No service-role key in frontend** — Anon key + user JWT only. No `.env*` committed (only `.env.example`).
11. **Project independence** — No employer code, accounts, or infrastructure.

---

## MVP Scope

**IN:**
- Auth (email/password via Supabase)
- Tournament CRUD + rule settings (JSON)
- Player registration (unguessable token link, no login, rate-limited, duplicate prevention)
- Teams + captain invites
- Live auction: one lot at a time, organiser-controlled, bidding, SOLD/UNSOLD, pause, undo, event log
- Squad view + CSV export

**OUT (do not build unless explicitly asked):**
- Fixtures, scoring, standings
- Payments
- Public spectator pages
- Notifications
- Custom branding
- RTM cards
- Multiple concurrent auctions
- Native apps
- Sport plugin system (sport = label + JSON field for player attributes)

---

## Open Product Questions (Record Answers Here)

| Question | Status | Decision / Notes |
|----------|--------|------------------|
| Bidding style: countdown timer vs organiser hammer; flat increment vs slabs | ❌ Open | |
| Are captains also players? Pre-assigned/icon players deducted from purse? | ❌ Open | |
| Squad min/max, role quotas, unsold/re-auction handling | ❌ Open | |
| Purse reserve rule (must retain base_price × remaining required slots)? | ❌ Open | |
| Player import: self-register only vs bulk spreadsheet; duplicate key (phone? name+phone?) | ❌ Open | |
| Auction order: random / category / organiser-picked | ❌ Open | |
| Event scale (teams, players, live viewers), in-room vs remote auction | ❌ Open | |
| Undo policy and who may do it | ❌ Open | |

*Until answered, make the rule a configurable tournament setting or leave it out. Do not invent defaults silently.*

---

## Milestone Roadmap

| Milestone | Name | Status | Target |
|-----------|------|--------|--------|
| **M0** | **Project Foundation** | 🟢 **In Progress** | Vite + React + TS strict, tokens, global styles, Supabase client, CI, Supabase CLI init |
| M1 | Auth & Profiles | ⏳ Pending | Sign up, login, profile, tournament membership roles |
| M2 | Tournament CRUD & Settings | ⏳ Pending | Create/edit tournament, rule JSON, sport label |
| M3 | Player Registration | ⏳ Pending | Token link, approval, duplicate prevention |
| M4 | Teams & Captain Invites | ⏳ Pending | Create team, invite captain, accept, purse allocation |
| **M5** | **Auction Engine (DB Only)** | ⏳ Pending | State machine, tables, constraints, RLS, RPCs, SQL tests, concurrency tests |
| M6 | Auction UI — Live Screen | ⏳ Pending | Organiser controls, bid list, timer, event log, realtime sync |
| M7 | Squad View & CSV Export | ⏳ Pending | Team roster, purse tracking, export |
| M8 | Polish & Hardening | ⏳ Pending | Error states, loading, empty states, a11y, perf |
| M9 | Deploy & Docs | ⏳ Pending | Cloudflare Pages, README, runbooks |

---

## Decision Log

| Date | Decision | Reason |
|------|----------|--------|
| 2026-12-07 | CSS Modules + CSS custom properties (no Tailwind) | Design system control, theming via custom properties, no build dependency, smaller bundle |
| 2026-12-07 | Space Grotesk (display) + System UI (body) | Distinctive sports-tech feel, self-hosted via Google Fonts, excellent legibility |
| 2026-12-07 | Cyan accent on navy base | High contrast, energetic but professional, works in light/dark |
| 2026-12-07 | Supabase for backend (Postgres + Auth + Realtime) | RLS/RPC for server-side rules, local dev via CLI, generous free tier |
| 2026-12-07 | All auction mutations via SECURITY DEFINER RPCs | Prevents race conditions, enforces invariants in single transaction |
| 2026-12-07 | `auction_events` insert-only with compensating undo | Audit trail, no data loss, simple mental model |

---

## Current Progress (M0)

- [x] `package.json` with all dependencies
- [x] `tsconfig.json` (strict) + `tsconfig.node.json`
- [x] `vite.config.ts` + `vitest.config.ts`
- [x] `eslint.config.js` + `.prettierrc`
- [x] `.gitignore` (excludes `.env*`, `node_modules`, `dist`, Supabase artifacts)
- [x] `.env.example` with placeholders
- [x] `index.html` with favicon, font preload
- [x] `src/styles/tokens.css` — full token system (colors, spacing, type, shadows, radii, z-index, light/dark)
- [x] `src/styles/global.css` — reset, base typography, focus styles, form elements
- [x] `src/main.tsx` — QueryClient, React Router, theme init
- [x] `src/App.tsx` — Token preview page with theme toggle
- [x] `src/lib/supabaseClient.ts` — fails loudly if env vars missing
- [x] `src/test/setup.ts` — Vitest setup with mocks
- [x] `.github/workflows/ci.yml` — typecheck, lint, test on PR
- [x] `supabase/config.toml` — local Supabase config
- [x] `PROJECT_CONTEXT.md` — this file
- [ ] `npm install` and verify all scripts pass
- [ ] User runs `supabase start` (requires Docker)

---

## Pending Tasks

- [ ] User installs Supabase CLI: `npm i -g supabase` or `brew install supabase/tap/supabase`
- [ ] User starts Docker Desktop
- [ ] User runs `supabase start` (ports: 54322 pg, 54323 API, 54324 Studio, 54325 Inbucket)
- [ ] User copies `.env.example` to `.env` and fills in local Supabase credentials
- [ ] Run `npm install`
- [ ] Run `npm run dev` — verify token preview page loads
- [ ] Run `npm run typecheck`, `lint`, `test`, `build` — all pass
- [ ] Commit (but don't push)

---

## Next Steps (After M0 Complete)

1. **M1: Auth & Profiles** — Supabase Auth integration, profile table, tournament_members with roles
2. **M2: Tournament CRUD** — Create/edit tournament, rule settings JSON, sport label
3. **M3: Player Registration** — Token-based registration link, approval flow, duplicate prevention
4. **M4: Teams & Captain Invites** — Team creation, captain invite/accept, purse allocation
5. **M5: Auction Engine (DB Only)** — This is the critical milestone. All state machine, constraints, RPCs, SQL tests, concurrency tests. No UI yet.