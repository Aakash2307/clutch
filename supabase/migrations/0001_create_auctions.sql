begin;

create table public.auctions (
  id uuid primary key default gen_random_uuid(),
  organiser_id uuid not null default auth.uid() references auth.users (id),
  name text not null check (btrim(name) <> ''),
  sport text not null check (btrim(sport) <> ''),
  status text not null default 'draft'
    check (status in ('draft', 'ready', 'live', 'paused', 'completed')),
  team_count integer not null check (team_count > 0),
  team_purse integer not null check (team_purse > 0),
  base_price integer not null check (base_price > 0),
  bid_increment integer not null check (bid_increment > 0),
  max_squad_size integer not null check (max_squad_size > 0),
  created_at timestamptz not null default now()
);

create index auctions_organiser_id_idx on public.auctions (organiser_id);

alter table public.auctions enable row level security;

revoke all on table public.auctions from public, anon, authenticated;
grant select, insert, update, delete on table public.auctions to authenticated;

create policy auctions_select_own
  on public.auctions for select to authenticated
  using (organiser_id = (select auth.uid()));

create policy auctions_insert_own
  on public.auctions for insert to authenticated
  with check (organiser_id = (select auth.uid()));

create policy auctions_update_own
  on public.auctions for update to authenticated
  using (organiser_id = (select auth.uid()))
  with check (organiser_id = (select auth.uid()));

create policy auctions_delete_own
  on public.auctions for delete to authenticated
  using (organiser_id = (select auth.uid()));

commit;
