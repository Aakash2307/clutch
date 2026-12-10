begin;

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references public.auctions (id),
  name text not null check (btrim(name) <> ''),
  short_name text check (btrim(short_name) <> ''),
  purse_remaining integer not null check (purse_remaining >= 0)
);

create index teams_auction_id_idx on public.teams (auction_id);

alter table public.teams enable row level security;
revoke all on table public.teams from public, anon, authenticated;
grant select, delete on table public.teams to authenticated;
grant insert (auction_id, name, short_name) on table public.teams to authenticated;
grant update (name, short_name) on table public.teams to authenticated;

create policy teams_owner_access
  on public.teams for all to authenticated
  using (exists (
    select 1 from public.auctions
    where auctions.id = teams.auction_id
      and auctions.organiser_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.auctions
    where auctions.id = teams.auction_id
      and auctions.organiser_id = (select auth.uid())
  ));

create function public.initialise_auction_team()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  team_limit integer;
  starting_purse integer;
begin
  -- Serialize team inserts for an auction, including at stricter isolation levels.
  update public.auctions
  set team_count = team_count
  where id = new.auction_id
  returning team_count, team_purse into team_limit, starting_purse;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;

  if (select count(*) from public.teams where auction_id = new.auction_id) >= team_limit then
    raise exception 'This auction has reached its team limit.' using errcode = '23514';
  end if;

  new.purse_remaining := starting_purse;
  return new;
end;
$$;

create function public.check_auction_team_deletion()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  auction_status text;
begin
  select status into auction_status from public.auctions
  where id = old.auction_id for update;

  if auction_status is distinct from 'draft' then
    raise exception 'Teams can only be deleted while the auction is a draft.' using errcode = '23514';
  end if;
  return old;
end;
$$;

create function public.check_auction_team_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select count(*) from public.teams where auction_id = old.id) > new.team_count then
    raise exception 'The team limit cannot be lower than the number of teams already added.' using errcode = '23514';
  end if;
  return new;
end;
$$;

revoke execute on function public.initialise_auction_team() from public, anon, authenticated;
revoke execute on function public.check_auction_team_deletion() from public, anon, authenticated;
revoke execute on function public.check_auction_team_limit() from public, anon, authenticated;

create trigger initialise_auction_team before insert on public.teams
  for each row execute function public.initialise_auction_team();

create trigger check_auction_team_deletion before delete on public.teams
  for each row execute function public.check_auction_team_deletion();

create trigger check_auction_team_limit before update of team_count on public.auctions
  for each row when (old.team_count is distinct from new.team_count)
  execute function public.check_auction_team_limit();

commit;
