# CLUTCH database map

This map covers the application schema defined by [Supabase migrations 0001–0035](supabase/migrations/), plus the Auth and Storage tables CLUTCH uses. The Auth and Storage entities show only the fields relevant to CLUTCH. Application amounts are whole rupees. Timestamps use PostgreSQL `timestamptz`.

## Entity relationships

```mermaid
erDiagram
    AUTH_USERS ||--o{ AUCTIONS : owns
    AUTH_USERS ||--o{ TEAM_CAPTAINS : captains
    AUTH_USERS |o--o{ CAPTAIN_INVITES : redeems
    AUTH_USERS |o--o{ AUCTION_PHOTO_UPLOADS : reserves

    AUCTIONS ||--o{ TEAMS : contains
    AUCTIONS ||--o{ PLAYERS : registers
    AUCTIONS ||--o{ BIDS : records
    AUCTIONS ||--o| PLAYER_REGISTRATION_LINKS : has
    AUCTIONS ||--o| AUCTION_VIEW_LINKS : has
    AUCTIONS |o--o| PLAYERS : selects_current

    TEAMS ||--o| TEAM_CAPTAINS : assigns
    TEAMS ||--o{ CAPTAIN_INVITES : issues
    TEAMS |o--o{ PLAYERS : signs
    TEAMS ||--o{ BIDS : submits
    PLAYERS ||--o{ BIDS : receives

    AUCTIONS |o..o{ AUCTION_PHOTO_UPLOADS : player_target
    TEAMS |o..o{ AUCTION_PHOTO_UPLOADS : captain_target
    STORAGE_BUCKETS ||..o{ STORAGE_OBJECTS : contains
    AUCTION_PHOTO_UPLOADS |o..o| STORAGE_OBJECTS : path_matches
    STORAGE_OBJECTS |o..o{ PLAYERS : player_photo_path
    STORAGE_OBJECTS |o..o{ TEAM_CAPTAINS : captain_photo_path

    AUTH_USERS {
        uuid id PK
        text email
    }

    AUCTIONS {
        uuid id PK
        uuid organiser_id FK
        text name
        text sport
        text status
        integer team_count
        integer team_purse
        integer base_price
        integer bid_increment
        integer max_squad_size
        timestamptz created_at
        uuid current_player_id FK
        timestamptz bidding_opens_at
        timestamptz lot_closes_at
        interval lot_paused_opening
        interval lot_paused_remaining
        timestamptz deletion_requested_at
    }

    TEAMS {
        uuid id PK
        uuid auction_id FK
        text name
        text short_name
        text captain_name
        integer purse_remaining
    }

    PLAYERS {
        uuid id PK
        uuid auction_id FK
        text name
        text role
        text notes
        text status
        uuid registration_request_id
        text jersey_number
        uuid sold_to_team_id FK
        integer sold_price
        timestamptz resolved_at
        text photo_path
    }

    BIDS {
        uuid id PK
        uuid auction_id FK
        uuid player_id FK
        uuid team_id FK
        integer amount
        timestamptz created_at
    }

    TEAM_CAPTAINS {
        uuid id PK
        uuid team_id FK, UK
        uuid user_id FK
        timestamptz ready_until
        text photo_path
        text jersey_number
    }

    CAPTAIN_INVITES {
        uuid id PK
        uuid team_id FK
        bytea token_hash UK
        timestamptz expires_at
        timestamptz redeemed_at
        uuid redeemed_by FK
    }

    PLAYER_REGISTRATION_LINKS {
        uuid auction_id PK, FK
        bytea token_hash UK
        timestamptz expires_at
    }

    AUCTION_VIEW_LINKS {
        uuid auction_id PK, FK
        bytea token_hash UK
    }

    AUCTION_PHOTO_UPLOADS {
        text path PK
        text kind
        uuid target_id
        bytea invite_hash
        uuid uploader_id FK
        timestamptz expires_at
    }

    STORAGE_BUCKETS {
        text id PK
        text name
        boolean public
        bigint file_size_limit
        text_array allowed_mime_types
    }

    STORAGE_OBJECTS {
        uuid id PK
        text bucket_id
        text name
    }
```

