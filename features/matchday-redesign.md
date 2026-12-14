# Matchday redesign and spectator auction table

## Behaviour

- **Design system:** `src/styles/global.css` defines the whole look: flat colours (no gradients or glow), square 4px corners, Barlow Condensed for headings and numbers, and Barlow for body text. Every animation is switched off when the viewer prefers reduced motion.
- **Shared top bar:** `src/components/AppBar.jsx` is the top bar on every page. It shows the wordmark, an optional role label (Organiser, Captain, Spectator) and links or buttons on the right.
- **Live lot:** `LiveLot.jsx` is shared by the organiser, captain and spectator screens. The player slides in when a lot opens, and a new highest bid flashes in the accent colour. The countdown has a draining bar that turns orange for the final call. The last result shows an animated SOLD or UNSOLD stamp.
- **Spectator view (`/a/:token`):**
  - A scoreboard header with the status and the sold, unsold and in-queue counts.
  - The live lot next to a bid ladder, where bars show each bid against the top bid.
  - A full **auction table**: one row per team with its purse left (and a bar for it), money spent, squad count against the limit, and every signing.
  - The team holding the highest bid on the current lot is highlighted as Leading.
  - On phones the table hides the Spent and Signings columns.

## Setup

The [original table migration](../supabase/migrations/0025_public_auction_table.sql) added teams and tallies to the spectator feed. The [current auction floor](auction-floor-and-lot-intro.md) builds on that data with team tables, signed players and photos.

## Verification

- `npm run lint` and `npm run build` pass.
- The landing, dashboard, auction detail, create auction, captain and spectator pages were screenshotted in headless Chrome against a mocked Supabase client, at 1440px and 400px wide.

## Implementation files

[global.css](../clutch/src/styles/global.css), [AppBar.jsx](../clutch/src/components/AppBar.jsx)

The browser tab uses the CLUTCH monogram and bidding paddle as a [64 × 64 PNG favicon](../clutch/public/clutch-favicon.png). Vite serves the asset from the public directory, and [index.html](../clutch/index.html) registers it with the browser.
