begin;

create function public.copy_completed_auction(auction_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  source public.auctions%rowtype;
  source_team public.teams%rowtype;
  fresh_auction_id uuid;
  fresh_team_id uuid;
begin
  select a.* into source from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;
  if source.status <> 'completed' then
    raise exception 'Only a completed auction can be copied for a fresh run.' using errcode = '23514';
  end if;

  insert into public.auctions (organiser_id, name, sport, team_count,
    team_purse, base_price, bid_increment, max_squad_size)
  values (source.organiser_id, source.name || ' (new run)', source.sport, source.team_count,
    source.team_purse, source.base_price, source.bid_increment, source.max_squad_size)
  returning id into fresh_auction_id;

  for source_team in select t.* from public.teams t where t.auction_id = source.id order by t.id
  loop
    insert into public.teams (auction_id, name, short_name, captain_name)
    values (fresh_auction_id, source_team.name, source_team.short_name, source_team.captain_name)
    returning id into fresh_team_id;

    insert into public.team_captains (team_id, user_id)
    select fresh_team_id, tc.user_id from public.team_captains tc where tc.team_id = source_team.id;
  end loop;

  insert into public.players (auction_id, name, role, notes, jersey_number, registration_request_id)
  select fresh_auction_id, p.name, p.role, p.notes, p.jersey_number, p.registration_request_id
  from public.players p where p.auction_id = source.id;

  return fresh_auction_id;
end;
$$;

create function public.reopen_unsold_players(auction_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  auction public.auctions%rowtype;
begin
  select a.* into auction from public.auctions a
  where a.id = $1 and a.organiser_id = (select auth.uid())
  for update;

  if not found then
    raise exception 'Auction not found.' using errcode = '42501';
  end if;
  if auction.status <> 'completed' then
    raise exception 'Only a completed auction can reopen unsold players.' using errcode = '23514';
  end if;
  if not exists (select 1 from public.players p where p.auction_id = auction.id and p.status = 'unsold') then
    raise exception 'There are no unsold players to reopen.' using errcode = '23514';
  end if;
  if exists (select 1 from public.players p where p.auction_id = auction.id and p.status = 'available') then
    raise exception 'This auction ended with unplayed lots. Start a fresh run to auction those players.' using errcode = '23514';
  end if;
  -- Automatic settlement marks only players with no accepted bids as unsold.
  if exists (
    select 1 from public.players p join public.bids b on b.player_id = p.id
    where p.auction_id = auction.id and p.status = 'unsold'
  ) then
    raise exception 'An unsold player has earlier bids. Start a fresh run to put that player up again.' using errcode = '23514';
  end if;

  update public.players p set status = 'available', resolved_at = null
  where p.auction_id = auction.id and p.status = 'unsold';

  update public.team_captains tc set ready_until = null
  from public.teams t where t.id = tc.team_id and t.auction_id = auction.id;

  delete from public.player_registration_links l where l.auction_id = auction.id;

  update public.auctions a set status = 'ready' where a.id = auction.id;
  return 'ready';
end;
$$;

revoke execute on function public.copy_completed_auction(uuid) from public, anon, authenticated;
revoke execute on function public.reopen_unsold_players(uuid) from public, anon, authenticated;
grant execute on function public.copy_completed_auction(uuid) to authenticated;
grant execute on function public.reopen_unsold_players(uuid) to authenticated;

commit;