`AUTH_USERS` means `auth.users`. `STORAGE_BUCKETS` and `STORAGE_OBJECTS` mean `storage.buckets` and `storage.objects`. All other entities are in `public`. Dashed lines represent logical associations, including photo paths and the polymorphic `auction_photo_uploads.target_id`. Storage metadata is managed by Supabase.

## Keys, lifecycle and cleanup

| Area | Database rule |
| --- | --- |
| Auction ownership | `auctions.organiser_id` references `auth.users.id`. Auction status is Draft, Ready, Live, Paused, Completed or Dissolved. |
| Current lot | `(auctions.id, auctions.current_player_id)` references `players(auction_id, id)`. A partial unique index allows one `in_auction` player per auction. Completed and Dissolved auctions have no current player. |
| Players | A player's status is `available`, `in_auction`, `sold` or `unsold`. `(auction_id, registration_request_id)` is unique for self-registration retries. |
| Sales | `players(auction_id, sold_to_team_id)` references `teams(auction_id, id)`. A sale records the price and resolution time and debits the winning team's purse in the same transaction. |
| Completed results edits | The owner-only RPC updates display names and team assignments under the auction lock. It moves the original charge for transfers, permits zero-price allocations from the unsold list, and keeps bid rows as the auction history. |
| Bids | Composite foreign keys keep the bidding team, player and bid in the same auction. Amounts are positive. The bid RPC serialises writes on the auction row and validates price, time, purse and squad capacity. |
| Captains | `team_id` is unique in `team_captains`. The redemption RPC checks that an account does not already captain a different team in the same auction. `ready_until` is a short lease used before the first lot. |
| Jersey numbers | New player registrations, organiser-created players and captain invite acceptances require one to three digits. The columns remain nullable for legacy records. |
| Link tokens | Registration and spectator links each have one row per auction. Captain invitations have at most one unredeemed row per team. The database stores SHA-256 hashes. Registration and captain links expire after seven days. Spectator links remain valid until replaced or the auction is deleted. |
| Photos | `target_id` points to an auction for a player reservation and a team for a captain reservation. `path` maps to `storage.objects.name` inside the private `auction-profile-photos` bucket. Upload reservations expire after 15 minutes. Files may be JPEG, PNG or WebP up to 5 MB. |
| Completed auction deletion | The organiser first marks the auction for deletion, then removes photos through the Storage API. The final RPC deletes reservations and bids before deleting the auction. Teams, players, assignments, invites and share-link records cascade through their parent keys. User accounts are retained. |

## Application reads and writes

```mermaid
flowchart LR
    browser["Cloudflare Pages · React frontend"]
    auth["Supabase Auth"]
    email["Brevo · confirmation and recovery"]
    owner["Organiser"]
    captain["Assigned captain"]
    guest["Player or spectator with a link"]
    rls["PostgreSQL · row-level security"]
    ownerRpc["Owner RPCs · lifecycle, next lot preview, full results"]
    captainRpc["Captain RPCs · redeem, check in, bid, team results"]
    guestRpc["Token RPCs · register, watch, public results"]
    priv["Private photo storage · scoped uploads and signed URLs"]
    tables["Auction, team, player, bid and link records"]
    browser --> auth
    auth --> email
    owner --> rls
    owner --> ownerRpc
    captain --> captainRpc
    guest --> guestRpc
    rls --> tables
    ownerRpc --> tables
    captainRpc --> tables
    guestRpc --> tables
    ownerRpc --> priv
    captainRpc --> priv
    guestRpc --> priv
```

- **Organiser** reads their own auctions through RLS, manages teams and players, and uses ownership-checked RPCs for live controls and complete results.
- **Captain** uses an authenticated team assignment. Captain results return the captain's own squad with prices. The shared live snapshot excludes the next player preview.
- **Player registration** validates the link hash, expiry and auction status before writing to the player pool. It can run without a user account.
- **Spectator** uses a valid watch link. The live feed includes bid and replay data. Final results omit financial fields. The organiser preview is added only to the owner-checked live endpoint.
- **Storage** checks reservation and role policies before upload or signing. The frontend loads photos through signed URLs. Downloadable team-card PNGs are generated in the browser from the organiser's results.

See the [feature index](features/README.md) for individual implementations and the [architecture guide](CLUTCH_ARCHITECTURE.md) for deployment and operations.
