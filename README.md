# CLUTCH

Multi-sport tournament and player-auction platform. First use case: local box-cricket tournament.

## Tech Stack

- **Frontend**: React 18 + TypeScript (strict) + Vite
- **Routing**: React Router v6
- **Server State**: TanStack Query v5
- **Styling**: CSS Modules + CSS Custom Properties (design tokens) — **No Tailwind**
- **UI Primitives**: Radix UI (as needed)
- **Backend**: Supabase (PostgreSQL, Auth, Realtime)
- **Hosting**: Cloudflare Pages
- **Tests**: Vitest + React Testing Library

## Prerequisites

- Node.js 20+
- npm 10+
- **Docker Desktop** (for local Supabase)
- Supabase CLI: `npm i -g supabase` or `brew install supabase/tap/supabase`

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Start local Supabase (requires Docker Desktop running)
supabase start

# 3. Copy environment template and fill in values
cp .env.example .env
# Edit .env with the values from `supabase status` output:
# VITE_SUPABASE_URL=http://localhost:54321
# VITE_SUPABASE_ANON_KEY=your-anon-key-from-supabase-status

# 4. Run dev server
npm run dev
```

Open http://localhost:3000 — you should see the design token preview page.

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Typecheck + production build |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm run lint` | Run ESLint |
| `npm run test` | Run Vitest tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run preview` | Preview production build |

## Supabase Local Development

| Service | URL |
|---------|-----|
| API Gateway | http://localhost:54321 |
| PostgreSQL | postgresql://postgres:postgres@localhost:54322/postgres |
| Studio (Dashboard) | http://localhost:54323 |
| Inbucket (Email) | http://localhost:54324 |

```bash
# Stop Supabase
supabase stop

# Reset database (apply all migrations fresh)
supabase db reset

# Generate TypeScript types from local schema
supabase gen types typescript --local > src/lib/database.types.ts
```

## Project Structure

```
src/
├── components/          # Shared UI components
├── features/            # Feature-based modules (auth, tournament, auction, etc.)
├── lib/
│   ├── supabaseClient.ts   # Supabase client (reads VITE_* env vars)
│   └── database.types.ts   # Generated types (run supabase gen types)
├── styles/
│   ├── tokens.css       # Design tokens (colors, spacing, type, shadows, etc.)
│   └── global.css       # Reset, base typography, focus styles
├── test/
│   └── setup.ts         # Vitest setup
├── App.tsx
└── main.tsx

supabase/
├── config.toml          # Local Supabase configuration
└── migrations/          # Versioned SQL migrations (source of truth for schema)
```

## Design System

Tokens live in `src/styles/tokens.css` as CSS custom properties:

- **Colors**: 10-step scales for Base, Accent, Success, Warning, Error + semantic aliases
- **Typography**: Space Grotesk (display) + System UI (body), modular scale
- **Spacing**: 4px base unit (`--space-1` through `--space-24`)
- **Radius**: `--radius-none` through `--radius-full`
- **Shadows**: `--shadow-xs` through `--shadow-2xl` + accent variants
- **Z-index**: Semantic layers (`--z-base` through `--z-toast`)
- **Themes**: Light + dark via `[data-theme="light|dark"]` on `<html>`

## Conventions

- **TypeScript strict** — no `any` without comment
- **Feature-based folders** — `src/features/<feature>/`
- **CSS Modules** — `Component.module.css` per component
- **Business logic out of JSX** — hooks and utils in `lib/` or `features/*/lib/`
- **Conventional commits** — `feat:`, `fix:`, `chore:`, `docs:`, `test:`

## CI Pipeline

GitHub Actions runs on every PR to `main`:
1. Typecheck (`tsc --noEmit`)
2. Lint (ESLint)
3. Test (Vitest)

## Architecture Rules (Key)

- Database is the source of truth — all business rules in Postgres (constraints, RPCs, RLS)
- Auction mutations only via `SECURITY DEFINER` RPCs with row locking
- Bids carry idempotency keys (unique constraint)
- `auction_events` is insert-only; undo = compensating event
- Realtime is a hint — refetch snapshot on connect/reconnect
- Never commit `.env*` or secrets

## License

Private — not for distribution.