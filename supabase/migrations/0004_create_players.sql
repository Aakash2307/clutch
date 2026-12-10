begin;

create table public.players (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id),
  name text not null check (btrim(name) <> ''),
  role text not null check (role in ('batter', 'bowler', 'all-rounder', 'wicketkeeper')),
  notes text check (btrim(notes) <> ''),
  status text not null default 'available'
    check (status in ('available', 'in_auction', 'sold', 'unsold'))
);

create index players_auction_id_idx on public.players (auction_id);

alter table public.players enable row level security;
revoke all on table public.players from public, anon, authenticated;
grant select, delete on table public.players to authenticated;
grant insert (auction_id, name, role, notes) on table public.players to authenticated;
grant update (name, role, notes) on table public.players to authenticated;

create policy players_owner_access
  on public.players for all to authenticated
  using (exists (
    select 1 from public.auctions
    where auctions.id = players.auction_id
      and auctions.organiser_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.auctions
    where auctions.id = players.auction_id
      and auctions.organiser_id = (select auth.uid())
  ));

create function public.guard_player_pool_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  auction_status text;
begin
  -- Serialize pool edits with changes to the parent auction's status.
  select status into auction_status from public.auctions
  where id = old.auction_id for share;

  if auction_status is null or auction_status not in ('draft', 'ready') then
    raise exception 'Players can only be edited or deleted before the auction goes live.'
      using errcode = '23514';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_player_pool_changes() from public, anon, authenticated;

create trigger guard_player_pool_edits
  before update of name, role, notes on public.players
  for each row execute function public.guard_player_pool_changes();

create trigger guard_player_pool_deletes
  before delete on public.players
  for each row execute function public.guard_player_pool_changes();

commit;
